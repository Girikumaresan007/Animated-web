import React from 'react';
import { motion } from 'framer-motion';
import { getLenis } from '../utils/lenis';

interface FinalHeroProps {
  onOpenReserve: () => void;
}

export const FinalHero: React.FC<FinalHeroProps> = ({ onOpenReserve }) => {
  return (
    <section
      id="final-section"
      style={{
        position: 'relative',
        backgroundColor: '#050505',
        color: '#F1F1F1',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        overflow: 'hidden',
      }}
    >
      {/* Studio Lighting & Backdrop */}
      <div className="ambient-light-bars" style={{ top: '8vh', opacity: 0.4 }} />
      <div className="studio-lasers" style={{ opacity: 0.15 }} />

      {/* Background Revealed Bike Silhouette using actual Frame 167 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          opacity: 0.78,
          pointerEvents: 'none',
        }}
      >
        <img
          src="/lansing page images/ezgif-frame-167.webp"
          alt="Yamaha MT-15 Final Silhouette"
          decoding="async"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center 45%',
            filter: 'contrast(1.08) brightness(1.05)',
          }}
        />
        {/* Softened Vignette Gradients for clear bike visibility */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(ellipse at 52% 48%, rgba(5, 5, 5, 0.05) 0%, rgba(5, 5, 5, 0.4) 65%, rgba(5, 5, 5, 0.82) 100%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '18%',
            background: 'linear-gradient(to bottom, #030405, transparent)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '24%',
            background: 'linear-gradient(to top, #050505, transparent)',
          }}
        />
      </div>

      {/* Main Content Container with Framer Motion */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          maxWidth: '1440px',
          margin: '0 auto',
          width: '100%',
          padding: 'clamp(5rem, 8vw, 8rem) clamp(1.5rem, 6vw, 6rem) 3rem clamp(1.5rem, 6vw, 6rem)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          flexGrow: 1,
        }}
      >
        {/* Top Micro-Tag */}
        <motion.div
          initial={{ opacity: 0, x: -25 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}
        >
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
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: '#FF5A1F', fontWeight: 700 }}>
            06
          </span>
          <span className="micro-label" style={{ color: '#888888' }}>
            // EPILOGUE — THE DARK EMBRACE
          </span>
        </motion.div>

        {/* Huge Typographic Closer with Framer Motion */}
        <motion.h2
          initial={{ opacity: 0, y: 60, filter: 'blur(12px)' }}
          whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 1.25, ease: [0.16, 1, 0.3, 1] }}
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(4.5rem, 13vw, 13rem)',
            lineHeight: 0.85,
            letterSpacing: '0.01em',
            color: '#FFFFFF',
            margin: 0,
            textTransform: 'uppercase',
            textShadow: '0 10px 50px rgba(0, 0, 0, 0.9)',
          }}
        >
          THIS IS<br />
          NOT JUST<br />
          <span style={{ color: '#FF5A1F' }}>A RIDE.</span>
        </motion.h2>

        {/* Editorial Subtitle & CTAs */}
        <div
          style={{
            marginTop: 'clamp(2rem, 4vw, 3.5rem)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '2.5rem',
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.85, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            style={{ maxWidth: '520px' }}
          >
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'clamp(1.1rem, 2vw, 1.45rem)',
                lineHeight: 1.4,
                color: '#E0E0E0',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                fontWeight: 500,
                marginBottom: '1rem',
              }}
            >
              MADE FOR THE MOMENTS THAT DON'T NEED PERMISSION.
            </p>
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: '0.9rem',
                lineHeight: 1.6,
                color: '#777777',
                margin: 0,
              }}
            >
              The asphalt awakens when the daylight retreats. Discover the razor-edge harmony between human instinct and Japanese mechanical precision.
            </p>
          </motion.div>

          {/* Action CTAs with Framer Motion */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.85, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
            style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}
          >
            <button
              onClick={onOpenReserve}
              className="btn-vanta-orange"
              style={{ padding: '0.9rem 2.2rem', fontSize: '0.82rem' }}
            >
              REQUEST ALLOCATION
            </button>
            <button
              onClick={() => {
                const lenis = getLenis();
                if (lenis) lenis.scrollTo(0, { duration: 1.4 });
                else window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="btn-vanta"
              style={{ padding: '0.9rem 2rem', fontSize: '0.82rem' }}
            >
              REPLAY REVEAL ↑
            </button>
          </motion.div>
        </div>
      </div>

      {/* =====================================================================
          CINEMATIC BRAND TICKER MARQUEE: UNBREAKABLE ◆ UNSTOPPABLE ◆ UNRIVALED ◆ MT-15
          Positioned below Section 05 Epilogue, full-bleed edge-to-edge
          ===================================================================== */}
      <div
        className="marquee-wrapper"
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          overflow: 'hidden',
          backgroundColor: '#030303',
          borderTop: '1px solid rgba(255, 255, 255, 0.12)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
          padding: 'clamp(0.9rem, 1.8vh, 1.5rem) 0',
          display: 'flex',
          userSelect: 'none',
        }}
        aria-hidden="true"
      >
        <div
          className="marquee-track"
          style={{
            display: 'flex',
            alignItems: 'center',
            whiteSpace: 'nowrap',
            willChange: 'transform',
            animation: 'marquee-glide 38s linear infinite',
          }}
        >
          {[...Array(4)].map((_, loopIdx) => (
            <div key={loopIdx} style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(2.2rem, 4.4vw, 4.4rem)',
                  lineHeight: 1,
                  letterSpacing: '0.04em',
                  color: '#727272',
                  textTransform: 'uppercase',
                }}
              >
                UNBREAKABLE
              </span>
              <span
                style={{
                  display: 'inline-block',
                  width: 'clamp(8px, 0.85vw, 12px)',
                  height: 'clamp(8px, 0.85vw, 12px)',
                  backgroundColor: '#FF5A1F',
                  transform: 'rotate(45deg)',
                  boxShadow: '0 0 10px rgba(255, 90, 31, 0.7)',
                  margin: '0 clamp(1.4rem, 2.8vw, 2.8rem)',
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(2.2rem, 4.4vw, 4.4rem)',
                  lineHeight: 1,
                  letterSpacing: '0.04em',
                  color: '#727272',
                  textTransform: 'uppercase',
                }}
              >
                UNSTOPPABLE
              </span>
              <span
                style={{
                  display: 'inline-block',
                  width: 'clamp(8px, 0.85vw, 12px)',
                  height: 'clamp(8px, 0.85vw, 12px)',
                  backgroundColor: '#FF5A1F',
                  transform: 'rotate(45deg)',
                  boxShadow: '0 0 10px rgba(255, 90, 31, 0.7)',
                  margin: '0 clamp(1.4rem, 2.8vw, 2.8rem)',
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(2.2rem, 4.4vw, 4.4rem)',
                  lineHeight: 1,
                  letterSpacing: '0.04em',
                  color: '#727272',
                  textTransform: 'uppercase',
                }}
              >
                UNRIVALED
              </span>
              <span
                style={{
                  display: 'inline-block',
                  width: 'clamp(8px, 0.85vw, 12px)',
                  height: 'clamp(8px, 0.85vw, 12px)',
                  backgroundColor: '#FF5A1F',
                  transform: 'rotate(45deg)',
                  boxShadow: '0 0 10px rgba(255, 90, 31, 0.7)',
                  margin: '0 clamp(1.4rem, 2.8vw, 2.8rem)',
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(2.2rem, 4.4vw, 4.4rem)',
                  lineHeight: 1,
                  letterSpacing: '0.04em',
                  color: '#A0A0A0',
                  textTransform: 'uppercase',
                }}
              >
                MT<span style={{ color: '#FF5A1F' }}>—</span>15
              </span>
              <span
                style={{
                  display: 'inline-block',
                  width: 'clamp(8px, 0.85vw, 12px)',
                  height: 'clamp(8px, 0.85vw, 12px)',
                  backgroundColor: '#FF5A1F',
                  transform: 'rotate(45deg)',
                  boxShadow: '0 0 10px rgba(255, 90, 31, 0.7)',
                  margin: '0 clamp(1.4rem, 2.8vw, 2.8rem)',
                  flexShrink: 0,
                }}
              />
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes marquee-glide {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(-50%, 0, 0);
          }
        }
        .marquee-wrapper:hover .marquee-track {
          animation-play-state: paused;
        }
        @media (max-width: 768px) {
          #final-section {
            min-height: 100dvh !important;
          }
          #final-section h2 {
            font-size: clamp(3.4rem, 15.5vw, 5.2rem) !important;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .marquee-track {
            animation: none !important;
          }
        }
      `}</style>

      {/* Editorial Luxury Footer */}
      <footer
        style={{
          position: 'relative',
          zIndex: 5,
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          backgroundColor: '#040404',
          padding: '2.5rem clamp(1.5rem, 6vw, 6rem)',
        }}
      >
        <div
          style={{
            maxWidth: '1440px',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1.5rem',
          }}
        >
          {/* Brand mark & coordinates */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', letterSpacing: '0.1em', color: '#FFFFFF' }}>
                YAMAHA MT<span style={{ color: '#FF5A1F' }}>—</span>15
              </span>
              <span className="micro-label" style={{ color: '#555555' }}>// STUDIO 01</span>
            </div>
            <span className="micro-label" style={{ color: '#666666', fontSize: '0.62rem' }}>
              34°43'17.4"N 137°52'16.8"E // IWATA, SHIZUOKA, JAPAN
            </span>
          </div>

          {/* Center telemetry */}
          <div className="micro-label" style={{ color: '#555555', textAlign: 'center' }}>
            AUTHENTIC EZGIF 167-FRAME REVEAL ENGINE // AWWWARDS CINEMATIC DIRECTIVE
          </div>

          {/* Right copyright */}
          <div style={{ textAlign: 'right' }}>
            <span className="micro-label" style={{ color: '#777777' }}>
              © 2026 YAMAHA MOTOR CORP. // ALL RIGHTS RESERVED
            </span>
          </div>
        </div>
      </footer>
    </section>
  );
};
