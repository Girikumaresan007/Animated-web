import React, { useEffect, useRef } from 'react';
import { soundEngine } from './SoundEngine';
import {
  buildPriorityKeyframes,
  drawCanvasFrameWithFallback,
  getOptimalConcurrency,
  isSaveDataEnabled,
  markGenesisSequenceComplete,
  onHeroSequenceComplete,
  runSlidingFramePool,
  setImageFetchPriority,
} from '../utils/frameLoader';

// Exact 69 extracted gif frames from public/race/
const RACE_FRAMES: string[] = [
  "frame_00_delay-0.04s.webp",
  "frame_01_delay-0.04s.webp",
  "frame_02_delay-0.05s.webp",
  "frame_03_delay-0.04s.webp",
  "frame_04_delay-0.04s.webp",
  "frame_05_delay-0.04s.webp",
  "frame_06_delay-0.04s.webp",
  "frame_07_delay-0.04s.webp",
  "frame_08_delay-0.05s.webp",
  "frame_09_delay-0.04s.webp",
  "frame_10_delay-0.04s.webp",
  "frame_11_delay-0.04s.webp",
  "frame_12_delay-0.04s.webp",
  "frame_13_delay-0.04s.webp",
  "frame_14_delay-0.05s.webp",
  "frame_15_delay-0.04s.webp",
  "frame_16_delay-0.04s.webp",
  "frame_17_delay-0.04s.webp",
  "frame_18_delay-0.04s.webp",
  "frame_19_delay-0.04s.webp",
  "frame_20_delay-0.05s.webp",
  "frame_21_delay-0.04s.webp",
  "frame_22_delay-0.04s.webp",
  "frame_23_delay-0.04s.webp",
  "frame_24_delay-0.04s.webp",
  "frame_25_delay-0.04s.webp",
  "frame_26_delay-0.05s.webp",
  "frame_27_delay-0.04s.webp",
  "frame_28_delay-0.04s.webp",
  "frame_29_delay-0.04s.webp",
  "frame_30_delay-0.04s.webp",
  "frame_31_delay-0.04s.webp",
  "frame_32_delay-0.05s.webp",
  "frame_33_delay-0.04s.webp",
  "frame_34_delay-0.04s.webp",
  "frame_35_delay-0.04s.webp",
  "frame_36_delay-0.04s.webp",
  "frame_37_delay-0.04s.webp",
  "frame_38_delay-0.05s.webp",
  "frame_39_delay-0.04s.webp",
  "frame_40_delay-0.04s.webp",
  "frame_41_delay-0.04s.webp",
  "frame_42_delay-0.04s.webp",
  "frame_43_delay-0.04s.webp",
  "frame_44_delay-0.05s.webp",
  "frame_45_delay-0.04s.webp",
  "frame_46_delay-0.04s.webp",
  "frame_47_delay-0.04s.webp",
  "frame_48_delay-0.04s.webp",
  "frame_49_delay-0.04s.webp",
  "frame_50_delay-0.05s.webp",
  "frame_51_delay-0.04s.webp",
  "frame_52_delay-0.04s.webp",
  "frame_53_delay-0.04s.webp",
  "frame_54_delay-0.04s.webp",
  "frame_55_delay-0.04s.webp",
  "frame_56_delay-0.05s.webp",
  "frame_57_delay-0.04s.webp",
  "frame_58_delay-0.04s.webp",
  "frame_59_delay-0.04s.webp",
  "frame_60_delay-0.04s.webp",
  "frame_61_delay-0.04s.webp",
  "frame_62_delay-0.05s.webp",
  "frame_63_delay-0.04s.webp",
  "frame_64_delay-0.04s.webp",
  "frame_65_delay-0.04s.webp",
  "frame_66_delay-0.04s.webp",
  "frame_67_delay-0.04s.webp",
  "frame_68_delay-0.05s.webp"
];

const TOTAL_RACE_FRAMES = RACE_FRAMES.length; // 69 frames

interface DetailCardData {
  id: string;
  tag: string;
  title: string;
  copy: string;
  techSpec: string;
  frameSrc: string;
  objectPos: string;
}

const DETAIL_CARDS: DetailCardData[] = [
  {
    id: 'card-face',
    tag: '01 / THE FACE',
    title: 'THE FACE',
    copy: 'Headlight. Instinct. Presence.',
    techSpec: 'BI-FUNCTIONAL LED // 37MM INVERTED FORKS',
    frameSrc: '/race/frame_06_delay-0.04s.webp',
    objectPos: '50% 32%',
  },
  {
    id: 'card-core',
    tag: '02 / THE CORE',
    title: 'THE CORE',
    copy: 'Raw engineering. Pure aggression.',
    techSpec: 'DELTABOX CHASSIS // 155CC VVA LIQUID SOHC',
    frameSrc: '/race/frame_30_delay-0.04s.webp',
    objectPos: '45% 48%',
  },
  {
    id: 'card-edge',
    tag: '03 / THE EDGE',
    title: 'THE EDGE',
    copy: 'Control. Grip. Precision.',
    techSpec: '140MM REAR RADIAL // TRACTION SMOKE DRIFT',
    frameSrc: '/race/frame_64_delay-0.04s.webp',
    objectPos: '35% 62%',
  },
];

export const GenesisRaceExperience: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Cached frame images
  const imagesRef = useRef<(HTMLImageElement | null)[]>(new Array(TOTAL_RACE_FRAMES).fill(null));
  const currentFrameRef = useRef<number>(0);
  const targetFrameRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);

  // Direct DOM refs so scroll animation runs at 60fps with ZERO React re-renders
  const typoOuterRef = useRef<HTMLDivElement>(null);
  const bgDarkenRef = useRef<HTMLDivElement>(null);
  const cardsGroupRef = useRef<HTMLDivElement>(null);
  const cardsHeaderRef = useRef<HTMLDivElement>(null);
  const card1Ref = useRef<HTMLDivElement>(null);
  const card2Ref = useRef<HTMLDivElement>(null);
  const card3Ref = useRef<HTMLDivElement>(null);
  const streamTextRef = useRef<HTMLSpanElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const progressLabelRef = useRef<HTMLSpanElement>(null);
  const phaseLabelRef = useRef<HTMLDivElement>(null);

  const targetProgressRef = useRef<number>(0);
  const lerpedProgressRef = useRef<number>(0);
  const lastRenderedProgressRef = useRef<number>(-1);
  const lastDrawnFrameRef = useRef<number>(-1);
  const lastPhaseRef = useRef<string>('');
  const lastStreamPctRef = useRef<number>(-1);
  const lastScrollTimeRef = useRef<number>(0);
  const lastScrollYRef = useRef<number>(0);
  const inFlightRef = useRef<Map<number, Promise<HTMLImageElement | null>>>(new Map());

  // Draw frame 1:1 into native 800x450 canvas with nearest-frame neighbor fallback
  const drawFrame = (frameIndex: number) => {
    drawCanvasFrameWithFallback(canvasRef.current, imagesRef.current, frameIndex, 800, 450);
  };

  // Coordinated progressive preload: starts when Hero completes (desktop/fast net) or on section approach
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isCancelled = false;
    let hasStartedFullPreload = false;

    const loadImage = (
      index: number,
      priority: 'high' | 'low' | 'auto' = 'auto'
    ): Promise<HTMLImageElement | null> => {
      if (index < 0 || index >= TOTAL_RACE_FRAMES) return Promise.resolve(null);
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
        img.src = `/race/${RACE_FRAMES[index]}`;
      });

      inFlightRef.current.set(index, promise);
      return promise;
    };

    const loadRestOfSequence = async () => {
      if (hasStartedFullPreload) return;
      hasStartedFullPreload = true;

      // Priority card frames first alongside dense keyframe skeleton
      await Promise.all([loadImage(0, 'high'), loadImage(6, 'high'), loadImage(30, 'high'), loadImage(64, 'high')]);

      const concurrency = getOptimalConcurrency('background');
      const keyIndices = buildPriorityKeyframes(TOTAL_RACE_FRAMES, 10, 3);
      await runSlidingFramePool(
        keyIndices,
        concurrency,
        (idx) => loadImage(idx, 'high'),
        {
          isCancelled: () => isCancelled,
          isAlreadySettled: (idx) => Boolean(imagesRef.current[idx]),
          respectScrollPacing: true,
        }
      );

      const remaining: number[] = [];
      for (let i = 0; i < TOTAL_RACE_FRAMES; i++) {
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

      if (!isCancelled) {
        markGenesisSequenceComplete();
      }
    };

    const unsubHero = !isSaveDataEnabled()
      ? onHeroSequenceComplete(() => {
          if (!isCancelled) loadRestOfSequence();
        })
      : () => {};

    const preloadObs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          loadRestOfSequence();
          preloadObs.disconnect();
        }
      },
      { rootMargin: '2200px 0px' }
    );
    preloadObs.observe(container);

    return () => {
      isCancelled = true;
      unsubHero();
      preloadObs.disconnect();
    };
  }, []);

  // Scroll listener + visibility-gated on-demand RAF loop updating DOM refs cleanly
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isNearViewport = false;
    let pointerEventsActive = false;

    const applyDOMStyles = (sp: number) => {
      // PHASE 02: GIANT HORIZONTAL MT-15 TYPOGRAPHY (0.06 -> 0.50)
      if (typoOuterRef.current) {
        const typoT = Math.max(0, Math.min(1, (sp - 0.06) / (0.50 - 0.06)));
        const typoX = 100 - typoT * 225;
        const typoOpacity =
          typoT <= 0 ? 0 : typoT < 0.1 ? typoT / 0.1 : typoT > 0.88 ? (1 - typoT) / 0.12 : 1;
        const typoScale = 0.96 + Math.sin(typoT * Math.PI) * 0.08;
        typoOuterRef.current.style.transform = `translate3d(${typoX.toFixed(2)}vw, 0, 0) scale(${typoScale.toFixed(4)})`;
        typoOuterRef.current.style.opacity = typoOpacity.toFixed(3);
      }

      // PHASE 03 & 04 CARDS + VIGNETTE (0.48 -> 1.0)
      const phase4T = Math.max(0, Math.min(1, (sp - 0.82) / (1 - 0.82)));
      const bgDarken = Math.min(0.85, 0.35 + phase4T * 0.5);
      if (bgDarkenRef.current) {
        bgDarkenRef.current.style.opacity = ((bgDarken - 0.35) / 0.5).toFixed(3);
      }

      const cardsGroupY = -phase4T * 130;
      const cardsGroupOpacity = Math.max(0, 1 - phase4T * 1.3);
      if (cardsGroupRef.current) {
        cardsGroupRef.current.style.transform = `translate3d(-50%, calc(-50% + ${cardsGroupY.toFixed(1)}px), 0)`;
        cardsGroupRef.current.style.opacity = cardsGroupOpacity.toFixed(3);
        const nextPE = cardsGroupOpacity > 0.1;
        if (nextPE !== pointerEventsActive) {
          pointerEventsActive = nextPE;
          cardsGroupRef.current.style.pointerEvents = nextPE ? 'auto' : 'none';
        }
      }

      const applyCard = (el: HTMLDivElement | null, start: number, end: number, isFirst = false) => {
        if (!el) return;
        const t = Math.max(0, Math.min(1, (sp - start) / (end - start)));
        const y = (1 - t) * 75;
        const scale = 0.94 + t * 0.06;
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        el.style.opacity = t.toFixed(3);
        if (isFirst && cardsHeaderRef.current) {
          cardsHeaderRef.current.style.opacity = t.toFixed(3);
        }
      };

      applyCard(card1Ref.current, 0.48, 0.65, true);
      applyCard(card2Ref.current, 0.56, 0.73);
      applyCard(card3Ref.current, 0.64, 0.81);

      const pct = Math.round(sp * 100);
      if (pct !== lastStreamPctRef.current) {
        lastStreamPctRef.current = pct;
        if (progressBarRef.current) progressBarRef.current.style.width = `${pct}%`;
        if (progressLabelRef.current) progressLabelRef.current.textContent = `SCROLL CINEMATIC // ${pct}%`;
        if (streamTextRef.current) streamTextRef.current.textContent = `STREAM ${pct}% // 69 HIGH-OCTANE FRAMES`;
      }

      const phaseText =
        sp < 0.5
          ? 'PHASE 02 // TYPOGRAPHY'
          : sp < 0.82
          ? 'PHASE 03 // DETAIL CARDS'
          : 'PHASE 04 // TRANSITION';
      if (phaseText !== lastPhaseRef.current && phaseLabelRef.current) {
        lastPhaseRef.current = phaseText;
        phaseLabelRef.current.textContent = phaseText;
      }
    };

    const updateLoop = () => {
      const prevLerp = lerpedProgressRef.current;
      const targetP = targetProgressRef.current;
      const diffP = targetP - prevLerp;

      const curr = currentFrameRef.current;
      const target = targetFrameRef.current;
      const diffF = target - curr;

      const pActive = Math.abs(diffP) > 0.00025;
      const fActive = Math.abs(diffF) >= 0.05;

      if (pActive) {
        lerpedProgressRef.current = prevLerp + diffP * 0.16;
      } else {
        lerpedProgressRef.current = targetP;
      }

      if (fActive) {
        const nextF = curr + diffF * 0.24;
        currentFrameRef.current = nextF;
        const rounded = Math.round(nextF);
        if (rounded !== lastDrawnFrameRef.current) {
          lastDrawnFrameRef.current = rounded;
          drawFrame(rounded);
        }
      } else if (curr !== target) {
        currentFrameRef.current = target;
        const rounded = Math.round(target);
        if (rounded !== lastDrawnFrameRef.current) {
          lastDrawnFrameRef.current = rounded;
          drawFrame(rounded);
        }
      }

      if (Math.abs(lerpedProgressRef.current - lastRenderedProgressRef.current) > 0.0002) {
        lastRenderedProgressRef.current = lerpedProgressRef.current;
        applyDOMStyles(lerpedProgressRef.current);
      }

      if (pActive || fActive) {
        rafIdRef.current = requestAnimationFrame(updateLoop);
      } else {
        rafIdRef.current = null;
      }
    };

    const scheduleLoop = () => {
      if (rafIdRef.current === null) {
        rafIdRef.current = requestAnimationFrame(updateLoop);
      }
    };

    const handleScroll = () => {
      if (!isNearViewport) return;
      const rect = container.getBoundingClientRect();
      const scrollableDist = rect.height - window.innerHeight;
      if (scrollableDist <= 0) return;

      const progress = Math.max(0, Math.min(1, -rect.top / scrollableDist));
      targetProgressRef.current = progress;
      targetFrameRef.current = Math.min(
        TOTAL_RACE_FRAMES - 1,
        Math.floor(progress * (TOTAL_RACE_FRAMES - 1))
      );
      scheduleLoop();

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
    applyDOMStyles(0);
    handleScroll();

    return () => {
      visObs.disconnect();
      window.removeEventListener('scroll', handleScroll);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  return (
    <section
      id="genesis-race-section"
      ref={containerRef}
      style={{
        position: 'relative',
        height: '380vh', // Generous sticky scroll track
        backgroundColor: '#050505',
        color: '#F1F1F1',
      }}
    >
      {/* Pinned 100vh Sticky Viewport */}
      <div
        className="genesis-sticky-viewport"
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
        {/* ===================================================================
            PHASE 01: FULL-SCREEN CINEMATIC MOTORCYCLE CANVAS
            =================================================================== */}
        <canvas
          ref={canvasRef}
          className="genesis-canvas-media"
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
            zIndex: 1,
            pointerEvents: 'none',
          }}
        />

        {/* ===================================================================
            PHASE 02: GIANT HORIZONTAL MT-15 TYPOGRAPHY (LOW-SHADE TRANSPARENCY)
            zIndex: 6 smoothly travels across the motorcycle video scene.
            Rendered with translucent low shades (rgba white + subtle stroke + glow)
            so the motorcycle, inverted forks, LED eyes and smoke show through
            with ZERO cutout masking lines or smoke glitches!
            =================================================================== */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: 0,
            width: '100%',
            transform: `translateY(-50%)`,
            zIndex: 6,
            pointerEvents: 'none',
            overflow: 'visible',
            whiteSpace: 'nowrap',
          }}
        >
          <div
            ref={typoOuterRef}
            style={{
              display: 'inline-block',
              transform: 'translate3d(100vw, 0, 0) scale(0.96)',
              opacity: 0,
              willChange: 'transform, opacity',
            }}
          >
            <h2
              className="genesis-hero-typo"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(24vw, 34vw, 42vw)',
                lineHeight: 0.8,
                letterSpacing: '-0.03em',
                color: 'rgba(255, 255, 255, 0.32)',
                margin: 0,
                textTransform: 'uppercase',
                textShadow: '0 20px 60px rgba(0, 0, 0, 0.9), 0 0 60px rgba(255, 255, 255, 0.1)',
                userSelect: 'none',
              }}
            >
              MT-15
            </h2>
          </div>
        </div>

        {/* Cinematic Vignette & Lighting Atmosphere (Split static base + GPU opacity layer) */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 12,
            pointerEvents: 'none',
            background: 'radial-gradient(ellipse at center, rgba(5, 5, 5, 0.15) 0%, rgba(5, 5, 5, 0.35) 85%)',
          }}
        />
        <div
          ref={bgDarkenRef}
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 12,
            pointerEvents: 'none',
            opacity: 0,
            background: 'radial-gradient(ellipse at center, rgba(5, 5, 5, 0) 0%, rgba(5, 5, 5, 0.8) 85%)',
            willChange: 'opacity',
          }}
        />

        {/* Ambient Top Light Bar & Lasers from VANTA Design System */}
        <div className="ambient-light-bars" style={{ zIndex: 12, opacity: 0.65 }} />
        <div className="studio-lasers" style={{ zIndex: 12, opacity: 0.2 }} />
        <div className="studio-lines-overlay" style={{ zIndex: 12, opacity: 0.4 }} />

        {/* Top Fade Gradient for clean separation from Manifesto */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '18vh',
            background: 'linear-gradient(to bottom, #070707 0%, transparent 100%)',
            zIndex: 12,
            pointerEvents: 'none',
          }}
        />

        {/* Bottom Fade Gradient for seamless handover into Section 03 Specifications */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: '24vh',
            background: 'linear-gradient(to top, #050505 0%, transparent 100%)',
            zIndex: 12,
            pointerEvents: 'none',
          }}
        />

        {/* ===================================================================
            HUD TELEMETRY (Clean Minimal Top-Right Telemetry)
            =================================================================== */}
        <div
          className="genesis-hud-top"
          style={{
            position: 'relative',
            zIndex: 15,
            padding: 'clamp(1.5rem, 3.5vw, 2.75rem) clamp(1.5rem, 5vw, 4.5rem)',
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'flex-start',
            pointerEvents: 'none',
          }}
        >
          {/* Top Right: Frame Stream Telemetry */}
          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.75rem',
                color: '#FFFFFF',
                letterSpacing: '0.18em',
              }}
            >
              8,200 RPM // VVA ACTIVE
            </span>
            <span
              ref={streamTextRef}
              className="micro-label"
              style={{ color: '#666666', letterSpacing: '0.2em' }}
            >
              STREAM 0% // 69 HIGH-OCTANE FRAMES
            </span>
          </div>
        </div>

        {/* Perimeter Vertical Labels (VANTA signature detail) */}
        <div
          className="vertical-label-left"
          style={{
            zIndex: 15,
            opacity: 0.45,
            pointerEvents: 'none',
          }}
        >
          YAMAHA TUNNEL RUN // EST. 1955 — DARK SIDE
        </div>
        <div
          className="vertical-label-right"
          style={{
            zIndex: 15,
            opacity: 0.45,
            pointerEvents: 'none',
          }}
        >
          SMOKE REVEAL // 6-SPEED SLIPPER CLUTCH
        </div>

        {/* ===================================================================
            PHASE 03 & 04: THREE DETAIL CARDS REVEAL & UPWARD TRANSITION
            =================================================================== */}
        <div
          ref={cardsGroupRef}
          className="genesis-cards-wrap"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate3d(-50%, -50%, 0)',
            width: '92%',
            maxWidth: '1360px',
            zIndex: 20,
            opacity: 0,
            pointerEvents: 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.75rem',
            willChange: 'transform, opacity',
          }}
        >
          {/* Subtitle Header above cards */}
          <div
            ref={cardsHeaderRef}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              paddingBottom: '1rem',
              opacity: 0,
            }}
          >
            <div>
              <span className="micro-label" style={{ color: '#FF5A1F', letterSpacing: '0.22em' }}>
                ANATOMY IN MOTION
              </span>
              <h3
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(1.8rem, 3.2vw, 2.75rem)',
                  color: '#FFFFFF',
                  margin: '0.25rem 0 0 0',
                  letterSpacing: '0.04em',
                }}
              >
                THE THREE CODES OF AGGRESSION
              </h3>
            </div>
            <span
              className="micro-label"
              style={{ color: '#666666', letterSpacing: '0.24em' }}
            >
              INSPECTION 01 — 03
            </span>
          </div>

          {/* Cards Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 'clamp(1rem, 2.2vw, 2rem)',
              alignItems: 'stretch',
            }}
            className="genesis-cards-grid"
          >
            {/* CARD 01: THE FACE */}
            <div
              ref={card1Ref}
              className="genesis-editorial-card"
              style={{
                transform: 'translate3d(0, 75px, 0) scale(0.94)',
                opacity: 0,
                willChange: 'transform, opacity',
                backgroundColor: '#0A0A0A',
                border: '1px solid rgba(255, 255, 255, 0.09)',
                borderRadius: '2px',
                padding: 'clamp(1rem, 1.6vw, 1.5rem)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1.25rem',
                boxShadow: '0 20px 45px rgba(0, 0, 0, 0.85)',
                transition: 'border-color 0.3s ease, box-shadow 0.3s ease',
              }}
            >
              {/* Image Container */}
              <div
                style={{
                  width: '100%',
                  height: '230px',
                  overflow: 'hidden',
                  position: 'relative',
                  backgroundColor: '#050505',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                }}
              >
                <img
                  src={DETAIL_CARDS[0].frameSrc}
                  alt={DETAIL_CARDS[0].title}
                  decoding="async"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: DETAIL_CARDS[0].objectPos,
                    filter: 'contrast(1.12) brightness(0.92)',
                    transition: 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  className="card-media-img"
                />
                <div
                  style={{
                    position: 'absolute',
                    top: '0.65rem',
                    left: '0.65rem',
                    padding: '0.2rem 0.5rem',
                    background: 'rgba(5, 5, 5, 0.85)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.62rem',
                      color: '#FF5A1F',
                      fontWeight: 700,
                      letterSpacing: '0.15em',
                    }}
                  >
                    FRONT COWL
                  </span>
                </div>
              </div>

              {/* Card Meta & Copy */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    color: '#FF5A1F',
                    letterSpacing: '0.24em',
                    fontWeight: 700,
                  }}
                >
                  {DETAIL_CARDS[0].tag}
                </span>
                <p
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 'clamp(0.95rem, 1.2vw, 1.15rem)',
                    color: '#FFFFFF',
                    lineHeight: 1.45,
                    margin: 0,
                    fontWeight: 500,
                  }}
                >
                  {DETAIL_CARDS[0].copy}
                </p>
                <span
                  className="micro-label"
                  style={{ color: '#777777', fontSize: '0.62rem', marginTop: '0.35rem', letterSpacing: '0.18em' }}
                >
                  {DETAIL_CARDS[0].techSpec}
                </span>
              </div>
            </div>

            {/* CARD 02: THE CORE */}
            <div
              ref={card2Ref}
              className="genesis-editorial-card"
              style={{
                transform: 'translate3d(0, 75px, 0) scale(0.94)',
                opacity: 0,
                willChange: 'transform, opacity',
                backgroundColor: '#0A0A0A',
                border: '1px solid rgba(255, 255, 255, 0.09)',
                borderRadius: '2px',
                padding: 'clamp(1rem, 1.6vw, 1.5rem)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1.25rem',
                boxShadow: '0 20px 45px rgba(0, 0, 0, 0.85)',
                transition: 'border-color 0.3s ease, box-shadow 0.3s ease',
              }}
            >
              {/* Image Container */}
              <div
                style={{
                  width: '100%',
                  height: '230px',
                  overflow: 'hidden',
                  position: 'relative',
                  backgroundColor: '#050505',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                }}
              >
                <img
                  src={DETAIL_CARDS[1].frameSrc}
                  alt={DETAIL_CARDS[1].title}
                  decoding="async"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: DETAIL_CARDS[1].objectPos,
                    filter: 'contrast(1.12) brightness(0.92)',
                    transition: 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  className="card-media-img"
                />
                <div
                  style={{
                    position: 'absolute',
                    top: '0.65rem',
                    left: '0.65rem',
                    padding: '0.2rem 0.5rem',
                    background: 'rgba(5, 5, 5, 0.85)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.62rem',
                      color: '#FF5A1F',
                      fontWeight: 700,
                      letterSpacing: '0.15em',
                    }}
                  >
                    POWERTRAIN
                  </span>
                </div>
              </div>

              {/* Card Meta & Copy */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    color: '#FF5A1F',
                    letterSpacing: '0.24em',
                    fontWeight: 700,
                  }}
                >
                  {DETAIL_CARDS[1].tag}
                </span>
                <p
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 'clamp(0.95rem, 1.2vw, 1.15rem)',
                    color: '#FFFFFF',
                    lineHeight: 1.45,
                    margin: 0,
                    fontWeight: 500,
                  }}
                >
                  {DETAIL_CARDS[1].copy}
                </p>
                <span
                  className="micro-label"
                  style={{ color: '#777777', fontSize: '0.62rem', marginTop: '0.35rem', letterSpacing: '0.18em' }}
                >
                  {DETAIL_CARDS[1].techSpec}
                </span>
              </div>
            </div>

            {/* CARD 03: THE EDGE */}
            <div
              ref={card3Ref}
              className="genesis-editorial-card"
              style={{
                transform: 'translate3d(0, 75px, 0) scale(0.94)',
                opacity: 0,
                willChange: 'transform, opacity',
                backgroundColor: '#0A0A0A',
                border: '1px solid rgba(255, 255, 255, 0.09)',
                borderRadius: '2px',
                padding: 'clamp(1rem, 1.6vw, 1.5rem)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1.25rem',
                boxShadow: '0 20px 45px rgba(0, 0, 0, 0.85)',
                transition: 'border-color 0.3s ease, box-shadow 0.3s ease',
              }}
            >
              {/* Image Container */}
              <div
                style={{
                  width: '100%',
                  height: '230px',
                  overflow: 'hidden',
                  position: 'relative',
                  backgroundColor: '#050505',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                }}
              >
                <img
                  src={DETAIL_CARDS[2].frameSrc}
                  alt={DETAIL_CARDS[2].title}
                  decoding="async"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: DETAIL_CARDS[2].objectPos,
                    filter: 'contrast(1.12) brightness(0.92)',
                    transition: 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  className="card-media-img"
                />
                <div
                  style={{
                    position: 'absolute',
                    top: '0.65rem',
                    left: '0.65rem',
                    padding: '0.2rem 0.5rem',
                    background: 'rgba(5, 5, 5, 0.85)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.62rem',
                      color: '#FF5A1F',
                      fontWeight: 700,
                      letterSpacing: '0.15em',
                    }}
                  >
                    TRACTION
                  </span>
                </div>
              </div>

              {/* Card Meta & Copy */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    color: '#FF5A1F',
                    letterSpacing: '0.24em',
                    fontWeight: 700,
                  }}
                >
                  {DETAIL_CARDS[2].tag}
                </span>
                <p
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 'clamp(0.95rem, 1.2vw, 1.15rem)',
                    color: '#FFFFFF',
                    lineHeight: 1.45,
                    margin: 0,
                    fontWeight: 500,
                  }}
                >
                  {DETAIL_CARDS[2].copy}
                </p>
                <span
                  className="micro-label"
                  style={{ color: '#777777', fontSize: '0.62rem', marginTop: '0.35rem', letterSpacing: '0.18em' }}
                >
                  {DETAIL_CARDS[2].techSpec}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ===================================================================
            BOTTOM FOOTER HUD BAR (Progress & Transition Status)
            =================================================================== */}
        <div
          className="genesis-footer-hud"
          style={{
            position: 'relative',
            zIndex: 15,
            padding: '1.5rem clamp(1.5rem, 5vw, 4.5rem)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div
              className="genesis-progress-track"
              style={{
                width: '120px',
                height: '2px',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div
                ref={progressBarRef}
                style={{
                  height: '100%',
                  width: '0%',
                  backgroundColor: '#FF5A1F',
                }}
              />
            </div>
            <span ref={progressLabelRef} className="micro-label" style={{ color: '#888888', letterSpacing: '0.22em' }}>
              SCROLL CINEMATIC // 0%
            </span>
          </div>

          <div ref={phaseLabelRef} className="micro-label genesis-phase-label" style={{ color: '#555555', letterSpacing: '0.25em' }}>
            PHASE 02 // TYPOGRAPHY
          </div>
        </div>
      </div>

      <style>{`
        .genesis-editorial-card:hover {
          border-color: rgba(255, 90, 31, 0.4) !important;
          box-shadow: 0 25px 60px rgba(0, 0, 0, 0.95), 0 0 25px rgba(255, 90, 31, 0.12) !important;
        }
        .genesis-editorial-card:hover .card-media-img {
          transform: scale(1.05) !important;
        }

        @media (max-width: 959px) {
          #genesis-race-section {
            height: 350vh !important;
          }
          .genesis-sticky-viewport {
            height: 100vh !important;
            height: 100dvh !important;
          }
          .genesis-hud-top {
            padding: calc(4.9rem + env(safe-area-inset-top, 0px)) 1.15rem 0 1.15rem !important;
          }
          .genesis-hero-typo {
            font-size: clamp(4.8rem, 23vw, 9rem) !important;
          }
          .genesis-cards-wrap {
            width: 94% !important;
            gap: 0.75rem !important;
          }
          .genesis-cards-wrap h3 {
            font-size: clamp(1.35rem, 6vw, 1.85rem) !important;
          }
          .genesis-cards-grid {
            grid-template-columns: 1fr !important;
            gap: 0.6rem !important;
            max-height: none !important;
            overflow: visible !important;
            padding-right: 0 !important;
          }
          .genesis-editorial-card {
            display: grid !important;
            grid-template-columns: 96px 1fr !important;
            gap: 0.75rem !important;
            align-items: center !important;
            padding: 0.6rem 0.75rem !important;
          }
          .genesis-editorial-card > div:first-child {
            width: 96px !important;
            height: 74px !important;
            flex-shrink: 0;
          }
          .genesis-editorial-card > div:first-child > div {
            top: 0.3rem !important;
            left: 0.3rem !important;
            padding: 0.1rem 0.35rem !important;
          }
          .genesis-editorial-card > div:first-child > div span {
            font-size: 0.45rem !important;
            letter-spacing: 0.08em !important;
          }
          .genesis-editorial-card img {
            height: 100% !important;
          }
          .genesis-editorial-card p {
            font-size: 0.84rem !important;
            line-height: 1.3 !important;
          }
          .genesis-footer-hud {
            padding: 0.75rem 1.15rem calc(0.9rem + env(safe-area-inset-bottom, 0px)) 1.15rem !important;
            gap: 0.5rem;
          }
          .genesis-progress-track {
            width: 68px !important;
          }
          .genesis-phase-label {
            display: none;
          }
        }

        @media (max-width: 959px) and (orientation: portrait) {
          .genesis-canvas-media {
            object-fit: contain !important;
            object-position: center 46% !important;
            -webkit-mask-image: linear-gradient(to bottom, transparent 8%, black 24%, black 78%, transparent 94%);
            mask-image: linear-gradient(to bottom, transparent 8%, black 24%, black 78%, transparent 94%);
          }
        }
      `}</style>
    </section>
  );
};
