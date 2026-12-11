import React, { useState, useEffect, useRef, useCallback } from 'react';
import { getLenis } from '../utils/lenis';

interface TechnicalSpec {
  label: string;
  value: string;
  sub: string;
}

interface DetailPanelData {
  id: string;
  number: string;
  category: string;
  titleTag: string;
  heading: string;
  image: string;
  imageAlt: string;
  infoBadge: string;
  leadParagraph: string;
  description: string;
  techSpecs: TechnicalSpec[];
  metaCamera: string;
}

const DETAIL_PANELS: DetailPanelData[] = [
  {
    id: 'complete-machine',
    number: '01',
    category: 'COMPLETE MACHINE',
    titleTag: '01 / COMPLETE MACHINE',
    heading: 'Built to be seen.',
    image: '/images/details/complete_machine.webp',
    imageAlt: 'Black Yamaha MT-15 Complete Machine Three-Quarter Cinematic Hero View',
    infoBadge: 'MT-15',
    leadParagraph: 'Streetfighter DNA. Compact aggression. Mechanical presence.',
    description: 'Chiseled in pure monochrome black. The mass-forward streetfighter silhouette centers all visual weight over the front axle, creating an unmistakable predatory stance that dominates dark city asphalt.',
    techSpecs: [
      { label: 'KERB WEIGHT', value: '139 KG', sub: 'Mass-Centralized Chassis' },
      { label: 'FRAME TYPE', value: 'DELTABOX', sub: 'Twin-Spar Rigid Geometry' },
      { label: 'REAR PROFILE', value: '140/70-R17', sub: 'Radial Tubeless Traction' },
      { label: 'WHEELBASE', value: '1,325 MM', sub: 'Flickable Urban Agile Stance' },
    ],
    metaCamera: 'STUDIO // 50MM F/1.8 // STEEL-GREY RIM LIGHT',
  },
  {
    id: 'engine',
    number: '02',
    category: 'ENGINE',
    titleTag: '02 / ENGINE',
    heading: 'Power. In its purest form.',
    image: '/images/details/engine.webp',
    imageAlt: 'Yamaha MT-15 155cc Liquid-Cooled VVA Engine Mechanical Close-up',
    infoBadge: '155cc / ENGINE',
    leadParagraph: 'Liquid-cooled 4-valve SOHC with Variable Valve Actuation (VVA).',
    description: 'Dual cam profiles switch seamlessly at 7,400 RPM. Below 7.4k, an efficient cam lobe delivers punchy low-end city pull; above 7.4k, the aggressive high-lift cam unleashes raw top-end rush straight to the 10,000 RPM redline.',
    techSpecs: [
      { label: 'DISPLACEMENT', value: '155.0 CC', sub: 'Liquid-Cooled 4V SOHC' },
      { label: 'MAX POWER', value: '18.4 PS', sub: '@ 10,000 RPM Peak Output' },
      { label: 'MAX TORQUE', value: '14.1 NM', sub: '@ 7,500 RPM Cam Switch' },
      { label: 'ACTUATION', value: 'VVA DUAL-CAM', sub: 'Instantaneous Cam Solenoid' },
    ],
    metaCamera: 'MACRO // 85MM F/2.8 // ENGINE CASING FINISH',
  },
  {
    id: 'transmission',
    number: '03',
    category: 'TRANSMISSION',
    titleTag: '03 / TRANSMISSION',
    heading: 'Every shift. Every connection.',
    image: '/images/details/transmission.webp',
    imageAlt: 'Yamaha MT-15 6-Speed Transmission and Shift Linkage Precision Drivetrain',
    infoBadge: 'PRECISION / TRANSMISSION',
    leadParagraph: '6-speed constant mesh gearbox with assist and slipper clutch mechanics.',
    description: 'Engineered for seamless mechanical engagement. The assist cam reduces clutch lever pull effort by 20%, while the slipper mechanism dampens back-torque to eliminate rear wheel hop during rapid, aggressive multi-gear downshifts into corners.',
    techSpecs: [
      { label: 'TRANSMISSION', value: '6-SPEED', sub: 'Constant Mesh Drivetrain' },
      { label: 'CLUTCH SYSTEM', value: 'ASSIST & SLIPPER', sub: 'Anti-Hopping Deceleration' },
      { label: 'SHIFT PATTERN', value: '1-N-2-3-4-5-6', sub: 'Close-Ratio Gear Steps' },
      { label: 'FINAL DRIVE', value: 'SEALED CHAIN', sub: 'Low-Friction O-Ring Link' },
    ],
    metaCamera: 'MACRO // 100MM F/2.8 // SHIFT LINKAGE DETAIL',
  },
  {
    id: 'front-system',
    number: '04',
    category: 'FRONT SYSTEM',
    titleTag: '04 / FRONT SYSTEM',
    heading: 'Control begins here.',
    image: '/images/details/front_system.webp',
    imageAlt: 'Yamaha MT-15 37mm USD Inverted Telescopic Front Forks and Brake Assembly',
    infoBadge: 'FRONT / CONTROL',
    leadParagraph: '37mm inverted telescopic forks with hydraulic disc brake dynamics.',
    description: 'Upside-down suspension technology concentrates damping mass near the steering head. By significantly reducing unsprung weight at the front wheel, the front tyre tracks asphalt imperfections with surgical accuracy under heavy braking.',
    techSpecs: [
      { label: 'SUSPENSION', value: '37MM USD FORK', sub: 'Inverted Telescopic Assembly' },
      { label: 'FRONT BRAKE', value: '282MM HYDRAULIC', sub: 'Drilled Stainless Rotor' },
      { label: 'SAFETY DYNAMICS', value: 'SINGLE ABS', sub: 'Anti-Lock Feedback Sensor' },
      { label: 'TRAVEL', value: '130 MM', sub: 'Progressive Damping Curve' },
    ],
    metaCamera: 'CINEMATIC // 35MM F/2.0 // USD FORK & BRAKE',
  },
  {
    id: 'cockpit',
    number: '05',
    category: 'COCKPIT',
    titleTag: '05 / COCKPIT',
    heading: 'Everything between you and the road.',
    image: '/images/details/cockpit.webp',
    imageAlt: 'Yamaha MT-15 Negative LCD Cockpit and Tapered Handlebar Rider Perspective',
    infoBadge: 'RIDER / INTERFACE',
    leadParagraph: 'Negative LCD multifunction instrument cluster with VVA shift beacon.',
    description: 'A dark, focused command center. The negative liquid crystal display cuts through direct sunlight with white-on-black readout, providing essential telemetry: RPM tachometer bar, digital speedometer, gear indicator, and real-time fuel efficiency.',
    techSpecs: [
      { label: 'INSTRUMENTATION', value: 'NEGATIVE LCD', sub: 'High-Contrast White-on-Black' },
      { label: 'HANDLEBAR', value: 'TAPERED FLAT', sub: 'Aluminium Attack Geometry' },
      { label: 'TELEMETRY', value: 'GEAR + VVA', sub: 'Shift Indicator Flash Beacon' },
      { label: 'SWITCHGEAR', value: 'TACTILE CUBE', sub: 'Integrated Engine Run Switch' },
    ],
    metaCamera: 'RIDER POV // 28MM F/2.4 // COCKPIT INTERFACE',
  },
];

export const MotorcycleDetailShowcase: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackContainerRef = useRef<HTMLDivElement>(null);
  const galleryTrackRef = useRef<HTMLDivElement>(null);
  const mobilePillBarRef = useRef<HTMLDivElement>(null);

  // Active panel index (0 to 4)
  const [activePanel, setActivePanel] = useState<number>(0);
  const activePanelRef = useRef<number>(0);
  const [isMobile, setIsMobile] = useState<boolean>(false);

  // Smooth lerp tracking
  const targetProgressRef = useRef<number>(0);
  const lerpedProgressRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);

  // Responsive card dimensions matching reference recording (exact 16:9 ratio)
  const [dimensions, setDimensions] = useState({
    cardWidth: 853,
    cardHeight: 480,
    gap: 48,
    windowWidth: 1920,
  });

  // Check mobile viewport & compute exact 16:9 card dimensions
  useEffect(() => {
    const updateDimensions = () => {
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const mobile = vw < 992;

      if (mobile) {
        const maxW = Math.min(540, Math.max(280, vw - 24));
        const maxH = Math.max(175, Math.min(280, Math.round(vh * 0.31)));
        const cardWidth = Math.min(maxW, Math.round(maxH * (16 / 9)));
        const cardHeight = Math.round(cardWidth * (9 / 16));
        setDimensions({ cardWidth, cardHeight, gap: 14, windowWidth: vw });
        setIsMobile(true);
      } else {
        // Desktop calculation preserved identically
        const cardHeight = Math.min(480, Math.max(270, Math.round(vh * 0.44)));
        const cardWidth = Math.round(cardHeight * (16 / 9));
        const gap = Math.max(28, Math.round(vw * 0.035));
        setDimensions({ cardWidth, cardHeight, gap, windowWidth: vw });
        setIsMobile(false);
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Pre-decode all 5 detail panel images smoothly before approaching Section 03 horizontal strip
  useEffect(() => {
    const trackContainer = trackContainerRef.current;
    if (!trackContainer) return;

    const preloadObs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          DETAIL_PANELS.forEach((p) => {
            const im = new Image();
            im.decoding = 'async';
            im.src = p.image;
            im.decode?.().catch(() => {});
          });
          preloadObs.disconnect();
        }
      },
      { rootMargin: '1400px 0px' }
    );
    preloadObs.observe(trackContainer);
    return () => preloadObs.disconnect();
  }, []);

  // Compute scroll progress through the dedicated sticky track container (visibility-gated + on-demand RAF)
  useEffect(() => {
    const trackContainer = trackContainerRef.current;
    if (!trackContainer) return;

    let isNearViewport = true;
    const stepPx = dimensions.cardWidth + dimensions.gap;
    const total = DETAIL_PANELS.length;

    const updateLoop = () => {
      const prev = lerpedProgressRef.current;
      const target = targetProgressRef.current;
      const diff = target - prev;

      let next = target;
      if (Math.abs(diff) > 0.00025) {
        next = prev + diff * 0.16;
        lerpedProgressRef.current = next;
        rafIdRef.current = requestAnimationFrame(updateLoop);
      } else {
        lerpedProgressRef.current = target;
        rafIdRef.current = null;
      }

      const pStart = 0.06;
      const pEnd = 0.90;
      const clampedT = Math.max(0, Math.min(1, (next - pStart) / (pEnd - pStart)));
      const translatePx = clampedT * (total - 1) * stepPx;

      if (galleryTrackRef.current) {
        galleryTrackRef.current.style.transform = `translate3d(-${translatePx.toFixed(2)}px, 0, 0)`;
      }

      const mappedIndex = Math.min(
        total - 1,
        Math.max(0, Math.round(clampedT * (total - 1)))
      );
      if (mappedIndex !== activePanelRef.current) {
        activePanelRef.current = mappedIndex;
        setActivePanel(mappedIndex);
      }
    };

    const scheduleLoop = () => {
      if (rafIdRef.current === null) {
        rafIdRef.current = requestAnimationFrame(updateLoop);
      }
    };

    const handleScroll = () => {
      if (!isNearViewport) return;
      const rect = trackContainer.getBoundingClientRect();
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
    obs.observe(trackContainer);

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
  }, [dimensions, isMobile]);

  // Keep active mobile pill centered horizontally inside pill bar without vertical page jump
  useEffect(() => {
    if (!isMobile || !mobilePillBarRef.current) return;
    const bar = mobilePillBarRef.current;
    const activeBtn = bar.children[activePanel] as HTMLElement | undefined;
    if (!activeBtn) return;
    const targetLeft = activeBtn.offsetLeft - bar.clientWidth / 2 + activeBtn.clientWidth / 2;
    bar.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
  }, [activePanel, isMobile]);

  // Programmatically scroll window when clicking selector item
  const handleSelectPanel = useCallback((index: number) => {
    setActivePanel(index);
    activePanelRef.current = index;

    const trackContainer = trackContainerRef.current;
    if (!trackContainer) return;

    const rect = trackContainer.getBoundingClientRect();
    const scrollableDist = trackContainer.offsetHeight - window.innerHeight;
    if (scrollableDist <= 0) return;

    const total = DETAIL_PANELS.length;
    const pStart = 0.06;
    const pEnd = 0.90;
    const step = (pEnd - pStart) / (total - 1);
    const targetP = pStart + step * index;
    const targetScrollY = window.scrollY + rect.top + targetP * scrollableDist;

    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(targetScrollY, { duration: 1.15 });
    } else {
      window.scrollTo({
        top: targetScrollY,
        behavior: 'smooth',
      });
    }
  }, []);

  const totalPanels = DETAIL_PANELS.length;
  const currentPanel = DETAIL_PANELS[activePanel];

  return (
    <section
      id="specs-section"
      ref={containerRef}
      style={{
        position: 'relative',
        backgroundColor: '#050505',
        color: '#F3F3F3',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      {/* =====================================================================
          SECTION INTRODUCTION: "03 — DETAIL / Every part you will touch."
          Spacious editorial introduction with high typography contrast
          ===================================================================== */}
      <div
        className="showcase-intro-header"
        style={{
          padding: 'clamp(3.5rem, 5vw, 5rem) clamp(1.5rem, 5vw, 5rem) clamp(2rem, 3.5vw, 3rem)',
          maxWidth: '1500px',
          margin: '0 auto',
          position: 'relative',
          zIndex: 2,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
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
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.8rem',
              letterSpacing: '0.22em',
              color: '#888888',
              textTransform: 'uppercase',
            }}
          >
            03 — DETAIL
          </span>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.75rem',
              letterSpacing: '0.15em',
              color: '#444444',
            }}
          >
            // TACTILE MOTORCYCLE EXPLORATION
          </span>
        </div>

        {/* High-Contrast Editorial Heading matching user's reference */}
        <h2
          style={{
            margin: 0,
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            lineHeight: 0.9,
            letterSpacing: '-0.02em',
          }}
        >
          {/* Line 1: EVERY PART */}
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(2.8rem, 6.5vw, 6.5rem)',
              color: '#F2F2F2',
              textTransform: 'uppercase',
              letterSpacing: '-0.01em',
              lineHeight: 0.9,
              display: 'block',
            }}
          >
            EVERY PART
          </span>

          {/* Line 2: you WILL TOUCH. */}
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              flexWrap: 'wrap',
              gap: 'clamp(0.4rem, 1.1vw, 1.1rem)',
              marginTop: 'clamp(0.15rem, 0.5vw, 0.4rem)',
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-script)',
                fontSize: 'clamp(2.7rem, 6.2vw, 6.2rem)',
                color: '#FF5A1F',
                fontWeight: 400,
                textTransform: 'none',
                lineHeight: 0.85,
                transform: 'translateY(0.02em)',
              }}
            >
              you
            </span>
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.8rem, 6.5vw, 6.5rem)',
                color: '#F2F2F2',
                textTransform: 'uppercase',
                letterSpacing: '-0.01em',
                lineHeight: 0.9,
              }}
            >
              WILL TOUCH.
            </span>
          </div>
        </h2>
      </div>

      {/* =====================================================================
          DESKTOP / TABLET: DEDICATED PINNED HORIZONTAL SHOWCASE TRACK
          Sticky 100vh viewport with horizontal photo translation & docked controls
          ===================================================================== */}
      {!isMobile ? (
        <div
          ref={trackContainerRef}
          style={{
            position: 'relative',
            height: '360vh', // Generous sticky track
          }}
        >
          <div
            style={{
              position: 'sticky',
              top: 0,
              left: 0,
              width: '100%',
              height: '100vh',
              overflow: 'hidden',
              backgroundColor: '#050505',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxSizing: 'border-box',
            }}
          >
          {/* Top Status & Telemetry Header Bar */}
          <div
            style={{
              height: '52px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 clamp(1.5rem, 5vw, 5rem)',
              backgroundColor: '#070707',
              zIndex: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.7rem',
                  letterSpacing: '0.18em',
                  color: '#FF5A1F',
                  fontWeight: 600,
                }}
              >
                03 / DETAIL
              </span>
              <span style={{ color: 'rgba(255, 255, 255, 0.15)' }}>|</span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.68rem',
                  letterSpacing: '0.15em',
                  color: '#888888',
                  textTransform: 'uppercase',
                }}
              >
                {currentPanel.category}
              </span>
            </div>

            {/* Micro Progress Bar & Camera Meta */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.65rem',
                  letterSpacing: '0.15em',
                  color: '#666666',
                }}
              >
                {currentPanel.metaCamera}
              </span>
              <div
                style={{
                  width: '90px',
                  height: '2px',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    height: '100%',
                    width: `${((activePanel + 1) / totalPanels) * 100}%`,
                    backgroundColor: '#FF5A1F',
                    transition: 'width 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
              </div>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.72rem',
                  color: '#F3F3F3',
                  letterSpacing: '0.1em',
                }}
              >
                0{activePanel + 1} / 0{totalPanels}
              </span>
            </div>
          </div>

          {/* Main Workspace: Upper Photo Showcase + Lower Control Deck */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              padding: 'clamp(0.75rem, 2vh, 1.5rem) clamp(1.5rem, 5vw, 5rem)',
              boxSizing: 'border-box',
              justifyContent: 'space-between',
            }}
          >
            {/* -----------------------------------------------------------------
                TOP / UPPER AREA: HORIZONTAL CINEMATIC PRODUCT CARDS GALLERY
                - Decreased width (78vw, max 1180px)
                - Clear 3.5vw gap between each image card
                - Large number (01, 02, etc.) above card as in reference recording
                - Exact 16:9 ratio so images fit inside with zero cuts or cropping
                ----------------------------------------------------------------- */}
            <div
              style={{
                width: '100%',
                overflow: 'hidden',
                paddingTop: '0.2rem',
              }}
            >
              <div
                ref={galleryTrackRef}
                style={{
                  display: 'flex',
                  gap: `${dimensions.gap}px`,
                  paddingLeft: 0,
                  transform: 'translate3d(0, 0, 0)',
                  willChange: 'transform',
                }}
              >
                {DETAIL_PANELS.map((panel, idx) => (
                  <div
                    key={panel.id}
                    style={{
                      width: `${dimensions.cardWidth}px`,
                      flexShrink: 0,
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    {/* Reference Header: Large number above card (as shown in reference image) */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        gap: '0.85rem',
                        marginBottom: '0.35rem',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: 'clamp(2.4rem, 3.8vw, 3.4rem)',
                          lineHeight: 1,
                          color: activePanel === idx ? '#F3F3F3' : '#3A3A3A',
                          letterSpacing: '-0.02em',
                          transition: 'color 0.3s ease',
                        }}
                      >
                        {panel.number}
                      </span>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.68rem',
                          letterSpacing: '0.18em',
                          color: activePanel === idx ? '#FF5A1F' : '#555555',
                          textTransform: 'uppercase',
                          fontWeight: 600,
                          transition: 'color 0.3s ease',
                        }}
                      >
                        // {panel.category}
                      </span>
                    </div>

                    {/* Framed Cinematic Product Image Card (Exact 16:9 uncropped) */}
                    <div
                      style={{
                        width: `${dimensions.cardWidth}px`,
                        height: `${dimensions.cardHeight}px`,
                        position: 'relative',
                        borderRadius: '3px',
                        overflow: 'hidden',
                        border: activePanel === idx
                          ? '1px solid rgba(255, 255, 255, 0.22)'
                          : '1px solid rgba(255, 255, 255, 0.09)',
                        backgroundColor: '#0B0B0B',
                        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.85), inset 0 0 60px rgba(0, 0, 0, 0.5)',
                        transition: 'border-color 0.3s ease',
                      }}
                    >
                      <img
                        src={panel.image}
                        alt={panel.imageAlt}
                        loading="eager"
                        decoding="async"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          objectPosition: 'center',
                          display: 'block',
                          filter: 'contrast(1.05) brightness(0.97)',
                        }}
                      />

                      {/* Dark Vignette Overlay */}
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'radial-gradient(ellipse at center, transparent 50%, rgba(5, 5, 5, 0.55) 100%)',
                          pointerEvents: 'none',
                        }}
                      />

                      {/* Top-Left Image Badge */}
                      <div
                        style={{
                          position: 'absolute',
                          top: '1rem',
                          left: '1rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.65rem',
                          padding: '0.3rem 0.75rem',
                          borderRadius: '2px',
                          background: 'rgba(5, 5, 5, 0.75)',
                          backdropFilter: 'blur(10px)',
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          pointerEvents: 'none',
                        }}
                      >
                        <span
                          style={{
                            display: 'inline-block',
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            backgroundColor: '#FF5A1F',
                            boxShadow: '0 0 8px rgba(255, 90, 31, 0.8)',
                          }}
                        />
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.62rem',
                            letterSpacing: '0.18em',
                            color: '#F3F3F3',
                          }}
                        >
                          {panel.titleTag}
                        </span>
                      </div>

                      {/* Subtle Bottom-Right Watermark */}
                      <div
                        style={{
                          position: 'absolute',
                          bottom: '0.85rem',
                          right: '1.25rem',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.62rem',
                          letterSpacing: '0.2em',
                          color: 'rgba(255, 255, 255, 0.5)',
                          pointerEvents: 'none',
                          textShadow: '0 2px 8px rgba(0,0,0,0.8)',
                        }}
                      >
                        YAMAHA MOTOR // DARK SIDE OF JAPAN // MT-15
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* -----------------------------------------------------------------
                LOWER AREA: SPLIT INTO SELECTOR (LEFT) & DETAILED SPECS (RIGHT)
                Spans full width (100%), left-aligned with Card 01, no empty gaps
                ----------------------------------------------------------------- */}
            <div
              style={{
                width: '100%',
                display: 'grid',
                gridTemplateColumns: 'minmax(260px, 24%) 1fr',
                gap: 'clamp(2rem, 4vw, 4rem)',
                marginTop: 'clamp(0.4rem, 1vh, 0.85rem)',
                paddingTop: 'clamp(0.4rem, 1vh, 0.85rem)',
                borderTop: '1px solid rgba(255, 255, 255, 0.12)',
                alignItems: 'start',
              }}
            >
              {/* LOWER-LEFT: INTERACTIVE DETAIL SELECTOR */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.4rem',
                }}
                role="tablist"
                aria-label="MT-15 Detail Selector"
              >
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.62rem',
                    letterSpacing: '0.2em',
                    color: '#666666',
                    textTransform: 'uppercase',
                    marginBottom: '0.15rem',
                  }}
                >
                  SELECT COMPONENT //
                </div>

                {DETAIL_PANELS.map((p, pIdx) => {
                  const isSelected = activePanel === pIdx;
                  return (
                    <button
                      key={p.id}
                      onClick={() => handleSelectPanel(pIdx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectPanel(pIdx);
                        }
                      }}
                      role="tab"
                      aria-selected={isSelected}
                      tabIndex={0}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.5rem 0.85rem',
                        borderRadius: '3px',
                        border: isSelected
                          ? '1px solid rgba(255, 90, 31, 0.55)'
                          : '1px solid rgba(255, 255, 255, 0.08)',
                        backgroundColor: isSelected ? 'rgba(255, 90, 31, 0.08)' : '#0E0E0E',
                        color: isSelected ? '#FFFFFF' : '#777777',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'all 0.25s ease',
                        outline: 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {/* Circular Indicator */}
                        <span
                          style={{
                            display: 'inline-block',
                            width: '7px',
                            height: '7px',
                            borderRadius: '50%',
                            backgroundColor: isSelected ? '#FF5A1F' : 'transparent',
                            border: isSelected ? '1px solid #FF5A1F' : '1px solid #555555',
                            boxShadow: isSelected ? '0 0 8px rgba(255, 90, 31, 0.7)' : 'none',
                            transition: 'all 0.25s ease',
                          }}
                        />
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.68rem',
                            color: isSelected ? '#FF5A1F' : '#555555',
                            fontWeight: 600,
                          }}
                        >
                          {p.number}
                        </span>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.72rem',
                            letterSpacing: '0.14em',
                            textTransform: 'uppercase',
                            color: isSelected ? '#F3F3F3' : '#888888',
                            fontWeight: isSelected ? 600 : 400,
                          }}
                        >
                          {p.category}
                        </span>
                      </div>

                      {/* Small arrow on active */}
                      {isSelected && (
                        <span style={{ color: '#FF5A1F', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                          →
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* LOWER-RIGHT: DETAILED INFORMATION & SPECIFICATIONS AREA */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  height: '100%',
                }}
              >
                <div>
                  {/* Category Tag & Badge */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.35rem' }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.7rem',
                        letterSpacing: '0.18em',
                        color: '#FF5A1F',
                        fontWeight: 600,
                      }}
                    >
                      {currentPanel.infoBadge}
                    </span>
                    <span style={{ color: '#444444' }}>//</span>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.65rem',
                        letterSpacing: '0.15em',
                        color: '#777777',
                        textTransform: 'uppercase',
                      }}
                    >
                      ORIGINAL MOTORCYCLE ARCHITECTURE
                    </span>
                  </div>

                  {/* Heading */}
                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 'clamp(1.75rem, 3.2vw, 3rem)',
                      lineHeight: 1.0,
                      letterSpacing: '0.01em',
                      color: '#FFFFFF',
                      margin: '0 0 0.5rem 0',
                      textTransform: 'uppercase',
                      transition: 'opacity 0.2s ease',
                    }}
                  >
                    {currentPanel.heading}
                  </h3>

                  {/* Editorial Copy */}
                  <p
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: 'clamp(0.82rem, 1.05vw, 0.95rem)',
                      lineHeight: 1.5,
                      color: '#A0A0A0',
                      margin: '0 0 1rem 0',
                      maxWidth: '780px',
                      transition: 'opacity 0.2s ease',
                    }}
                  >
                    {currentPanel.description}
                  </p>
                </div>

                {/* 4-Item Verified Technical Specification Grid */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '0.75rem',
                    paddingTop: '0.75rem',
                    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                >
                  {currentPanel.techSpecs.map((spec, sIdx) => (
                    <div
                      key={sIdx}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.2rem',
                        backgroundColor: '#0A0A0A',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '3px',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.58rem',
                          letterSpacing: '0.15em',
                          color: '#666666',
                          textTransform: 'uppercase',
                        }}
                      >
                        {spec.label}
                      </span>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.92rem',
                          fontWeight: 700,
                          color: '#FFFFFF',
                          letterSpacing: '0.05em',
                        }}
                      >
                        {spec.value}
                      </span>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.55rem',
                          color: '#888888',
                          letterSpacing: '0.08em',
                        }}
                      >
                        {spec.sub}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      ) : (
        /* =====================================================================
            MOBILE / COMPACT VIEWPORT (< 992px): PINNED 380VH STEP-BY-STEP SCROLL
            Cycles smoothly through all 5 hardware cards (01 -> 05) before advancing
            ===================================================================== */
        <div
          ref={trackContainerRef}
          style={{
            position: 'relative',
            height: '380vh',
          }}
        >
          <div
            className="showcase-mobile-sticky"
            style={{
              position: 'sticky',
              top: 0,
              left: 0,
              width: '100%',
              height: '100vh',
              overflow: 'hidden',
              backgroundColor: '#050505',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-start',
              boxSizing: 'border-box',
              paddingTop: 'calc(3.85rem + env(safe-area-inset-top, 0px))',
              paddingBottom: 'calc(0.9rem + env(safe-area-inset-bottom, 0px))',
            }}
          >
            {/* Mobile Sticky Top Status & Progress Bar */}
            <div
              style={{
                borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.55rem 0.9rem',
                backgroundColor: '#070707',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', letterSpacing: '0.14em', color: '#FF5A1F', fontWeight: 700, whiteSpace: 'nowrap' }}>
                  03 / DETAIL
                </span>
                <span style={{ color: 'rgba(255, 255, 255, 0.2)' }}>|</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', letterSpacing: '0.12em', color: '#AAAAAA', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {currentPanel.category}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexShrink: 0 }}>
                <div style={{ width: '54px', height: '2px', backgroundColor: 'rgba(255, 255, 255, 0.12)', position: 'relative', overflow: 'hidden' }}>
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      height: '100%',
                      width: `${((activePanel + 1) / totalPanels) * 100}%`,
                      backgroundColor: '#FF5A1F',
                      transition: 'width 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  />
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: '#F3F3F3', fontWeight: 600 }}>
                  0{activePanel + 1} / 0{totalPanels}
                </span>
              </div>
            </div>

            {/* Mobile Horizontal Selector Pill Strip */}
            <div
              ref={mobilePillBarRef}
              style={{
                display: 'flex',
                gap: '0.45rem',
                overflowX: 'auto',
                padding: '0.55rem 0.85rem 0.45rem',
                scrollbarWidth: 'none',
                flexShrink: 0,
              }}
            >
              {DETAIL_PANELS.map((p, pIdx) => {
                const isSelected = activePanel === pIdx;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPanel(pIdx)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.36rem 0.72rem',
                      borderRadius: '9999px',
                      border: isSelected ? '1px solid #FF5A1F' : '1px solid rgba(255, 255, 255, 0.12)',
                      backgroundColor: isSelected ? 'rgba(255, 90, 31, 0.14)' : '#111111',
                      color: isSelected ? '#FFFFFF' : '#888888',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.58rem',
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ color: isSelected ? '#FF5A1F' : '#555555' }}>{p.number}</span>
                    {p.category}
                  </button>
                );
              })}
            </div>

            {/* Horizontal Sliding 16:9 Photo Card Strip + Spec Readout centered cleanly below pills */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-evenly',
                paddingTop: '0.2rem',
                gap: '0.55rem',
              }}
            >
              <div
                style={{
                  width: '100%',
                  overflow: 'hidden',
                  flexShrink: 0,
                }}
              >
                <div
                  ref={galleryTrackRef}
                  style={{
                    display: 'flex',
                    gap: `${dimensions.gap}px`,
                    paddingLeft: `${Math.max(12, Math.round((dimensions.windowWidth - dimensions.cardWidth) / 2))}px`,
                    transform: 'translate3d(0, 0, 0)',
                    willChange: 'transform',
                  }}
                >
                  {DETAIL_PANELS.map((panel, idx) => (
                    <div
                      key={panel.id}
                      style={{
                        width: `${dimensions.cardWidth}px`,
                        flexShrink: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        opacity: activePanel === idx ? 1 : 0.28,
                        transition: 'opacity 0.35s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginBottom: '0.3rem' }}>
                        <span
                          style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: '1.75rem',
                            lineHeight: 1,
                            color: activePanel === idx ? '#F3F3F3' : '#3A3A3A',
                          }}
                        >
                          {panel.number}
                        </span>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.6rem',
                            letterSpacing: '0.15em',
                            color: activePanel === idx ? '#FF5A1F' : '#555555',
                            textTransform: 'uppercase',
                            fontWeight: 600,
                          }}
                        >
                          // {panel.category}
                        </span>
                      </div>

                      <div
                        style={{
                          width: `${dimensions.cardWidth}px`,
                          height: `${dimensions.cardHeight}px`,
                          position: 'relative',
                          borderRadius: '4px',
                          overflow: 'hidden',
                          border: activePanel === idx ? '1px solid rgba(255, 255, 255, 0.26)' : '1px solid rgba(255, 255, 255, 0.08)',
                          backgroundColor: '#0B0B0B',
                        }}
                      >
                        <img
                          src={panel.image}
                          alt={panel.imageAlt}
                          loading="eager"
                          decoding="async"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            objectPosition: 'center',
                            display: 'block',
                          }}
                        />
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'radial-gradient(ellipse at center, transparent 55%, rgba(5, 5, 5, 0.45) 100%)',
                            pointerEvents: 'none',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Active Mobile Panel Specification Readout */}
              <div
                style={{
                  padding: '0 0.9rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                  flexShrink: 0,
                }}
              >
                <div>
                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 'clamp(1.45rem, 6.2vw, 1.95rem)',
                      lineHeight: 0.98,
                      color: '#FFFFFF',
                      margin: '0 0 0.28rem 0',
                      textTransform: 'uppercase',
                    }}
                  >
                    {currentPanel.heading}
                  </h3>
                  <p
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: '0.78rem',
                      lineHeight: 1.44,
                      color: '#A8A8A8',
                      margin: 0,
                    }}
                  >
                    {currentPanel.description}
                  </p>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: '0.45rem',
                    paddingTop: '0.55rem',
                    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                >
                  {currentPanel.techSpecs.map((spec, sIdx) => (
                    <div
                      key={sIdx}
                      style={{
                        backgroundColor: '#0A0A0A',
                        padding: '0.48rem 0.65rem',
                        borderRadius: '3px',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                      }}
                    >
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.52rem', color: '#777777', display: 'block', letterSpacing: '0.1em' }}>
                        {spec.label}
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 700, color: '#FFFFFF' }}>
                        {spec.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <style>{`
            @media (max-width: 991px) {
              .showcase-intro-header {
                padding: 2.5rem 1.15rem 1.75rem !important;
              }
              .showcase-mobile-sticky {
                height: 100dvh !important;
              }
            }
          `}</style>
        </div>
      )}
    </section>
  );
};
export default MotorcycleDetailShowcase;
