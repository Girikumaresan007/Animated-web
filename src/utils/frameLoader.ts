type NetworkInfo = {
  effectiveType?: string;
  saveData?: boolean;
};

let lastScrollActivityMs = 0;
let scrollTrackerInstalled = false;
let heroComplete = false;
let genesisComplete = false;

const heroListeners = new Set<() => void>();
const genesisListeners = new Set<() => void>();

/** Install a single passive scroll-activity timestamp listener (zero React re-renders). */
export function installScrollActivityTracker(): void {
  if (scrollTrackerInstalled || typeof window === 'undefined') return;
  scrollTrackerInstalled = true;
  const mark = () => {
    lastScrollActivityMs = performance.now();
  };
  window.addEventListener('scroll', mark, { passive: true });
  window.addEventListener('wheel', mark, { passive: true });
  window.addEventListener('touchmove', mark, { passive: true });
}

/** True when user has actively scrolled within windowMs. */
export function isActivelyScrolling(windowMs = 80): boolean {
  if (typeof performance === 'undefined') return false;
  return performance.now() - lastScrollActivityMs < windowMs;
}

/** Pause briefly during active wheel/touch gestures so compositor frames stay jitter-free. */
export function waitForScrollIdleGap(pauseMs = 24): Promise<void> {
  if (!isActivelyScrolling(75)) return Promise.resolve();
  return new Promise((resolve) => window.setTimeout(resolve, pauseMs));
}

export function isSaveDataEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: NetworkInfo }).connection;
  return Boolean(conn?.saveData);
}

/** Choose HTTP/2 concurrent fetch count adapted to connection speed and viewport size. */
export function getOptimalConcurrency(scope: 'hero' | 'background'): number {
  if (typeof navigator === 'undefined') return scope === 'hero' ? 6 : 4;
  const nav = navigator as Navigator & { connection?: NetworkInfo };
  const conn = nav.connection;
  if (conn?.saveData) return 2;

  const eff = conn?.effectiveType;
  if (eff === 'slow-2g' || eff === '2g') return 2;
  if (eff === '3g') return scope === 'hero' ? 4 : 3;

  const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 960;
  const cores = navigator.hardwareConcurrency || 4;
  if (isSmallScreen || cores <= 4) {
    return scope === 'hero' ? 6 : 4;
  }
  return scope === 'hero' ? 8 : 5;
}

/** Build ordered keyframe indices with contiguous opening frames plus even coverage to the final frame. */
export function buildPriorityKeyframes(
  totalFrames: number,
  denseStartCount: number,
  step: number
): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  const push = (idx: number) => {
    if (idx >= 0 && idx < totalFrames && !seen.has(idx)) {
      seen.add(idx);
      out.push(idx);
    }
  };

  for (let i = 0; i < Math.min(denseStartCount, totalFrames); i++) {
    push(i);
  }
  for (let i = denseStartCount; i < totalFrames; i += Math.max(1, step)) {
    push(i);
  }
  push(totalFrames - 1);
  return out;
}

export interface SlidingPoolOptions {
  getTargetIndex?: () => number;
  isCancelled?: () => boolean;
  isAlreadySettled?: (idx: number) => boolean;
  respectScrollPacing?: boolean;
}

/** Stream images through continuous async workers (no slowest-in-batch wave barriers). */
export async function runSlidingFramePool(
  indices: number[],
  concurrency: number,
  loadFn: (idx: number) => Promise<unknown>,
  options: SlidingPoolOptions = {}
): Promise<void> {
  const { getTargetIndex, isCancelled, isAlreadySettled, respectScrollPacing } = options;
  const queue = indices.filter((idx) => !isAlreadySettled?.(idx));
  if (queue.length === 0) return;

  const pickNext = (): number | undefined => {
    while (queue.length > 0) {
      let chosenPos = 0;
      if (getTargetIndex) {
        const anchor = getTargetIndex();
        let bestDist = Infinity;
        for (let i = 0; i < queue.length; i++) {
          const dist = Math.abs(queue[i] - anchor);
          if (dist < bestDist) {
            bestDist = dist;
            chosenPos = i;
            if (dist === 0) break;
          }
        }
      }
      const [candidate] = queue.splice(chosenPos, 1);
      if (!isAlreadySettled?.(candidate)) {
        return candidate;
      }
    }
    return undefined;
  };

  const workerCount = Math.max(1, Math.min(concurrency, queue.length));
  const workers = Array.from({ length: workerCount }, async () => {
    while (!isCancelled?.()) {
      const nextIdx = pickNext();
      if (nextIdx === undefined) break;
      if (respectScrollPacing) {
        await waitForScrollIdleGap();
        if (isCancelled?.()) break;
      }
      await loadFn(nextIdx);
    }
  });

  await Promise.all(workers);
}

/** Draw frame 1:1 into native canvas pixels with symmetric nearest-frame fallback if still decoding. */
export function drawCanvasFrameWithFallback(
  canvas: HTMLCanvasElement | null,
  images: (HTMLImageElement | null)[],
  frameIndex: number,
  fallbackW: number,
  fallbackH: number
): boolean {
  if (!canvas) return false;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return false;

  const total = images.length;
  let chosen = images[frameIndex];
  if (!chosen || !chosen.complete || chosen.naturalWidth === 0) {
    chosen = null;
    for (let offset = 1; offset < total; offset++) {
      const prev = frameIndex - offset >= 0 ? images[frameIndex - offset] : null;
      if (prev && prev.complete && prev.naturalWidth > 0) {
        chosen = prev;
        break;
      }
      const next = frameIndex + offset < total ? images[frameIndex + offset] : null;
      if (next && next.complete && next.naturalWidth > 0) {
        chosen = next;
        break;
      }
    }
  }

  if (!chosen) return false;

  const targetW = chosen.naturalWidth || fallbackW;
  const targetH = chosen.naturalHeight || fallbackH;
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  ctx.drawImage(chosen, 0, 0, targetW, targetH);
  return true;
}

export function setImageFetchPriority(img: HTMLImageElement, priority: 'high' | 'low' | 'auto'): void {
  try {
    (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = priority;
  } catch {
    // Ignore unsupported fetchPriority property on older browsers
  }
}

export function markHeroSequenceComplete(): void {
  if (heroComplete) return;
  heroComplete = true;
  heroListeners.forEach((cb) => cb());
  heroListeners.clear();
}

export function onHeroSequenceComplete(cb: () => void): () => void {
  if (heroComplete) {
    cb();
    return () => {};
  }
  heroListeners.add(cb);
  return () => {
    heroListeners.delete(cb);
  };
}

export function markGenesisSequenceComplete(): void {
  if (genesisComplete) return;
  genesisComplete = true;
  genesisListeners.forEach((cb) => cb());
  genesisListeners.clear();
}

export function onGenesisSequenceComplete(cb: () => void): () => void {
  if (genesisComplete) {
    cb();
    return () => {};
  }
  genesisListeners.add(cb);
  return () => {
    genesisListeners.delete(cb);
  };
}
