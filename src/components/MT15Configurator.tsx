import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import {
  MT15_COLORS,
  SPIN_ANGLES,
  getClosestSpinAngle,
  getSpinFrameUrl,
  wrap360,
  type MT15ColorVariant,
} from './mt15ColorsData';

const ThreeShowroomStage = lazy(() =>
  import('./ThreeShowroomStage').then((m) => ({ default: m.ThreeShowroomStage }))
);

const FACTORY_COLORS = MT15_COLORS.filter((c) => c.category === 'factory');
const CUSTOM_COLORS = MT15_COLORS.filter((c) => c.category === 'custom');

export const MT15Configurator: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const bikeParallaxRef = useRef<HTMLDivElement>(null);
  const floorGlowRef = useRef<HTMLDivElement>(null);

  const [selectedColor, setSelectedColor] = useState<MT15ColorVariant>(MT15_COLORS[0]);
  const [previousColor, setPreviousColor] = useState<MT15ColorVariant | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const [shouldLoad3D, setShouldLoad3D] = useState(false);
  const [isSectionVisible, setIsSectionVisible] = useState(false);
  const [stageMode, setStageMode] = useState<'3d-glb' | 'studio-stage' | 'static-fallback'>('studio-stage');
  const [viewFinishMode, setViewFinishMode] = useState<'transparent' | 'studio'>('transparent');
  const [isMobile, setIsMobile] = useState(false);

  // Interactive 360° Turntable state (defaults to iconic 045° 3/4 front-left angle)
  const [spinDeg, setSpinDeg] = useState<number>(45);
  const [isDraggingStage, setIsDraggingStage] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);

  const spinDegRef = useRef<number>(45);
  const dragRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startDeg: 45,
    lastX: 0,
    lastTime: 0,
    velocityDegPerFrame: 0,
  });
  const inertiaRafRef = useRef<number>(0);

  useEffect(() => {
    spinDegRef.current = spinDeg;
  }, [spinDeg]);

  // Track responsive breakpoint cleanly
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 960);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Pre-warm Three.js showroom chunk during browser idle time before user reaches Section 05
  useEffect(() => {
    let idleId: number | null = null;
    let timerId: number | null = null;
    const warmChunk = () => {
      import('./ThreeShowroomStage').catch(() => {});
    };
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      idleId = w.requestIdleCallback(warmChunk, { timeout: 2800 });
    } else {
      timerId = window.setTimeout(warmChunk, 2200);
    }
    return () => {
      if (idleId !== null && typeof w.cancelIdleCallback === 'function') {
        w.cancelIdleCallback(idleId);
      }
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  // Lazy-mount Three.js stage only when Section 05 approaches viewport; pause RAF offscreen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const preloadObs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad3D(true);
          preloadObs.disconnect();
        }
      },
      { rootMargin: '900px 0px' }
    );
    preloadObs.observe(el);

    const activeObs = new IntersectionObserver(
      ([entry]) => {
        setIsSectionVisible(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    activeObs.observe(el);

    return () => {
      preloadObs.disconnect();
      activeObs.disconnect();
    };
  }, []);

  // Progressively preload active colorway's 8 turntable angles asynchronously near viewport
  useEffect(() => {
    if (!shouldLoad3D) return;
    let cancelled = false;
    const preloaded: HTMLImageElement[] = [];

    SPIN_ANGLES.forEach((ang) => {
      if (cancelled) return;
      const im = new Image();
      im.decoding = 'async';
      im.src = getSpinFrameUrl(selectedColor.id, ang.code);
      preloaded.push(im);
    });

    const preloadTimer = window.setTimeout(() => {
      MT15_COLORS.forEach((c) => {
        if (cancelled) return;
        const im045 = new Image();
        im045.decoding = 'async';
        im045.src = getSpinFrameUrl(c.id, '045');
        preloaded.push(im045);
      });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(preloadTimer);
    };
  }, [shouldLoad3D, selectedColor.id]);

  // Smooth optional 360° turntable showcase auto-rotation when toggled
  useEffect(() => {
    if (!autoSpin || !isSectionVisible || isDraggingStage || stageMode === '3d-glb') return;
    let raf = 0;
    const tick = () => {
      setSpinDeg((prev) => wrap360(prev + 0.42));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoSpin, isSectionVisible, isDraggingStage, stageMode]);

  useEffect(() => {
    return () => cancelAnimationFrame(inertiaRafRef.current);
  }, []);

  const handleStagePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (stageMode === '3d-glb') return;
      if ((e.target as HTMLElement).closest('button')) return;
      cancelAnimationFrame(inertiaRafRef.current);
      setAutoSpin(false);
      setIsDraggingStage(true);
      dragRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startDeg: spinDegRef.current,
        lastX: e.clientX,
        lastTime: performance.now(),
        velocityDegPerFrame: 0,
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture issues on synthetic pointers
      }
    },
    [stageMode]
  );

  const handleStagePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const d = dragRef.current;
      if (!d.active || d.pointerId !== e.pointerId || stageMode === '3d-glb') return;
      const now = performance.now();
      const dt = Math.max(8, now - d.lastTime);
      const stepDx = e.clientX - d.lastX;
      // Moving mouse right turns bike's nose right -> spins clockwise smoothly across 0..360°
      d.velocityDegPerFrame = ((-stepDx * 0.78) / dt) * 16.67;
      d.lastX = e.clientX;
      d.lastTime = now;

      const totalDx = e.clientX - d.startX;
      setSpinDeg(wrap360(d.startDeg - totalDx * 0.78));
    },
    [stageMode]
  );

  const endStageDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    d.active = false;
    setIsDraggingStage(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Safe fallback
    }

    let v = Math.max(-10, Math.min(10, d.velocityDegPerFrame));
    if (Math.abs(v) > 0.25) {
      const glide = () => {
        v *= 0.91;
        setSpinDeg((prev) => wrap360(prev + v));
        if (Math.abs(v) > 0.14) {
          inertiaRafRef.current = requestAnimationFrame(glide);
        }
      };
      inertiaRafRef.current = requestAnimationFrame(glide);
    }
  }, []);

  const handleStageKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (stageMode === '3d-glb') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setAutoSpin(false);
        setSpinDeg((prev) => wrap360(prev + 45));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setAutoSpin(false);
        setSpinDeg((prev) => wrap360(prev - 45));
      }
    },
    [stageMode]
  );

  const handleJumpAngle = useCallback((deg: number) => {
    cancelAnimationFrame(inertiaRafRef.current);
    setAutoSpin(false);
    setSpinDeg(wrap360(deg));
  }, []);

  const handleSelectColor = useCallback(
    (variant: MT15ColorVariant) => {
      if (variant.id === selectedColor.id) return;
      setPreviousColor(selectedColor);
      setSelectedColor(variant);
      setIsTransitioning(true);
    },
    [selectedColor]
  );

  // Clear crossfade layer gently
  useEffect(() => {
    if (!isTransitioning) return;
    const t = window.setTimeout(() => {
      setPreviousColor(null);
      setIsTransitioning(false);
    }, 380);
    return () => window.clearTimeout(t);
  }, [isTransitioning]);

  const handleModeDetected = useCallback((mode: '3d-glb' | 'studio-stage' | 'static-fallback') => {
    setStageMode(mode);
  }, []);

  const activeAngle = getClosestSpinAngle(spinDeg);

  const resolveColorAngleUrl = useCallback(
    (variant: MT15ColorVariant) => {
      if (viewFinishMode === 'studio' && activeAngle.code === '045') {
        return variant.studioWebp;
      }
      return getSpinFrameUrl(variant.id, activeAngle.code);
    },
    [viewFinishMode, activeAngle.code]
  );

  const currentAssetSrc = resolveColorAngleUrl(selectedColor);
  const previousAssetSrc = previousColor ? resolveColorAngleUrl(previousColor) : null;

  return (
    <section
      id="configurator-section"
      ref={sectionRef}
      style={{
        position: 'relative',
        backgroundColor: '#050505',
        color: '#F2F2F2',
        borderTop: '1px solid rgba(255, 255, 255, 0.12)',
        overflowX: 'clip',
        padding: 'clamp(4rem, 7vw, 6.5rem) clamp(1.25rem, 5vw, 5rem)',
      }}
    >
      {/* Subtle Top Lighting Backdrop Glow */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'min(90vw, 1100px)',
          height: '380px',
          background: 'radial-gradient(ellipse at top, rgba(255, 255, 255, 0.035) 0%, transparent 70%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      <div style={{ maxWidth: '1500px', margin: '0 auto', position: 'relative', zIndex: 2 }}>
        {/* =================================================================
            PART 02 — EDITORIAL SECTION HEADING
            ================================================================= */}
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '1.5rem',
            marginBottom: 'clamp(2rem, 4vw, 3.25rem)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <span
                style={{
                  display: 'inline-block',
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: '#FF5A1F',
                  boxShadow: '0 0 10px rgba(255, 90, 31, 0.7)',
                }}
              />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: '#FF5A1F', fontWeight: 700 }}>
                05
              </span>
              <span className="micro-label" style={{ color: '#898989', letterSpacing: '0.2em' }}>
                — MAKE IT YOURS
              </span>
            </div>

            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(3.2rem, 7vw, 6.8rem)',
                lineHeight: 0.88,
                letterSpacing: '0.01em',
                color: '#F2F2F2',
                margin: 0,
                textTransform: 'uppercase',
              }}
            >
              ONE MACHINE.
              <br />
              <span style={{ color: '#F2F2F2' }}>
                YOUR IDENTITY<span style={{ color: '#FF5A1F' }}>.</span>
              </span>
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: isMobile ? 'flex-start' : 'flex-end', gap: '0.45rem' }}>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.72rem',
                letterSpacing: '0.22em',
                color: '#898989',
                textTransform: 'uppercase',
              }}
            >
              EXPLORE THE MT-15 COLOUR COLLECTION
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.62rem',
                letterSpacing: '0.16em',
                color: '#5A5A5A',
                textTransform: 'uppercase',
              }}
            >
              07 FACTORY EDITIONS // 01 CUSTOM CONCEPT
            </span>
          </div>
        </motion.div>

        {/* =================================================================
            PART 03 / 09 / 10 — DARK SHOWROOM STAGE ARENA
            ================================================================= */}
        <motion.div
          initial={{ opacity: 0, scale: 0.985 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          style={{
            position: 'relative',
            backgroundColor: '#0B0B0B',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: '4px',
            overflow: 'hidden',
            minHeight: isMobile ? 'auto' : 'clamp(560px, 74vh, 800px)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          {/* Three.js WebGL Showroom Lighting, Reflective Obsidian Floor & 360° Turntable */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Interactive 360 degree Yamaha MT-15 turntable. Drag left or right to inspect all sides."
            aria-valuemin={0}
            aria-valuemax={360}
            aria-valuenow={Math.round(spinDeg)}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={endStageDrag}
            onPointerCancel={endStageDrag}
            onKeyDown={handleStageKeyDown}
            style={{
              position: 'relative',
              flex: 1,
              minHeight: isMobile ? '360px' : 'clamp(470px, 64vh, 690px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: stageMode === '3d-glb' ? 'grab' : isDraggingStage ? 'grabbing' : 'grab',
              touchAction: 'pan-y',
              outline: 'none',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              background:
                viewFinishMode === 'studio'
                  ? 'radial-gradient(ellipse at 50% 45%, rgba(30, 32, 38, 0.36) 0%, #050505 72%)'
                  : 'radial-gradient(ellipse at 50% 42%, rgba(28, 30, 36, 0.45) 0%, #060607 68%, #050505 100%)',
            }}
          >
            {shouldLoad3D && viewFinishMode === 'transparent' && (
              <Suspense fallback={null}>
                <ThreeShowroomStage
                  activeColor={selectedColor}
                  isActiveSection={isSectionVisible}
                  spinDeg={spinDeg}
                  onModeDetected={handleModeDetected}
                />
              </Suspense>
            )}

            {/* Dynamic Floor Color Reflection Pool Under Tires */}
            {stageMode !== '3d-glb' && (
              <div
                ref={floorGlowRef}
                style={{
                  position: 'absolute',
                  bottom: isMobile ? '12%' : '14%',
                  left: '50%',
                  transform: 'translate3d(-50%, 0, 0)',
                  width: isMobile ? '78%' : '54%',
                  height: '95px',
                  background: `radial-gradient(ellipse at center, ${selectedColor.ambientHex}28 0%, rgba(0, 0, 0, 0.72) 55%, transparent 78%)`,
                  filter: 'blur(18px)',
                  pointerEvents: 'none',
                  zIndex: 2,
                  transition: 'background 0.45s ease',
                }}
              />
            )}

            {/* Centered Genuine Yamaha MT-15 Motorcycle (Hidden automatically if real GLB renders) */}
            {stageMode !== '3d-glb' && (
              <div
                ref={bikeParallaxRef}
                style={{
                  position: 'relative',
                  zIndex: 3,
                  width: isMobile ? '100%' : 'min(74vw, 940px)',
                  maxWidth: '100%',
                  aspectRatio: '16 / 9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                  transition: 'transform 0.1s linear',
                  padding: isMobile ? '0.5rem 0' : '0',
                }}
              >
                {/* Ground Contact Tire Shadow */}
                <div
                  style={{
                    position: 'absolute',
                    bottom: '7%',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '62%',
                    height: '28px',
                    background: 'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.92) 0%, rgba(0,0,0,0) 75%)',
                    filter: 'blur(6px)',
                    pointerEvents: 'none',
                  }}
                />

                {/* Previous variant fading smoothly out to prevent blink */}
                {previousAssetSrc && (
                  <img
                    src={previousAssetSrc}
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      filter:
                        viewFinishMode === 'transparent'
                          ? 'drop-shadow(0 24px 36px rgba(0, 0, 0, 0.85))'
                          : 'none',
                      pointerEvents: 'none',
                      opacity: 0.45,
                      transition: 'opacity 0.35s ease',
                    }}
                  />
                )}

                {/* Active variant crisp layer — keyed only by color ID so 360° angle scrubs smoothly with zero blink */}
                <img
                  key={selectedColor.id}
                  src={currentAssetSrc}
                  alt={`Yamaha MT-15 V2 in ${selectedColor.name} (${activeAngle.label} view)`}
                  draggable={false}
                  decoding="async"
                  width={1280}
                  height={720}
                  onError={(e) => {
                    const imgEl = e.currentTarget;
                    if (!imgEl.src.endsWith(selectedColor.transparentPng)) {
                      imgEl.src = selectedColor.transparentPng;
                    }
                  }}
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    filter:
                      viewFinishMode === 'transparent'
                        ? 'drop-shadow(0 26px 40px rgba(0, 0, 0, 0.88))'
                        : 'none',
                    opacity: 1,
                    animation: 'mt15FadeIn 0.38s cubic-bezier(0.16, 1, 0.3, 1)',
                    userSelect: 'none',
                    WebkitUserSelect: 'none',
                  }}
                />
              </div>
            )}

            {/* -------------------------------------------------------------
                LEFT OVERLAY: Product ID & Live Material Readout (Desktop)
                ------------------------------------------------------------- */}
            {!isMobile && (
              <div
                style={{
                  position: 'absolute',
                  top: 'clamp(1.5rem, 3vh, 2.5rem)',
                  left: 'clamp(1.5rem, 3vw, 2.75rem)',
                  zIndex: 6,
                  maxWidth: '295px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                  pointerEvents: 'none',
                }}
              >
                <div>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.66rem',
                      letterSpacing: '0.2em',
                      color: '#898989',
                      display: 'block',
                      marginBottom: '0.3rem',
                    }}
                  >
                    YAMAHA / MT-15 V2
                  </span>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      padding: '0.28rem 0.65rem',
                      backgroundColor: '#151515',
                      border: `1px solid ${selectedColor.isOfficial ? 'rgba(255,255,255,0.12)' : 'rgba(255,90,31,0.4)'}`,
                      borderRadius: '2px',
                    }}
                  >
                    <span
                      style={{
                        width: '5px',
                        height: '5px',
                        borderRadius: '50%',
                        backgroundColor: selectedColor.isOfficial ? '#F2F2F2' : '#FF5A1F',
                      }}
                    />
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.58rem',
                        letterSpacing: '0.14em',
                        color: selectedColor.isOfficial ? '#F2F2F2' : '#FF5A1F',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {selectedColor.editionLabel}
                    </span>
                  </div>
                </div>

                {/* Panel Finish Spec Readout */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                    borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                    paddingTop: '0.85rem',
                  }}
                >
                  {[
                    { k: 'FUEL TANK', v: selectedColor.tankFinish },
                    { k: 'FRONT MASK', v: selectedColor.maskFinish },
                    { k: 'WHEELS', v: selectedColor.wheelFinish },
                    { k: 'FORKS', v: selectedColor.forkFinish },
                  ].map((spec) => (
                    <div key={spec.k} style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.55rem',
                          letterSpacing: '0.16em',
                          color: '#666666',
                        }}
                      >
                        {spec.k}
                      </span>
                      <span
                        style={{
                          fontFamily: 'var(--font-body)',
                          fontSize: '0.76rem',
                          color: '#D8D8D8',
                          lineHeight: 1.25,
                        }}
                      >
                        {spec.v}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* -------------------------------------------------------------
                RIGHT OVERLAY: Circular Colour Swatch Selector (Desktop)
                ------------------------------------------------------------- */}
            {!isMobile && (
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  right: 'clamp(1.25rem, 2.8vw, 2.5rem)',
                  transform: 'translateY(-50%)',
                  zIndex: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  gap: '0.9rem',
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.58rem',
                    letterSpacing: '0.18em',
                    color: '#898989',
                    textTransform: 'uppercase',
                  }}
                >
                  FACTORY PALETTE
                </span>

                <motion.div
                  role="radiogroup"
                  aria-label="Official Factory MT-15 Colours"
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.25 }}
                  variants={{
                    hidden: { opacity: 0 },
                    visible: {
                      opacity: 1,
                      transition: { staggerChildren: 0.055, delayChildren: 0.1 },
                    },
                  }}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.62rem',
                  }}
                >
                  {FACTORY_COLORS.map((color) => {
                    const isActive = selectedColor.id === color.id;
                    return (
                      <motion.div
                        key={color.id}
                        variants={{
                          hidden: { opacity: 0, x: 14 },
                          visible: { opacity: 1, x: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
                        }}
                      >
                        <SwatchButton
                          color={color}
                          isActive={isActive}
                          onSelect={handleSelectColor}
                        />
                      </motion.div>
                    );
                  })}
                </motion.div>

                {/* Hairline Divider between Official and Custom Editions */}
                <div
                  style={{
                    width: '32px',
                    height: '1px',
                    backgroundColor: 'rgba(255, 255, 255, 0.14)',
                    margin: '0.15rem 0',
                  }}
                />

                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.56rem',
                    letterSpacing: '0.16em',
                    color: '#666666',
                    textTransform: 'uppercase',
                  }}
                >
                  CUSTOM CONCEPT
                </span>

                <motion.div
                  role="radiogroup"
                  aria-label="Custom MT-15 Concept Editions"
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.25 }}
                  variants={{
                    hidden: { opacity: 0 },
                    visible: {
                      opacity: 1,
                      transition: { staggerChildren: 0.055, delayChildren: 0.45 },
                    },
                  }}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.62rem',
                  }}
                >
                  {CUSTOM_COLORS.map((color) => {
                    const isActive = selectedColor.id === color.id;
                    return (
                      <motion.div
                        key={color.id}
                        variants={{
                          hidden: { opacity: 0, x: 14 },
                          visible: { opacity: 1, x: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
                        }}
                      >
                        <SwatchButton
                          color={color}
                          isActive={isActive}
                          onSelect={handleSelectColor}
                        />
                      </motion.div>
                    );
                  })}
                </motion.div>
              </div>
            )}

            {/* Top-Right View Layer Switch (Transparent Stage vs Dark Studio) */}
            <div
              style={{
                position: 'absolute',
                top: 'clamp(1rem, 2.2vh, 1.5rem)',
                right: isMobile ? '1rem' : 'clamp(1.25rem, 2.8vw, 2.5rem)',
                zIndex: 8,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              {stageMode !== '3d-glb' && (
                <button
                  type="button"
                  onClick={() =>
                    setViewFinishMode((m) => (m === 'transparent' ? 'studio' : 'transparent'))
                  }
                  style={{
                    backgroundColor: '#151515',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    color: '#898989',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.58rem',
                    letterSpacing: '0.14em',
                    padding: '0.32rem 0.7rem',
                    borderRadius: '9999px',
                    cursor: 'pointer',
                    textTransform: 'uppercase',
                    transition: 'border-color 0.25s ease, color 0.25s ease',
                  }}
                >
                  {viewFinishMode === 'transparent' ? 'STAGE // TRANSPARENT' : 'STUDIO // RAW WEBP'}
                </button>
              )}
            </div>

            {/* Center 360° Turntable View Controls & Drag Prompt */}
            <div
              style={{
                position: 'absolute',
                bottom: '0.85rem',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexWrap: 'wrap',
                gap: isMobile ? '0.32rem' : '0.45rem',
                maxWidth: '94%',
                padding: isMobile ? '0.28rem 0.55rem' : '0.32rem 0.78rem',
                backgroundColor: 'rgba(11, 11, 11, 0.85)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '9999px',
                backdropFilter: 'blur(8px)',
              }}
            >
              <span
                style={{
                  width: '5px',
                  height: '5px',
                  borderRadius: '50%',
                  backgroundColor: '#FF5A1F',
                }}
              />
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.56rem',
                  letterSpacing: '0.16em',
                  color: '#F2F2F2',
                  whiteSpace: 'nowrap',
                }}
              >
                {stageMode === '3d-glb'
                  ? 'DRAG TO EXPLORE 360°'
                  : `DRAG 360° · ${activeAngle.code}° ${activeAngle.label}`}
              </span>

              {stageMode !== '3d-glb' && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    marginLeft: isMobile ? '0' : '0.35rem',
                    paddingLeft: isMobile ? '0' : '0.45rem',
                    borderLeft: isMobile ? 'none' : '1px solid rgba(255, 255, 255, 0.12)',
                  }}
                >
                  {[
                    { deg: 0, text: 'FRONT' },
                    { deg: 90, text: 'LEFT' },
                    { deg: 180, text: 'REAR' },
                    { deg: 270, text: 'RIGHT' },
                  ].map((q) => {
                    const isCurrent = activeAngle.deg === q.deg;
                    return (
                      <button
                        key={q.text}
                        type="button"
                        onClick={() => handleJumpAngle(q.deg)}
                        style={{
                          background: isCurrent ? 'rgba(255, 90, 31, 0.18)' : 'transparent',
                          border: isCurrent
                            ? '1px solid rgba(255, 90, 31, 0.65)'
                            : '1px solid rgba(255, 255, 255, 0.1)',
                          color: isCurrent ? '#FF5A1F' : '#898989',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.52rem',
                          letterSpacing: '0.12em',
                          padding: '0.16rem 0.44rem',
                          borderRadius: '9999px',
                          cursor: 'pointer',
                        }}
                      >
                        {q.text}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-pressed={autoSpin}
                    onClick={() => setAutoSpin((v) => !v)}
                    style={{
                      background: autoSpin ? '#FF5A1F' : '#151515',
                      border: autoSpin
                        ? '1px solid #FF5A1F'
                        : '1px solid rgba(255, 255, 255, 0.14)',
                      color: autoSpin ? '#050505' : '#F2F2F2',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.52rem',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      padding: '0.16rem 0.48rem',
                      borderRadius: '9999px',
                      cursor: 'pointer',
                    }}
                  >
                    {autoSpin ? 'PAUSE' : '360°'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ---------------------------------------------------------------
              MOBILE SWATCH ROW (Centered compact grid directly below bike)
              --------------------------------------------------------------- */}
          {isMobile && (
            <div
              style={{
                padding: '1.1rem 1rem 0.75rem',
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                backgroundColor: '#0B0B0B',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  gap: '0.7rem',
                }}
              >
                {MT15_COLORS.map((color) => (
                  <SwatchButton
                    key={color.id}
                    color={color}
                    isActive={selectedColor.id === color.id}
                    onSelect={handleSelectColor}
                    compact
                  />
                ))}
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.65rem',
                  paddingTop: '0.5rem',
                  borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                }}
              >
                <div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.55rem', color: '#666666', display: 'block' }}>
                    TANK FINISH
                  </span>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: '0.75rem', color: '#D8D8D8' }}>
                    {selectedColor.tankFinish}
                  </span>
                </div>
                <div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.55rem', color: '#666666', display: 'block' }}>
                    WHEEL ALLOY
                  </span>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: '0.75rem', color: '#D8D8D8' }}>
                    {selectedColor.wheelFinish}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              PART 10 — BOTTOM IDENTIFICATION & SELECTED COLOUR BAR
              --------------------------------------------------------------- */}
          <div
            style={{
              borderTop: '1px solid rgba(255, 255, 255, 0.12)',
              backgroundColor: '#0A0A0A',
              padding: 'clamp(1rem, 2.2vh, 1.45rem) clamp(1.25rem, 3vw, 2.75rem)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              zIndex: 6,
            }}
          >
            {/* Bottom-Left */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.72rem',
                  letterSpacing: '0.18em',
                  color: '#F2F2F2',
                  fontWeight: 600,
                }}
              >
                YAMAHA / MT-15 V2
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.56rem',
                  letterSpacing: '0.15em',
                  color: '#5A5A5A',
                }}
              >
                {stageMode === '3d-glb'
                  ? '3D PBR MESH ACTIVE'
                  : 'INTERACTIVE 360° TURNTABLE // GLB SLOT (/models/mt15/mt15.glb)'}
              </span>
            </div>

            {/* Bottom-Center: Selected Colour Headline */}
            <div style={{ textAlign: isMobile ? 'left' : 'center' }}>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(1.6rem, 3vw, 2.4rem)',
                  lineHeight: 0.95,
                  letterSpacing: '0.04em',
                  color: '#F2F2F2',
                }}
              >
                {selectedColor.name}
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.56rem',
                  letterSpacing: '0.12em',
                  color: selectedColor.disclaimer ? '#FF5A1F' : '#6A6A6A',
                  marginTop: '0.2rem',
                  minHeight: '0.8rem',
                }}
              >
                {selectedColor.disclaimer
                  ? selectedColor.disclaimer.toUpperCase()
                  : 'OFFICIAL YAMAHA FACTORY COLOURWAY'}
              </div>
            </div>

            {/* Bottom-Right */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem' }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.64rem',
                  letterSpacing: '0.18em',
                  color: '#898989',
                }}
              >
                EXPLORE THE COLOUR COLLECTION
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.75rem',
                  color: '#FF5A1F',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  whiteSpace: 'nowrap',
                }}
              >
                {selectedColor.code} / 08
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      <style>{`
        @keyframes mt15FadeIn {
          from { opacity: 0.35; }
          to { opacity: 1; }
        }
      `}</style>
    </section>
  );
};

interface SwatchButtonProps {
  color: MT15ColorVariant;
  isActive: boolean;
  onSelect: (c: MT15ColorVariant) => void;
  compact?: boolean;
}

const SwatchButton: React.FC<SwatchButtonProps> = ({ color, isActive, onSelect, compact = false }) => {
  const size = compact ? 36 : 34;

  return (
    <button
      type="button"
      role="radio"
      aria-checked={isActive}
      aria-label={`Select ${color.name}${color.isOfficial ? '' : ' (Custom Concept)'}`}
      title={`${color.code}. ${color.name}`}
      onClick={() => onSelect(color)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.65rem',
        background: 'transparent',
        border: 'none',
        padding: 0,
        cursor: 'pointer',
      }}
    >
      {/* Colour Name Label on Desktop Active */}
      {!compact && isActive && (
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.6rem',
            letterSpacing: '0.14em',
            color: '#F2F2F2',
            backgroundColor: '#151515',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            padding: '0.22rem 0.55rem',
            borderRadius: '2px',
            whiteSpace: 'nowrap',
          }}
        >
          {color.shortName}
        </span>
      )}

      {/* Dual-tone circular motorcycle paint swatch */}
      <span
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          padding: '3px',
          border: isActive ? '2px solid #FF5A1F' : '1px solid rgba(255, 255, 255, 0.2)',
          boxShadow: isActive ? '0 0 14px rgba(255, 90, 31, 0.45)' : 'none',
          backgroundColor: '#111111',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.25s ease, box-shadow 0.25s ease',
          transform: isActive ? 'scale(1.12)' : 'scale(1)',
        }}
      >
        <span
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            background: `linear-gradient(135deg, ${color.primaryHex} 52%, ${color.secondaryHex} 53%)`,
            border: '1px solid rgba(255, 255, 255, 0.15)',
            display: 'block',
          }}
        />
      </span>
    </button>
  );
};
