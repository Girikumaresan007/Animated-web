import React, { useEffect, useRef, useCallback } from 'react';
import { NIGHT_FRAMES } from './nightFramesData';
import { soundEngine } from './SoundEngine';
import {
  buildPriorityKeyframes,
  drawCanvasFrameWithFallback,
  getOptimalConcurrency,
  isSaveDataEnabled,
  onGenesisSequenceComplete,
  runSlidingFramePool,
  setImageFetchPriority,
} from '../utils/frameLoader';

const TOTAL_FRAMES = NIGHT_FRAMES.length; // 93 frames (000 to 092)
const FRAME_BASE_PATH = '/night img/';

export const UnbreakableCinematicExperience: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Cached frame images & in-flight deduplication
  const imagesRef = useRef<(HTMLImageElement | null)[]>(new Array(TOTAL_FRAMES).fill(null));
  const inFlightRef = useRef<Map<number, Promise<HTMLImageElement | null>>>(new Map());
  const currentFrameRef = useRef<number>(0);
  const targetFrameRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);
  const lastScrollTimeRef = useRef<number>(0);
  const lastScrollYRef = useRef<number>(0);

  // Draw specific frame to canvas with nearest-frame neighbor fallback
  const drawFrame = useCallback((frameIndex: number) => {
    drawCanvasFrameWithFallback(canvasRef.current, imagesRef.current, frameIndex, 800, 450);
  }, []);

  // Coordinated progressive preload: waits for Genesis completion (off saveData) or approaching section
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isCancelled = false;
    let hasStartedFullPreload = false;

    const loadImage = (
      index: number,
      priority: 'high' | 'low' | 'auto' = 'auto'
    ): Promise<HTMLImageElement | null> => {
      if (index < 0 || index >= TOTAL_FRAMES) return Promise.resolve(null);
      if (imagesRef.current[index]) return Promise.resolve(imagesRef.current[index]);
      const existing = inFlightRef.current.get(index);
      if (existing) return existing;

      const promise = new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        setImageFetchPriority(img, priority);
        let settled = false;

        const done = (result: HTMLImageElement | null) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          img.onload = null;
          img.onerror = null;
          inFlightRef.current.delete(index);
          resolve(result);
        };

        const timer = window.setTimeout(() => done(null), 10000);

        img.onload = () => {
          const finalize = () => {
            if (!isCancelled) {
              imagesRef.current[index] = img;
              if (index === 0 || Math.abs(index - Math.round(currentFrameRef.current)) <= 1) {
                drawFrame(Math.round(currentFrameRef.current));
              }
            }
            done(img);
          };
          if (typeof img.decode === 'function') {
            img.decode().then(finalize, finalize);
          } else {
            finalize();
          }
        };
        img.onerror = () => done(null);
        img.src = `${FRAME_BASE_PATH}${NIGHT_FRAMES[index]}`;
      });

      inFlightRef.current.set(index, promise);
      return promise;
    };

    const startFullSequence = async () => {
      if (hasStartedFullPreload) return;
      hasStartedFullPreload = true;

      const concurrency = getOptimalConcurrency('background');
      const keyframes = buildPriorityKeyframes(TOTAL_FRAMES, 10, 3);
      await runSlidingFramePool(
        keyframes,
        concurrency,
        (idx) => loadImage(idx, 'high'),
        {
          isCancelled: () => isCancelled,
          isAlreadySettled: (idx) => Boolean(imagesRef.current[idx]),
          respectScrollPacing: true,
        }
      );

      const remaining: number[] = [];
      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (!imagesRef.current[i]) remaining.push(i);
      }

      await runSlidingFramePool(
        remaining,
        concurrency,
        (idx) => loadImage(idx, 'auto'),
        {
          getTargetIndex: () => Math.round(targetFrameRef.current),
          isCancelled: () => isCancelled,
          isAlreadySettled: (idx) => Boolean(imagesRef.current[idx]),
          respectScrollPacing: true,
        }
      );
    };

    const unsubGenesis = !isSaveDataEnabled()
      ? onGenesisSequenceComplete(() => {
          if (!isCancelled) startFullSequence();
        })
      : () => {};

    const preloadObs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          loadImage(0, 'high');
          startFullSequence();
          preloadObs.disconnect();
        }
      },
      { rootMargin: '2200px 0px' }
    );
    preloadObs.observe(container);

    return () => {
      isCancelled = true;
      unsubGenesis();
      preloadObs.disconnect();
    };
  }, [drawFrame]);

  // Synchronize vertical scroll to frame progress via visibility-gated on-demand RAF
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isNearViewport = false;
    let lastRenderedFrame = -1;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const tick = () => {
      const diff = targetFrameRef.current - currentFrameRef.current;
      if (!prefersReducedMotion && Math.abs(diff) > 0.015) {
        currentFrameRef.current += diff * 0.16;
        rafIdRef.current = requestAnimationFrame(tick);
      } else {
        currentFrameRef.current = targetFrameRef.current;
        rafIdRef.current = null;
      }

      const frameToDraw = Math.round(currentFrameRef.current);
      if (frameToDraw !== lastRenderedFrame) {
        drawFrame(frameToDraw);
        lastRenderedFrame = frameToDraw;
      }
    };

    const scheduleTick = () => {
      if (rafIdRef.current === null) {
        rafIdRef.current = requestAnimationFrame(tick);
      }
    };

    const handleScroll = () => {
      if (!isNearViewport) return;
      const rect = container.getBoundingClientRect();
      const scrollableDist = rect.height - window.innerHeight;
      if (scrollableDist <= 0) return;

      const progress = Math.max(0, Math.min(1, -rect.top / scrollableDist));
      const target = progress * (TOTAL_FRAMES - 1);
      if (Math.abs(target - targetFrameRef.current) > 0.01) {
        targetFrameRef.current = target;
        scheduleTick();
      } else if (Math.abs(target - currentFrameRef.current) > 0.015) {
        scheduleTick();
      }

      const now = performance.now();
      const prevTime = lastScrollTimeRef.current || now;
      const deltaT = Math.max(16, now - prevTime);
      const deltaY = Math.abs(window.scrollY - lastScrollYRef.current);
      const velocity = deltaY / deltaT;
      lastScrollTimeRef.current = now;
      lastScrollYRef.current = window.scrollY;

      if (velocity > 0.12) {
        soundEngine.throttle(Math.min(1, velocity * 0.4));
      }
    };

    const visObs = new IntersectionObserver(
      ([entry]) => {
        isNearViewport = entry.isIntersecting;
        if (entry.isIntersecting) {
          handleScroll();
        }
      },
      { rootMargin: '500px 0px' }
    );
    visObs.observe(container);

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => {
      visObs.disconnect();
      window.removeEventListener('scroll', handleScroll);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [drawFrame]);

  return (
    <section
      id="unbreakable-section"
      ref={containerRef}
      style={{
        position: 'relative',
        height: '300vh', // Pinned duration for 93 cinematic frames
        backgroundColor: '#030405',
        color: '#F1F1F1',
      }}
    >
      {/* Pinned 100vh Cinematic Viewport */}
      <div
        className="unbreakable-sticky-viewport"
        style={{
          position: 'sticky',
          top: 0,
          left: 0,
          width: '100%',
          height: '100vh',
          overflow: 'hidden',
          backgroundColor: '#030405',
        }}
      >
        {/* Full-bleed HTML5 Canvas Frame Renderer (1:1 native 800x450 blit, CSS GPU cover) */}
        <canvas
          ref={canvasRef}
          className="unbreakable-canvas-media"
          width={800}
          height={450}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center',
            transform: 'translateZ(0)',
            display: 'block',
          }}
        />

        {/* Cinematic Vignette + Top/Bottom Edge Blends (CSS GPU composite, zero per-frame canvas work) */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(to bottom, rgba(3, 4, 5, 0.95) 0%, rgba(3, 4, 5, 0) 16%, rgba(3, 4, 5, 0) 84%, rgba(3, 4, 5, 0.95) 100%), radial-gradient(ellipse at center, transparent 40%, rgba(3, 4, 5, 0.65) 100%)',
            pointerEvents: 'none',
          }}
        />

        {/* Minimal Editorial UI Overlay */}
        <div
          className="unbreakable-ui-overlay"
          style={{
            position: 'absolute',
            inset: 0,
            padding: 'clamp(1.5rem, 3.5vh, 2.75rem) clamp(1.5rem, 5vw, 4.5rem)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            pointerEvents: 'none',
            zIndex: 10,
            boxSizing: 'border-box',
          }}
        >
          {/* Mobile Header Tag (shown cleanly only below 960px) */}
          <div className="unbreakable-mobile-header" style={{ display: 'none' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', letterSpacing: '0.18em', color: '#FF5A1F', fontWeight: 700 }}>
              04.1 // NIGHT SEQUENCE
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', letterSpacing: '0.14em', color: '#888888' }}>
              UNBREAKABLE // MOONLIT RUN
            </span>
          </div>

          {/* Bottom Bar: Context Telemetry */}
          <div
            className="unbreakable-bottom-bar"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              width: '100%',
              position: 'relative',
            }}
          >
            {/* Bottom-Left: Desert Run Coordinates */}
            <div className="unbreakable-bottom-telemetry" style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.62rem',
                  letterSpacing: '0.2em',
                  color: 'rgba(255, 255, 255, 0.5)',
                  textTransform: 'uppercase',
                }}
              >
                DESERT RUN // MOONLIT SEQUENCE // YAMAHA MT-15
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.58rem',
                  letterSpacing: '0.15em',
                  color: '#666666',
                }}
              >
                LAT 34°43'N // 155CC VVA LIQUID-COOLED
              </span>
            </div>

            {/* Bottom-Right: Power & Stance */}
            <div className="unbreakable-bottom-telemetry unbreakable-telemetry-right" style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.62rem',
                  letterSpacing: '0.2em',
                  color: 'rgba(255, 255, 255, 0.5)',
                  textTransform: 'uppercase',
                }}
              >
                DARK SIDE OF JAPAN // NAKED TORQUE
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.58rem',
                  letterSpacing: '0.15em',
                  color: '#666666',
                }}
              >
                DELTABOX FRAME // MASS-FORWARD AGGRESSION
              </span>
            </div>
          </div>
        </div>

        <style>{`
          @media (max-width: 959px) {
            #unbreakable-section {
              height: 270vh !important;
            }
            .unbreakable-sticky-viewport {
              height: 100vh !important;
              height: 100dvh !important;
            }
            .unbreakable-ui-overlay {
              justify-content: space-between !important;
              padding: calc(5rem + env(safe-area-inset-top, 0px)) 1.15rem calc(1.25rem + env(safe-area-inset-bottom, 0px)) 1.15rem !important;
            }
            .unbreakable-mobile-header {
              display: flex !important;
              flex-direction: column;
              gap: 0.2rem;
            }
            .unbreakable-bottom-bar {
              flex-direction: column !important;
              align-items: flex-start !important;
              gap: 0.45rem !important;
            }
            .unbreakable-telemetry-right {
              text-align: left !important;
            }
            .unbreakable-bottom-telemetry span {
              font-size: 0.56rem !important;
              letter-spacing: 0.14em !important;
            }
          }
          @media (max-width: 959px) and (orientation: portrait) {
            .unbreakable-canvas-media {
              object-fit: contain !important;
              object-position: center 50% !important;
              -webkit-mask-image: linear-gradient(to bottom, transparent 6%, black 22%, black 78%, transparent 94%);
              mask-image: linear-gradient(to bottom, transparent 6%, black 22%, black 78%, transparent 94%);
            }
          }
        `}</style>
      </div>
    </section>
  );
};
