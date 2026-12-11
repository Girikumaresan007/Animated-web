import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getLenis } from '../utils/lenis';

interface DetailFocus {
  id: string;
  category: string;
  title: string;
  tagline: string;
  description: string;
  engineeringPoint: string;
  coordinates: { x: string; y: string }; // for interactive focus reticle
}

const DETAILS_LIST: DetailFocus[] = [
  {
    id: 'headlight',
    category: 'OPTICAL IDENTITY',
    title: 'THE ALIEN PREDATOR',
    tagline: 'TWIN LED POSITION LAMPS & BI-FUNCTIONAL PROJECTOR',
    description: 'A terrifying nocturnal visage. The twin slanted LED position lights resemble cold predatory eyes, while a central bi-functional LED projector punches a piercing beam through the pitch-black night with razor-sharp light cutoffs.',
    engineeringPoint: 'Single LED unit handles both high and low beam duties, reducing front-cowl weight by 22%.',
    coordinates: { x: '35%', y: '42%' },
  },
  {
    id: 'tank',
    category: 'ERGONOMIC SCULPTURE',
    title: 'THE MONOLITH TANK',
    tagline: 'SCULPTED SHOULDERS & AIR SCOOP ARCHITECTURE',
    description: 'Chiseled like a stealth fighter. Broad aerodynamic shoulder intakes channel cool airflow past the cylinder head while giving the rider deep knee recesses for locked-in stability during high-G threshold braking.',
    engineeringPoint: '10-litre capacity sculpted with ultra-rigid thermoplastic resin over a high-tensile steel core.',
    coordinates: { x: '46%', y: '36%' },
  },
  {
    id: 'stance',
    category: 'STREET ATTACK GEOMETRY',
    title: 'HYPER-NAKED STANCE',
    tagline: 'MASS-FORWARD AGGRESSIVE STREETFIGHTER ERGONOMICS',
    description: 'Upright yet predatory. The wide tapered aluminium handlebars and slightly rear-set footpegs place the rider in commanding total authority over urban asphalt, ready to dive into the apex at the slightest counter-steer impulse.',
    engineeringPoint: 'Front-biased center of gravity ensures instant steering tip-in with zero chassis flex.',
    coordinates: { x: '52%', y: '48%' },
  },
  {
    id: 'finish',
    category: 'SURFACE FINISH',
    title: 'BLACK METALLIC OBSESSION',
    tagline: 'MATTE CHARCOAL & METALLIC SHADOW PIGMENTS',
    description: 'Subtle light absorption. The bodywork is coated in multi-stage matte black with micro-metallic flecks that only catch the illumination under street lamps, contrasted against industrial dark grey mechanical castings.',
    engineeringPoint: 'Triple-coat anti-scratch powder coating on frame and sub-assemblies resists stone-chip abrasion.',
    coordinates: { x: '58%', y: '56%' },
  },
  {
    id: 'exhaust',
    category: 'ACOUSTIC REFINEMENT',
    title: 'UNDERBELLY RESONATOR',
    tagline: 'SHORT-STUB EXHAUST CHAMBER & REAR SWINGARM',
    description: 'Tucked compactly underneath the crankcase for ultra-low rotational inertia. Emits a throaty, rhythmic single-cylinder pulse that turns into an aggressive mechanical howl as the VVA cam switches at 7,400 RPM.',
    engineeringPoint: '3-stage expansion chamber tuned for mid-range backpressure and visceral exhaust note.',
    coordinates: { x: '65%', y: '68%' },
  },
];

export const MachineDetails: React.FC = () => {
  const trackRef = useRef<HTMLDivElement>(null);
  const pillBarRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<number>(0);
  const activeTabRef = useRef<number>(0);
  const [isMobile, setIsMobile] = useState<boolean>(false);

  // Smooth lerp tracking for scroll-driven progression
  const targetProgressRef = useRef<number>(0);
  const lerpedProgressRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);

  // Check mobile viewport
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 960);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Compute scroll progress through the pinned sticky track (visibility-gated + on-demand RAF)
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let isNearViewport = true;
    const total = DETAILS_LIST.length;

    const updateLoop = () => {
      const prev = lerpedProgressRef.current;
      const target = targetProgressRef.current;
      const diff = target - prev;

      let next = target;
      if (Math.abs(diff) > 0.0005) {
        next = prev + diff * 0.28;
        lerpedProgressRef.current = next;
        rafIdRef.current = requestAnimationFrame(updateLoop);
      } else {
        lerpedProgressRef.current = target;
        rafIdRef.current = null;
      }

      const pStart = 0.06;
      const pEnd = 0.94;
      const clampedT = Math.max(0, Math.min(1, (next - pStart) / (pEnd - pStart)));
      const mappedIndex = Math.min(
        total - 1,
        Math.max(0, Math.round(clampedT * (total - 1)))
      );
      if (mappedIndex !== activeTabRef.current) {
        activeTabRef.current = mappedIndex;
        setActiveTab(mappedIndex);
      }
    };

    const scheduleLoop = () => {
      if (rafIdRef.current === null) {
        rafIdRef.current = requestAnimationFrame(updateLoop);
      }
    };

    const handleScroll = () => {
      const rect = track.getBoundingClientRect();
      if (!isNearViewport && (rect.bottom < -600 || rect.top > window.innerHeight + 600)) {
        return;
      }
      const scrollableDist = rect.height - window.innerHeight;
      if (scrollableDist <= 0) return;

      const progress = Math.max(0, Math.min(1, -rect.top / scrollableDist));
      if (Math.abs(progress - targetProgressRef.current) > 0.0002) {
        targetProgressRef.current = progress;
        scheduleLoop();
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
    obs.observe(track);

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => {
      obs.disconnect();
      window.removeEventListener('scroll', handleScroll);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  // Keep active tab pill visible horizontally on mobile without hijacking page scroll
  useEffect(() => {
    if (!isMobile || !pillBarRef.current) return;
    const bar = pillBarRef.current;
    const activeBtn = bar.children[activeTab] as HTMLElement | undefined;
    if (!activeBtn) return;
    const targetLeft = activeBtn.offsetLeft - bar.clientWidth / 2 + activeBtn.clientWidth / 2;
    bar.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
  }, [activeTab, isMobile]);

  // Programmatically scroll window when clicking any tab pill
  const handleSelectTab = useCallback((idx: number) => {
    setActiveTab(idx);
    activeTabRef.current = idx;

    const track = trackRef.current;
    if (!track) return;

    const rect = track.getBoundingClientRect();
    const scrollableDist = track.offsetHeight - window.innerHeight;
    if (scrollableDist <= 0) return;

    const total = DETAILS_LIST.length;
    const pStart = 0.06;
    const pEnd = 0.94;
    const step = (pEnd - pStart) / (total - 1);
    const targetProgress = pStart + step * idx;
    const targetY = window.scrollY + rect.top + targetProgress * scrollableDist;

    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(targetY, { duration: 1.15 });
    } else {
      window.scrollTo({
        top: targetY,
        behavior: 'smooth',
      });
    }
  }, []);

  const current = DETAILS_LIST[activeTab];

  return (
    <section
      id="details-section"
      ref={trackRef}
      style={{
        position: 'relative',
        height: '360vh', // Pinned sticky track height for 5 topics on desktop & mobile
        backgroundColor: '#080808',
        color: '#F1F1F1',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      {/* Sticky Viewport Container: Pinned during scroll until all 5 topics finish */}
      <div
        className="details-sticky-viewport"
        style={{
          position: 'sticky',
          top: 0,
          left: 0,
          width: '100%',
          height: '100vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: isMobile ? 'flex-start' : 'center',
          padding: isMobile
            ? 'calc(4.85rem + env(safe-area-inset-top, 0px)) 0.95rem calc(0.85rem + env(safe-area-inset-bottom, 0px)) 0.95rem'
            : 'clamp(2rem, 3.5vh, 3.5rem) clamp(1.5rem, 6vw, 6rem)',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            maxWidth: '1440px',
            margin: '0 auto',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: isMobile ? '0.65rem' : undefined,
          }}
        >
          {/* Section Header with Glowing Topic Dot */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              marginBottom: isMobile ? '0.65rem' : 'clamp(1.5rem, 2.5vh, 2.5rem)',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              paddingBottom: isMobile ? '0.65rem' : '1.25rem',
              flexWrap: 'wrap',
              gap: isMobile ? '0.5rem' : '1rem',
            }}
          >
            <div>
              {/* Glowing Orange Dot in front of Topic 04 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: isMobile ? '0.25rem' : '0.45rem' }}>
                <span
                  style={{
                    display: 'inline-block',
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: '#FF5A1F',
                    boxShadow: '0 0 10px rgba(255, 90, 31, 0.6)',
                  }}
                />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: '#FF5A1F', fontWeight: 700 }}>
                  04
                </span>
                <span className="micro-label" style={{ color: '#888888' }}>
                  // ARCHITECTURAL ANATOMY
                </span>
              </div>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: isMobile ? 'clamp(1.65rem, 6.8vw, 2.3rem)' : 'clamp(2.4rem, 4.2vw, 4.4rem)',
                  lineHeight: 0.92,
                  margin: 0,
                  letterSpacing: '0.02em',
                  color: '#FFFFFF',
                }}
              >
                METICULOUS <span style={{ color: '#FF5A1F' }}>DARK ANATOMY.</span>
              </h2>
            </div>

            {/* Scroll Telemetry & Topic Progress */}
            <div
              style={{
                display: 'flex',
                flexDirection: isMobile ? 'row' : 'column',
                alignItems: isMobile ? 'center' : 'flex-end',
                gap: isMobile ? '0.65rem' : '0.35rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  padding: isMobile ? '0.28rem 0.65rem' : '0.4rem 0.85rem',
                  borderRadius: '9999px',
                  background: 'rgba(15, 15, 15, 0.8)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: '#FF5A1F',
                    boxShadow: '0 0 8px #FF5A1F',
                  }}
                />
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.64rem',
                    letterSpacing: '0.14em',
                    color: '#888888',
                  }}
                >
                  TARGET //
                </span>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68rem',
                    color: '#FF5A1F',
                    fontWeight: 700,
                  }}
                >
                  0{activeTab + 1} / 0{DETAILS_LIST.length}
                </span>
              </div>
              {!isMobile && (
                <span
                  className="micro-label"
                  style={{
                    color: '#666666',
                    fontSize: '0.58rem',
                    letterSpacing: '0.18em',
                  }}
                >
                  SCROLL TO ENGAGE NEXT TARGET
                </span>
              )}
            </div>
          </div>

          {/* Tab Selector Pill List */}
          <div
            ref={pillBarRef}
            style={{
              display: 'flex',
              gap: isMobile ? '0.45rem' : '0.65rem',
              overflowX: 'auto',
              paddingBottom: isMobile ? '0.35rem' : '0.5rem',
              marginBottom: isMobile ? '0.6rem' : 'clamp(1.2rem, 2vh, 2rem)',
              scrollbarWidth: 'none',
            }}
          >
            {DETAILS_LIST.map((item, idx) => {
              const isSelected = activeTab === idx;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelectTab(idx)}
                  style={{
                    padding: isMobile ? '0.38rem 0.78rem' : '0.55rem 1.15rem',
                    borderRadius: '9999px',
                    border: isSelected ? '1px solid #FF5A1F' : '1px solid rgba(255, 255, 255, 0.12)',
                    background: isSelected ? 'rgba(255, 90, 31, 0.14)' : 'rgba(15, 15, 15, 0.7)',
                    color: isSelected ? '#FFFFFF' : '#888888',
                    fontFamily: 'var(--font-mono)',
                    fontSize: isMobile ? '0.58rem' : '0.66rem',
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    boxShadow: isSelected ? '0 0 15px rgba(255, 90, 31, 0.2)' : 'none',
                  }}
                >
                  <span style={{ color: isSelected ? '#FF5A1F' : '#555555', marginRight: '0.35rem', fontWeight: 600 }}>
                    0{idx + 1}
                  </span>
                  {item.title}
                </button>
              );
            })}
          </div>

          {/* Interactive Inspection Layout */}
          <div
            className="details-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(12, 1fr)',
              gap: isMobile ? '0.8rem' : 'clamp(1.5rem, 3vw, 2.5rem)',
              alignItems: 'center',
            }}
          >
            {/* Left Column: Visual Studio Canvas with Frame 167 and Moving Inspection Reticle */}
            <div
              style={{
                gridColumn: 'span 7',
                position: 'relative',
                borderRadius: '4px',
                overflow: 'hidden',
                background: '#040404',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                aspectRatio: '16 / 9',
                width: isMobile ? 'min(100%, calc(27dvh * 16 / 9))' : '100%',
                margin: isMobile ? '0 auto' : undefined,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.85)',
              }}
              className="details-img-col"
            >
              {/* Revealed bike image frame 167 */}
              <img
                src="/lansing page images/ezgif-frame-167.webp"
                alt="Yamaha MT-15 Revealed Anatomy"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  filter: 'contrast(1.05) brightness(0.92)',
                  display: 'block',
                }}
              />

              {/* Dark studio vignette */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'radial-gradient(ellipse at center, transparent 40%, rgba(5, 5, 5, 0.8) 100%)',
                  pointerEvents: 'none',
                }}
              />

              {/* Animated laser reticle that glides smoothly across the bike as topics advance */}
              <div
                style={{
                  position: 'absolute',
                  top: current.coordinates.y,
                  left: current.coordinates.x,
                  transform: 'translate(-50%, -50%)',
                  pointerEvents: 'none',
                  transition: 'top 0.7s cubic-bezier(0.16, 1, 0.3, 1), left 0.7s cubic-bezier(0.16, 1, 0.3, 1)',
                  zIndex: 10,
                }}
              >
                <div
                  className="details-reticle-ring"
                  style={{
                    width: '64px',
                    height: '64px',
                    border: '1.5px solid #FF5A1F',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    animation: 'pulse-dot 2.5s infinite ease-in-out',
                    boxShadow: '0 0 15px rgba(255, 90, 31, 0.5), inset 0 0 12px rgba(255, 90, 31, 0.25)',
                  }}
                >
                  <div
                    style={{
                      width: '8px',
                      height: '8px',
                      background: '#FF5A1F',
                      borderRadius: '50%',
                      boxShadow: '0 0 8px #FF5A1F',
                    }}
                  />
                </div>
                <div
                  className="details-reticle-label"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    marginTop: '0.45rem',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.62rem',
                    letterSpacing: '0.15em',
                    color: '#FF5A1F',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    background: 'rgba(5, 5, 5, 0.85)',
                    backdropFilter: 'blur(8px)',
                    padding: '0.2rem 0.55rem',
                    borderRadius: '2px',
                    border: '1px solid rgba(255, 90, 31, 0.4)',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.8)',
                  }}
                >
                  TARGET LOCK
                </div>
              </div>

              {/* Viewport Micro-Telemetry tag */}
              <div
                className="details-frame-tag"
                style={{
                  position: 'absolute',
                  bottom: '0.85rem',
                  left: '1rem',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.62rem',
                  letterSpacing: '0.2em',
                  color: '#888888',
                  background: 'rgba(0, 0, 0, 0.65)',
                  backdropFilter: 'blur(6px)',
                  padding: '0.25rem 0.6rem',
                  borderRadius: '2px',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                FRAME 167 // 1280X720 // REVEAL ANCHOR
              </div>
            </div>

            {/* Right Column: Deep-dive Telemetry & Rationale with Framer Motion AnimatePresence */}
            <div
              style={{
                gridColumn: 'span 5',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.25rem',
              }}
              className="details-text-col"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '0.65rem' : '1.15rem' }}
                >
                  <div>
                    <span className="micro-label" style={{ color: '#FF5A1F', fontWeight: 600 }}>
                      {current.category}
                    </span>
                    <h3
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: 'clamp(2.2rem, 3.5vw, 3.4rem)',
                        lineHeight: 0.95,
                        letterSpacing: '0.02em',
                        color: '#FFFFFF',
                        margin: '0.4rem 0 0.35rem 0',
                      }}
                    >
                      {current.title}
                    </h3>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.68rem',
                        letterSpacing: '0.18em',
                        color: '#888888',
                        textTransform: 'uppercase',
                      }}
                    >
                      {current.tagline}
                    </div>
                  </div>

                  <p
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: 'clamp(0.85rem, 1.05vw, 0.92rem)',
                      lineHeight: 1.6,
                      color: '#B0B0B0',
                      margin: 0,
                    }}
                  >
                    {current.description}
                  </p>

                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      borderLeft: '2px solid #FF5A1F',
                      padding: '1rem 1.25rem',
                      borderRadius: '2px',
                    }}
                  >
                    <span className="micro-label" style={{ color: '#666666' }}>
                      ENGINEERING RATIONALE
                    </span>
                    <p
                      style={{
                        fontFamily: 'var(--font-body)',
                        fontSize: '0.82rem',
                        lineHeight: 1.5,
                        color: '#E0E0E0',
                        marginTop: '0.35rem',
                        marginBottom: 0,
                      }}
                    >
                      {current.engineeringPoint}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .details-sticky-viewport {
            height: 100dvh !important;
          }
          .details-grid {
            grid-template-columns: minmax(0, 1fr) !important;
            gap: 0.75rem !important;
          }
          .details-img-col {
            grid-column: span 1 !important;
          }
          .details-reticle-ring {
            width: 44px !important;
            height: 44px !important;
          }
          .details-reticle-label {
            font-size: 0.52rem !important;
            padding: 0.14rem 0.42rem !important;
            margin-top: 0.3rem !important;
          }
          .details-frame-tag {
            display: none !important;
          }
          .details-text-col {
            grid-column: span 1 !important;
            min-width: 0 !important;
            gap: 0.65rem !important;
          }
          .details-text-col h3 {
            font-size: clamp(1.55rem, 6.2vw, 2.1rem) !important;
          }
          .details-text-col p {
            font-size: 0.78rem !important;
            line-height: 1.44 !important;
          }
          .details-text-col > div > div:last-child {
            padding: 0.65rem 0.85rem !important;
          }
        }
      `}</style>
    </section>
  );
};
