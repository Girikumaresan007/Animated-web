import React from 'react';
import { motion } from 'framer-motion';

export const MachineManifesto: React.FC = () => {
  return (
    <section
      id="machine-section"
      style={{
        position: 'relative',
        backgroundColor: '#070707',
        color: '#F1F1F1',
        padding: 'clamp(5rem, 12vw, 10rem) clamp(1.5rem, 6vw, 6rem)',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        overflow: 'hidden',
      }}
    >
      {/* Background ambient lighting subtle glow */}
      <div
        style={{
          position: 'absolute',
          top: '20%',
          right: '5%',
          width: '500px',
          height: '500px',
          background: 'radial-gradient(circle, rgba(255, 90, 31, 0.035) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      <div style={{ maxWidth: '1440px', margin: '0 auto' }}>
        {/* Section Chapter Header with Framer Motion */}
        <motion.div
          className="manifesto-chapter-header"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingBottom: '2.5rem',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            marginBottom: 'clamp(3rem, 6vw, 6rem)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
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
                fontSize: '0.75rem',
                color: '#FF5A1F',
                fontWeight: 700,
              }}
            >
              02
            </span>
            <span className="micro-label" style={{ color: '#888888' }}>
              // CHAPTER — THE GENESIS
            </span>
          </div>

          <div className="micro-label" style={{ color: '#555555' }}>
            DARK SIDE OF JAPAN // NAKED AGGRESSION
          </div>
        </motion.div>

        {/* Hero Editorial Grid */}
        <div
          className="manifesto-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(12, 1fr)',
            gap: '2.5rem',
            alignItems: 'start',
          }}
        >
          {/* Left Column: Massive Title with Framer Motion Reveal */}
          <div style={{ gridColumn: 'span 7' }} className="manifesto-left-col">
            <motion.h2
              initial={{ opacity: 0, y: 50, filter: 'blur(10px)' }}
              whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(4.2rem, 10vw, 9.5rem)',
                lineHeight: 0.88,
                letterSpacing: '0.01em',
                color: '#F1F1F1',
                margin: 0,
                textTransform: 'uppercase',
              }}
            >
              NO<br />
              ORDINARY<br />
              <span style={{ color: '#FF5A1F' }}>MACHINE.</span>
            </motion.h2>

            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.8, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
              style={{
                marginTop: 'clamp(2.5rem, 5vw, 4rem)',
                paddingLeft: '1.5rem',
                borderLeft: '2px solid #FF5A1F',
                maxWidth: '560px',
              }}
            >
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 'clamp(1.1rem, 2vw, 1.5rem)',
                  lineHeight: 1.45,
                  color: '#D4D4D4',
                  fontWeight: 400,
                  margin: 0,
                }}
              >
                Compact in form. Uncompromising in character. Built to own every street it touches.
              </p>
            </motion.div>
          </div>

          {/* Right Column: Architectural Editorial Breakdown */}
          <div
            style={{
              gridColumn: 'span 5',
              display: 'flex',
              flexDirection: 'column',
              gap: '3rem',
              paddingTop: '1rem',
            }}
            className="manifesto-right-col"
          >
            {/* Statement Block */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.85, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="micro-label" style={{ color: '#FF5A1F' }}>
                THE PHILOSOPHY
              </span>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.95rem',
                  lineHeight: 1.7,
                  color: '#999999',
                  marginTop: '0.75rem',
                }}
              >
                Born from the shadows of Tokyo's underground night culture, the MT-15 refuses to blend into the sea of polite commuters. Every curve, sharp crease, and exposed mechanical component is deliberately tuned to provoke an instinctive visceral reaction.
              </p>
            </motion.div>

            {/* Micro Telemetry Grid with Framer Motion Stagger */}
            <motion.div
              className="manifesto-telemetry-grid"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: { staggerChildren: 0.12, delayChildren: 0.15 },
                },
              }}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '1.5rem',
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                paddingTop: '2rem',
              }}
            >
              {[
                { label: 'MASS BALANCE', value: '50:50', sub: 'CENTRALIZED GRAVITY' },
                { label: 'LEAN ANGLE AGILITY', value: '139', unit: 'KG', sub: 'FEATHERWEIGHT CHASSIS' },
                { label: 'VARIABLE VALVES', value: '7.4K', sub: 'CAM SWITCH RPM' },
                { label: 'COCKPIT STANCE', value: '810', unit: 'MM', sub: 'ATTACK SEAT HEIGHT' },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  variants={{
                    hidden: { opacity: 0, y: 20 },
                    visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] } },
                  }}
                >
                  <span className="micro-label" style={{ color: '#666666' }}>{item.label}</span>
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '2.5rem',
                      color: '#FFFFFF',
                      lineHeight: 1,
                      marginTop: '0.35rem',
                    }}
                  >
                    {item.value}
                    {item.unit && <span style={{ fontSize: '1.2rem', color: '#FF5A1F' }}>{item.unit}</span>}
                  </div>
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: '#888888', marginTop: '0.25rem' }}>
                    {item.sub}
                  </p>
                </motion.div>
              ))}
            </motion.div>

            {/* Editorial quote */}
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.85, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
              style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                padding: '1.5rem',
                borderRadius: '2px',
              }}
            >
              <span className="micro-label" style={{ color: '#888888' }}>
                TEST PILOT DISPATCH // 02:40 AM
              </span>
              <p
                style={{
                  fontFamily: 'var(--font-editorial)',
                  fontSize: '1.15rem',
                  fontStyle: 'italic',
                  color: '#D4D4D4',
                  lineHeight: 1.5,
                  marginTop: '0.65rem',
                  marginBottom: 0,
                }}
              >
                "At 8,000 rpm in third gear under city high-pressure sodium lights, the front end feels hard-wired to your cerebral cortex. It doesn't tolerate hesitation."
              </p>
            </motion.div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 960px) {
          #machine-section {
            padding: clamp(3.5rem, 8vw, 5rem) 1.15rem !important;
          }
          .manifesto-chapter-header {
            flex-wrap: wrap !important;
            gap: 0.5rem !important;
            padding-bottom: 1.5rem !important;
            margin-bottom: 2rem !important;
          }
          .manifesto-grid {
            grid-template-columns: minmax(0, 1fr) !important;
            gap: 2.25rem !important;
          }
          .manifesto-left-col,
          .manifesto-right-col {
            grid-column: span 1 !important;
            min-width: 0 !important;
            max-width: 100% !important;
          }
          .manifesto-telemetry-grid {
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
            gap: 1.15rem !important;
          }
        }
        @media (max-width: 480px) {
          #machine-section h2 {
            font-size: clamp(3.3rem, 15vw, 4.4rem) !important;
          }
          .manifesto-telemetry-grid {
            gap: 0.85rem !important;
          }
        }
      `}</style>
    </section>
  );
};
