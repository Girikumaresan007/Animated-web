import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { soundEngine } from './SoundEngine';
import type { HeroBootProgress, LoadingPhase } from '../types/loading';

const TOTAL_FRAMES = 167;
const FRAME_PREFIX = '/lansing page images/ezgif-frame-';
const FRAME_EXT = '.webp';
const PRIORITY_KEYFRAMES = [0, 1, 2, 3, 4, 5, 10, 20, 40, 80, 120, 166];
const PRIORITY_WAVE_GROUPS: number[][] = [
  [1, 2, 3, 4],
  [5, 10, 20, 40],
  [80, 120, 166],
];
const FRAME_TIMEOUT_MS = 10000;
const FONT_TIMEOUT_MS = 2500;

interface Hotspot {
  id: string;
  name: string;
  category: string;
  x: number; // percentage of image width (0-100)
  y: number; // percentage of image height (0-100)
  description: string;
  spec: string;
}

const BIKE_HOTSPOTS: Hotspot[] = [
  {
    id: 'headlight',
    name: 'BI-FUNCTIONAL LED HEADLIGHT',
    category: 'LIGHTING ARCHITECTURE',
    x: 32,
    y: 38,
    description: 'Predatory twin LED position lights flanked by a single piercing bi-functional LED projector beam.',
    spec: 'CLASS-D LED PROJECTOR',
  },
  {
    id: 'forks',
    name: '37MM UPSIDE DOWN FORKS',
    category: 'SUSPENSION DYNAMICS',
    x: 24,
    y: 58,
    description: 'Inverted front fork tubes improve structural rigidity and wheel control under aggressive cornering.',
    spec: '37MM INVERTED TELESCOPIC',
  },
  {
    id: 'engine',
    name: '155CC VVA LIQUID ENGINE',
    category: 'POWERTRAIN DNA',
    x: 48,
    y: 62,
    description: 'High-compression 4-valve powerplant with Variable Valve Actuation kicking in at 7,400 RPM.',
    spec: '18.4 PS @ 10,000 RPM / 14.1 NM',
  },
  {
    id: 'deltabox',
    name: 'DELTABOX RACING CHASSIS',
    category: 'STRUCTURAL RIGIDITY',
    x: 52,
    y: 44,
    description: 'Directly evolved from Yamaha YZR-M1 MotoGP heritage, delivering razor-sharp mass centralization.',
    spec: 'TWIN-SPAR DELTABOX FRAME',
  },
  {
    id: 'clutch',
    name: 'ASSIST & SLIPPER CLUTCH',
    category: 'DRIVETRAIN CONTROL',
    x: 62,
    y: 68,
    description: 'Prevents rear wheel hop during rapid downshifts into urban hairpins while reducing clutch lever effort.',
    spec: '6-SPEED TRANSMISSION',
  },
];

interface CinematicHeroProps {
  onBootProgress?: (state: HeroBootProgress) => void;
  isPreloaderDismissed?: boolean;
}

export const CinematicHero: React.FC<CinematicHeroProps> = ({
  onBootProgress,
  isPreloaderDismissed = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Deduplicated cached frames, status table, and in-flight promises (survives StrictMode remounts cleanly)
  const imagesRef = useRef<(HTMLImageElement | null)[]>(new Array(TOTAL_FRAMES).fill(null));
  const settledStatusRef = useRef<Array<'pending' | 'loaded' | 'failed'>>(
    new Array(TOTAL_FRAMES).fill('pending')
  );
  const inFlightRef = useRef<Map<number, Promise<boolean>>>(new Map());
  const onBootProgressRef = useRef(onBootProgress);
  useEffect(() => {
    onBootProgressRef.current = onBootProgress;
  }, [onBootProgress]);

  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);

  // Direct DOM refs to avoid React re-renders on scroll or image load frames
  const loadBarWrapRef = useRef<HTMLDivElement>(null);
  const loadBarFillRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLDivElement>(null);
  const timecodeRef = useRef<HTMLSpanElement>(null);

  // Animation frame scrubbing
  const currentFrameRef = useRef<number>(0);
  const targetFrameRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);
  const lastScrollTimeRef = useRef<number>(0);
  const lastScrollYRef = useRef<number>(0);
  const lastTimecodeSecRef = useRef<number>(-1);
  const showHotspotsRef = useRef<boolean>(false);
  const isFullyRevealedRef = useRef<boolean>(false);

  // Only threshold booleans update React state during scroll
  const [showHotspots, setShowHotspots] = useState<boolean>(false);
  const [isFullyRevealed, setIsFullyRevealed] = useState<boolean>(false);
  const [audioActive, setAudioActive] = useState<boolean>(false);

  // Format frame number to 3-digit string: 1 -> "001"
  const getFrameUrl = (idx: number): string => {
    const num = (idx + 1).toString().padStart(3, '0');
    return `${FRAME_PREFIX}${num}${FRAME_EXT}`;
  };

  // Declared before drawFrame so callbacks observe initialized reference cleanly
  const renderImageToCanvas = (
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement
  ) => {
    const targetW = img.naturalWidth || 1280;
    const targetH = img.naturalHeight || 720;

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);
  };

  // Draw current frame to canvas with nearest valid neighbor fallback
  const drawFrame = useCallback((frameIndex: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const img = imagesRef.current[frameIndex];
    if (!img || !img.complete || img.naturalWidth === 0) {
      let fallbackImg: HTMLImageElement | null = null;
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const prevImg = frameIndex - offset >= 0 ? imagesRef.current[frameIndex - offset] : null;
        if (prevImg && prevImg.complete && prevImg.naturalWidth > 0) {
          fallbackImg = prevImg;
          break;
        }
        const nextImg = frameIndex + offset < TOTAL_FRAMES ? imagesRef.current[frameIndex + offset] : null;
        if (nextImg && nextImg.complete && nextImg.naturalWidth > 0) {
          fallbackImg = nextImg;
          break;
        }
      }
      if (!fallbackImg) return;
      renderImageToCanvas(canvas, ctx, fallbackImg);
      return;
    }

    renderImageToCanvas(canvas, ctx, img);
  }, []);

  // Priority 1 -> Priority 2 -> Priority 3 loader with single source of truth & deduplication
  useEffect(() => {
    let isCancelled = false;
    let fontsSettled = false;
    let initialReady = settledStatusRef.current[0] !== 'pending';
    let experienceCommitted = false;

    const waitForFonts = (): Promise<void> => {
      if (typeof document === 'undefined' || !document.fonts?.ready) {
        fontsSettled = true;
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        const timer = window.setTimeout(() => {
          fontsSettled = true;
          resolve();
        }, FONT_TIMEOUT_MS);
        document.fonts.ready.then(
          () => {
            window.clearTimeout(timer);
            fontsSettled = true;
            resolve();
          },
          () => {
            window.clearTimeout(timer);
            fontsSettled = true;
            resolve();
          }
        );
      });
    };

    const emitTelemetry = () => {
      if (isCancelled) return;
      let loadedFrames = 0;
      let failedFrames = 0;
      for (let i = 0; i < TOTAL_FRAMES; i++) {
        const s = settledStatusRef.current[i];
        if (s === 'loaded') loadedFrames++;
        else if (s === 'failed') failedFrames++;
      }
      const totalSettled = loadedFrames + failedFrames;

      if (loadBarFillRef.current) {
        loadBarFillRef.current.style.width = `${(totalSettled / TOTAL_FRAMES) * 100}%`;
      }
      if (totalSettled >= TOTAL_FRAMES && loadBarWrapRef.current) {
        loadBarWrapRef.current.style.display = 'none';
      }

      // Boot progress weights Priority 1+2 milestones cleanly without stalling or going backwards
      let priority2Settled = 0;
      const priority2List = PRIORITY_KEYFRAMES.slice(1); // 11 nearby + key scrub frames
      for (const idx of priority2List) {
        if (settledStatusRef.current[idx] !== 'pending') {
          priority2Settled++;
        }
      }
      const frame0Settled = settledStatusRef.current[0] !== 'pending';
      const bootSettled =
        (fontsSettled ? 1 : 0) + (frame0Settled ? 1 : 0) + priority2Settled;
      const bootTotal = PRIORITY_KEYFRAMES.length + 1;

      let pct: number;
      let phase: LoadingPhase;

      if (experienceCommitted) {
        pct = 100;
        phase = 'EXPERIENCE READY';
      } else {
        // 0..8% fonts | 8..34% initial hero anchor frame 001 | 34..92% priority keyframes | 92..100% paint commit
        const fontWeight = fontsSettled ? 8 : 2;
        const frame0Weight = frame0Settled ? 26 : 0;
        const p2Weight = Math.round((priority2Settled / priority2List.length) * 58);
        pct = Math.min(96, fontWeight + frame0Weight + p2Weight);

        if (!frame0Settled) {
          phase = fontsSettled ? 'LOADING HERO FRAMES' : 'INITIALIZING SYSTEM';
        } else if (priority2Settled < priority2List.length) {
          phase = 'DECODING VISUAL ASSETS';
        } else {
          phase = 'PREPARING EXPERIENCE';
        }
      }

      onBootProgressRef.current?.({
        progress: pct,
        phase,
        bootSettled,
        bootTotal,
        loadedFrames,
        failedFrames,
        totalFrames: TOTAL_FRAMES,
        isInitialFrameReady: initialReady,
      });
    };

    const loadImage = (index: number): Promise<boolean> => {
      if (index < 0 || index >= TOTAL_FRAMES) return Promise.resolve(false);
      const currentStatus = settledStatusRef.current[index];
      if (currentStatus !== 'pending') {
        return Promise.resolve(currentStatus === 'loaded');
      }

      const existingPromise = inFlightRef.current.get(index);
      if (existingPromise) return existingPromise;

      const promise = new Promise<boolean>((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        let resolved = false;

        const finish = (ok: boolean) => {
          if (resolved) return;
          resolved = true;
          window.clearTimeout(timeoutId);
          img.onload = null;
          img.onerror = null;
          inFlightRef.current.delete(index);

          if (ok) {
            imagesRef.current[index] = img;
            settledStatusRef.current[index] = 'loaded';
          } else {
            settledStatusRef.current[index] = 'failed';
          }

          if (index === 0) {
            initialReady = true;
            if (ok && !isCancelled) {
              drawFrame(0);
            }
          }

          emitTelemetry();
          resolve(ok);
        };

        const timeoutId = window.setTimeout(() => finish(false), FRAME_TIMEOUT_MS);

        img.onload = () => {
          if (typeof img.decode === 'function') {
            img.decode().then(
              () => finish(true),
              () => finish(img.naturalWidth > 0)
            );
          } else {
            finish(img.naturalWidth > 0);
          }
        };

        img.onerror = () => finish(false);
        img.src = getFrameUrl(index);

        if (img.complete && img.naturalWidth > 0) {
          if (typeof img.decode === 'function') {
            img.decode().then(
              () => finish(true),
              () => finish(true)
            );
          } else {
            finish(true);
          }
        }
      });

      inFlightRef.current.set(index, promise);
      return promise;
    };

    const runPriorityPipeline = async () => {
      emitTelemetry();

      // Priority 1: Critical fonts + first Hero anchor frame (001) decoded & painted
      await Promise.all([waitForFonts().then(emitTelemetry), loadImage(0)]);
      if (isCancelled) return;
      drawFrame(0);

      // Priority 2: Controlled keyframe waves for instant initial scrub readiness
      for (const wave of PRIORITY_WAVE_GROUPS) {
        if (isCancelled) break;
        await Promise.all(wave.map(loadImage));
      }
      if (isCancelled) return;

      // Confirm at least one compositor frame after anchor draw before signaling 100% READY
      await new Promise<void>((r) => requestAnimationFrame(() => r()));
      if (isCancelled) return;
      experienceCommitted = true;
      emitTelemetry();

      // Priority 3: Background stream remaining frames nearest to current scroll position
      const BATCH_SIZE = 3;
      while (!isCancelled) {
        const anchorFrame = Math.round(targetFrameRef.current);
        const pending: number[] = [];
        for (let i = 0; i < TOTAL_FRAMES; i++) {
          if (settledStatusRef.current[i] === 'pending') {
            pending.push(i);
          }
        }
        if (pending.length === 0) break;

        pending.sort((a, b) => Math.abs(a - anchorFrame) - Math.abs(b - anchorFrame));
        const chunk = pending.slice(0, BATCH_SIZE);
        await Promise.all(chunk.map(loadImage));
        if (!isCancelled) {
          await new Promise((r) => setTimeout(r, 28));
        }
      }
    };

    runPriorityPipeline();

    return () => {
      isCancelled = true;
    };
  }, [drawFrame]);

  // Sync scroll position to target frame & visibility-gated on-demand RAF loop
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isNearViewport = true;
    let lastRenderedFrame = -1;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const applyDOMChoreography = (p: number) => {
      if (headlineRef.current) {
        const headlineOpacity = Math.max(0.08, 1 - p * 1.6);
        const headlineTranslateY = p * -80;
        headlineRef.current.style.opacity = headlineOpacity.toFixed(3);
        headlineRef.current.style.transform = `translate3d(-50%, calc(-50% + ${headlineTranslateY.toFixed(1)}px), 0)`;
      }

      const sec = Math.floor(p * 24);
      if (sec !== lastTimecodeSecRef.current && timecodeRef.current) {
        lastTimecodeSecRef.current = sec;
        timecodeRef.current.textContent = `STUDIO 01 — SHEET LIFT 00:00:${sec.toString().padStart(2, '0')}`;
      }

      const nextShowHotspots = p > 0.78;
      if (nextShowHotspots !== showHotspotsRef.current) {
        showHotspotsRef.current = nextShowHotspots;
        setShowHotspots(nextShowHotspots);
      }

      const nextFullyRevealed = p > 0.88;
      if (nextFullyRevealed !== isFullyRevealedRef.current) {
        isFullyRevealedRef.current = nextFullyRevealed;
        setIsFullyRevealed(nextFullyRevealed);
      }
    };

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

      const p = currentFrameRef.current / (TOTAL_FRAMES - 1);
      applyDOMChoreography(p);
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
      const target = Math.floor(progress * (TOTAL_FRAMES - 1));
      if (target !== targetFrameRef.current) {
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

      if (velocity > 0.15) {
        soundEngine.throttle(Math.min(1, velocity * 0.45));
      }
    };

    const obs = new IntersectionObserver(
      ([entry]) => {
        isNearViewport = entry.isIntersecting;
        if (entry.isIntersecting) {
          handleScroll();
        }
      },
      { rootMargin: '500px 0px' }
    );
    obs.observe(container);

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    const unsubscribeSound = soundEngine.subscribe((active) => {
      setAudioActive(active);
    });

    return () => {
      obs.disconnect();
      window.removeEventListener('scroll', handleScroll);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      unsubscribeSound();
    };
  }, [drawFrame]);

  return (
    <section
      id="reveal-section"
      ref={containerRef}
      style={{
        position: 'relative',
        height: '420vh', // Generous scroll track for cinematic scrub
        backgroundColor: '#050505',
      }}
    >
      {/* Pinned Sticky Viewport */}
      <div
        className="hero-sticky-viewport"
        style={{
          position: 'sticky',
          top: 0,
          left: 0,
          width: '100%',
          height: '100vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Ambient Studio Lighting Overhead Bars (VANTA aesthetic) with smooth bloom */}
        <motion.div
          className="ambient-light-bars"
          initial={{ opacity: 0, scaleX: 0.85 }}
          animate={isPreloaderDismissed ? { opacity: 1, scaleX: 1 } : { opacity: 0, scaleX: 0.85 }}
          transition={{ duration: 1.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        />
        <motion.div
          className="studio-lasers"
          initial={{ opacity: 0 }}
          animate={isPreloaderDismissed ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 1.8, delay: 0.2 }}
        />
        <div className="studio-lines-overlay" />

        {/* Cinematic Canvas with smooth atmospheric camera reveal (1:1 native 1280x720 blit, GPU cover scale) */}
        <motion.canvas
          ref={canvasRef}
          className="hero-canvas-media"
          width={1280}
          height={720}
          initial={{ opacity: 0, scale: 1.035, filter: 'brightness(0.65) blur(6px)' }}
          animate={
            isPreloaderDismissed
              ? { opacity: 1, scale: 1, filter: 'brightness(1) blur(0px)' }
              : { opacity: 0, scale: 1.035, filter: 'brightness(0.65) blur(6px)' }
          }
          transition={{ duration: 1.35, ease: [0.16, 1, 0.3, 1] }}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center',
            willChange: 'transform',
            zIndex: 3,
            pointerEvents: 'none',
          }}
        />

        {/* Static CSS Bottom Vignette (eliminates per-frame canvas linear gradient creation) */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '25%',
            background: 'linear-gradient(to bottom, rgba(5, 5, 5, 0) 0%, rgba(5, 5, 5, 0.95) 100%)',
            zIndex: 4,
            pointerEvents: 'none',
          }}
        />

        {/* Buffering Progress Indicator (Top fine line - DOM ref driven) */}
        <div
          ref={loadBarWrapRef}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '2px',
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            zIndex: 90,
          }}
        >
          <div
            ref={loadBarFillRef}
            style={{
              height: '100%',
              width: '0%',
              backgroundColor: '#FF5A1F',
              transition: 'width 0.15s ease',
              boxShadow: '0 0 10px #FF5A1F',
            }}
          />
        </div>

        {/* Rotated Vertical Labels (Signature VANTA element with Framer Motion) */}
        <motion.div
          initial={{ opacity: 0, filter: 'blur(6px)' }}
          animate={isPreloaderDismissed ? { opacity: 0.55, filter: 'blur(0px)' } : { opacity: 0, filter: 'blur(6px)' }}
          transition={{ duration: 1.25, delay: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="vertical-label-left"
        >
          YAMAHA MOTORWERKE — EST. 1955 / DARK SIDE 2026
        </motion.div>
        <motion.div
          initial={{ opacity: 0, filter: 'blur(6px)' }}
          animate={isPreloaderDismissed ? { opacity: 0.55, filter: 'blur(0px)' } : { opacity: 0, filter: 'blur(6px)' }}
          transition={{ duration: 1.25, delay: 0.95, ease: [0.16, 1, 0.3, 1] }}
          className="vertical-label-right"
        >
          {isFullyRevealed ? 'UNVEIL COMPLETE // 100%' : 'PURE STREET DNA // 155CC VVA'}
        </motion.div>

        {/* ==========================================================
            HUD OVERLAYS & MICRO-TELEMETRY (Direct VANTA art direction)
            ========================================================== */}

        {/* Top HUD Row with Framer Motion Stagger */}
        <motion.div
          initial={{ opacity: 0, y: -25, filter: 'blur(8px)' }}
          animate={
            isPreloaderDismissed
              ? { opacity: 1, y: 0, filter: 'blur(0px)' }
              : { opacity: 0, y: -25, filter: 'blur(8px)' }
          }
          transition={{ duration: 1.15, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="hero-top-hud"
          style={{
            position: 'relative',
            zIndex: 10,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            pointerEvents: 'none',
          }}
        >
          {/* Upper Left: 30x / 155cc Monocoque / Deltabox */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.2rem' }}>
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(2.5rem, 4.5vw, 3.8rem)',
                  lineHeight: 0.9,
                  color: '#FFFFFF',
                  letterSpacing: '0.02em',
                }}
              >
                155
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '1rem',
                  color: '#FF5A1F',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                }}
              >
                cc
              </span>
            </div>
            <span
              className="micro-label"
              style={{ letterSpacing: '0.22em', marginTop: '0.35rem' }}
            >
              DELTA-BOX CHASSIS // SOHC 4V
            </span>
          </div>

          {/* Upper Right: 001/150 Allocation */}
          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '0.15rem' }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 'clamp(1.5rem, 2.5vw, 2rem)',
                  fontWeight: 700,
                  color: '#FF5A1F',
                  letterSpacing: '0.05em',
                  lineHeight: 1,
                }}
              >
                001
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 'clamp(1rem, 1.8vw, 1.3rem)',
                  color: 'rgba(255, 255, 255, 0.45)',
                  letterSpacing: '0.05em',
                }}
              >
                /150
              </span>
            </div>
            <span
              className="micro-label"
              style={{ letterSpacing: '0.24em', marginTop: '0.35rem' }}
            >
              BLACK EDITION ALLOCATION
            </span>
          </div>
        </motion.div>

        {/* Center Headline Section (Direct DOM scroll transform + opacity) */}
        <div
          ref={headlineRef}
          className="hero-headline-wrap"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate3d(-50%, -50%, 0)',
            width: '90%',
            maxWidth: '1440px',
            zIndex: 10,
            pointerEvents: 'none',
            opacity: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            willChange: 'transform, opacity',
          }}
        >
          {/* Subtitle tag with pulsing dot */}
          <motion.div
            initial={{ opacity: 0, x: -25, filter: 'blur(6px)' }}
            animate={
              isPreloaderDismissed
                ? { opacity: 1, x: 0, filter: 'blur(0px)' }
                : { opacity: 0, x: -25, filter: 'blur(6px)' }
            }
            transition={{ duration: 1.0, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              marginBottom: '0.75rem',
            }}
          >
            <span className="dot-record" />
            <span
              ref={timecodeRef}
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'clamp(0.65rem, 1vw, 0.8rem)',
                letterSpacing: '0.24em',
                color: '#888888',
                textTransform: 'uppercase',
              }}
            >
              STUDIO 01 — SHEET LIFT 00:00:00
            </span>
          </motion.div>

          {/* Primary Giant Headline: "RAISE the INSTINCT" with Masked Clip Reveal & Optical Blur */}
          <div
            style={{
              lineHeight: 0.85,
              textTransform: 'uppercase',
              userSelect: 'none',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Mask Container Line 1 */}
            <div style={{ overflow: 'hidden', paddingBottom: '0.06em' }}>
              <motion.h1
                className="hero-title-word"
                initial={{ y: '105%', opacity: 0, filter: 'blur(12px)' }}
                animate={
                  isPreloaderDismissed
                    ? { y: '0%', opacity: 1, filter: 'blur(0px)' }
                    : { y: '105%', opacity: 0, filter: 'blur(12px)' }
                }
                transition={{
                  duration: 1.25,
                  delay: 0.32,
                  ease: [0.16, 1, 0.3, 1],
                }}
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(4.8rem, 13.5vw, 12.5rem)',
                  color: '#F1F1F1',
                  margin: 0,
                  letterSpacing: '0.02em',
                  textShadow: '0 4px 40px rgba(0, 0, 0, 0.8)',
                  display: 'block',
                  willChange: 'transform, opacity, filter',
                }}
              >
                RAISE
              </motion.h1>
            </div>

            {/* Mask Container Line 2 */}
            <div style={{ overflow: 'hidden', paddingBottom: '0.06em' }}>
              <motion.div
                initial={{ y: '105%', opacity: 0, filter: 'blur(12px)' }}
                animate={
                  isPreloaderDismissed
                    ? { y: '0%', opacity: 1, filter: 'blur(0px)' }
                    : { y: '105%', opacity: 0, filter: 'blur(12px)' }
                }
                transition={{
                  duration: 1.35,
                  delay: 0.48,
                  ease: [0.16, 1, 0.3, 1],
                }}
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 'clamp(0.5rem, 2vw, 1.8rem)',
                  flexWrap: 'nowrap',
                  willChange: 'transform, opacity, filter',
                }}
              >
                <span
                  className="hero-title-the"
                  style={{
                    fontFamily: 'var(--font-editorial)',
                    fontSize: 'clamp(3.5rem, 9vw, 8.5rem)',
                    textTransform: 'lowercase',
                    color: '#FFFFFF',
                    fontStyle: 'italic',
                    fontWeight: 400,
                    letterSpacing: '-0.02em',
                    lineHeight: 0.85,
                  }}
                >
                  the
                </span>
                <span
                  className="hero-title-word"
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 'clamp(4.8rem, 13.5vw, 12.5rem)',
                    color: '#F1F1F1',
                    letterSpacing: '0.02em',
                    textShadow: '0 4px 40px rgba(0, 0, 0, 0.8)',
                  }}
                >
                  INSTINCT.
                </span>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Fully Revealed State Callout (Fades in when reveal reaches 80%+) */}
        {showHotspots && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 15,
              pointerEvents: 'auto',
            }}
          >
            {BIKE_HOTSPOTS.map((spot) => (
              <div
                key={spot.id}
                onClick={() => setActiveHotspot(spot)}
                className="hotspot-node"
                style={{
                  top: `${spot.y}%`,
                  left: `${spot.x}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                title={spot.name}
              />
            ))}
          </div>
        )}

        {/* Bottom HUD Bar with Framer Motion entrance */}
        <motion.div
          initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }}
          animate={
            isPreloaderDismissed
              ? { opacity: 1, y: 0, filter: 'blur(0px)' }
              : { opacity: 0, y: 30, filter: 'blur(8px)' }
          }
          transition={{ duration: 1.2, delay: 0.72, ease: [0.16, 1, 0.3, 1] }}
          className="hero-bottom-hud"
          style={{
            position: 'relative',
            zIndex: 10,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            pointerEvents: 'none',
          }}
        >
          {/* Bottom Left: Editorial statement & Driver Aids mark */}
          <div
            className="hero-bottom-editorial"
            style={{ maxWidth: '440px', display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'clamp(0.75rem, 1vw, 0.9rem)',
                lineHeight: 1.5,
                color: 'rgba(255, 255, 255, 0.72)',
                margin: 0,
              }}
            >
              One hundred thirty-nine kilos of pure hyper-naked fury. One liquid-cooled engine tuned for darkness. The MT-15 does not ask for permission.
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              {/* Minimal 0 switch icon from VANTA */}
              <div
                style={{
                  width: '18px',
                  height: '24px',
                  border: '1.5px solid rgba(255, 255, 255, 0.45)',
                  borderRadius: '999px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div style={{ width: '4px', height: '8px', background: '#FF5A1F', borderRadius: '1px' }} />
              </div>
              <span className="micro-label" style={{ color: '#888888', letterSpacing: '0.2em' }}>
                ZERO APOLOGIES // STREET TCS ACTIVE
              </span>
            </div>
          </div>

          {/* Bottom Right: Stacked words & Motor Idle Toggle */}
          <div
            className="hero-bottom-right"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: '1.25rem',
              pointerEvents: 'auto',
            }}
          >
            <div
              className="hero-stacked-words"
              style={{
                textAlign: 'right',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.68rem',
                letterSpacing: '0.28em',
                lineHeight: 1.6,
                color: 'rgba(255, 255, 255, 0.65)',
                userSelect: 'none',
              }}
            >
              <div>UNBREAKABLE</div>
              <div>UNSTOPPABLE</div>
              <div style={{ color: '#FF5A1F' }}>UNRIVALED</div>
            </div>

            {/* Floating Motor Idle Audio Button */}
            <button
              onClick={() => soundEngine.toggle()}
              className={`btn-pill-toggle ${audioActive ? 'active' : ''}`}
            >
              <div className={`audio-waves ${audioActive ? 'playing' : ''}`}>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
              </div>
              <span>{audioActive ? 'MOTOR IDLE ON' : 'MOTOR IDLE OFF'}</span>
            </button>
          </div>
        </motion.div>

        {/* Hotspot Inspection Modal / Tooltip */}
        {activeHotspot && (
          <div
            style={{
              position: 'absolute',
              top: `${Math.min(75, Math.max(20, activeHotspot.y))}%`,
              left: `${Math.min(75, Math.max(25, activeHotspot.x))}%`,
              transform: 'translate(-50%, -120%)',
              zIndex: 50,
              background: 'rgba(12, 12, 12, 0.95)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              padding: '1.25rem 1.5rem',
              borderRadius: '4px',
              maxWidth: '320px',
              backdropFilter: 'blur(16px)',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.85)',
              pointerEvents: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <span className="micro-label" style={{ color: '#FF5A1F' }}>
                {activeHotspot.category}
              </span>
              <button
                onClick={() => setActiveHotspot(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#888888',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  lineHeight: 1,
                }}
              >
                ✕
              </button>
            </div>
            <h4
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.35rem',
                letterSpacing: '0.06em',
                color: '#FFFFFF',
                margin: '0 0 0.5rem 0',
              }}
            >
              {activeHotspot.name}
            </h4>
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: '0.8rem',
                color: '#AAAAAA',
                lineHeight: 1.45,
                margin: '0 0 0.85rem 0',
              }}
            >
              {activeHotspot.description}
            </p>
            <div
              style={{
                paddingTop: '0.65rem',
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span className="micro-label" style={{ color: '#666666' }}>SPECIFICATION</span>
              <span className="micro-label-bright" style={{ color: '#FF5A1F' }}>{activeHotspot.spec}</span>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .hero-top-hud {
          padding: 6rem 3.5rem 0 3.5rem;
        }
        .hero-bottom-hud {
          padding: 0 3.5rem 2.5rem 3.5rem;
        }
        .hero-stacked-words {
          display: flex;
          flex-direction: column;
        }

        @media (max-width: 959px) {
          #reveal-section {
            height: 340vh !important;
          }
          .hero-sticky-viewport {
            height: 100vh !important;
            height: 100dvh !important;
            padding-top: env(safe-area-inset-top, 0px);
            padding-bottom: env(safe-area-inset-bottom, 0px);
          }
          .hero-top-hud {
            padding: calc(4.15rem + env(safe-area-inset-top, 0px)) 1.15rem 0 1.15rem !important;
            gap: 0.75rem !important;
          }
          .hero-top-hud .micro-label {
            font-size: 0.56rem !important;
            letter-spacing: 0.12em !important;
          }
          .hero-headline-wrap {
            top: clamp(27.5%, 28dvh, 29.5%) !important;
            width: 92% !important;
          }
          .hero-title-word {
            font-size: clamp(2.9rem, 13vw, 4.9rem) !important;
          }
          .hero-title-the {
            font-size: clamp(1.95rem, 8.5vw, 3.4rem) !important;
          }
          .hero-bottom-hud {
            padding: 0 1.15rem calc(1.05rem + env(safe-area-inset-bottom, 0px)) 1.15rem !important;
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 0.7rem !important;
          }
          .hero-bottom-editorial {
            max-width: 100% !important;
          }
          .hero-bottom-editorial p {
            font-size: 0.74rem !important;
            line-height: 1.42 !important;
          }
          .hero-bottom-right {
            width: 100% !important;
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
          }
          .hero-stacked-words {
            display: none !important;
          }
        }
        @media (max-width: 959px) and (orientation: portrait) {
          .hero-canvas-media {
            top: 33dvh !important;
            bottom: auto !important;
            left: 0 !important;
            right: 0 !important;
            width: 100% !important;
            height: 41.5dvh !important;
            object-fit: cover !important;
            object-position: 50% 54% !important;
            -webkit-mask-image: linear-gradient(to bottom, transparent 0%, black 14%, black 85%, transparent 100%);
            mask-image: linear-gradient(to bottom, transparent 0%, black 14%, black 85%, transparent 100%);
          }
        }
      `}</style>
    </section>
  );
};
