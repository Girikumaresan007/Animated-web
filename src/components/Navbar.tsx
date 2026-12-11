import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { soundEngine } from './SoundEngine';
import { getLenis } from '../utils/lenis';

interface NavbarProps {
  onOpenReserve: () => void;
  activeSection?: string;
  isPreloaderDismissed?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenReserve, isPreloaderDismissed = true }) => {
  const [scrolled, setScrolled] = useState(false);
  const scrolledRef = useRef(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [audioActive, setAudioActive] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const isScrolled = window.scrollY > 40;
      if (isScrolled !== scrolledRef.current) {
        scrolledRef.current = isScrolled;
        setScrolled(isScrolled);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    const unsubscribe = soundEngine.subscribe((active) => {
      setAudioActive(active);
    });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      unsubscribe();
    };
  }, []);

  // Lock background Lenis scroll and listen for Escape when mobile drawer is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const lenis = getLenis();
    lenis?.stop();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (isPreloaderDismissed) {
        lenis?.start();
      }
    };
  }, [mobileMenuOpen, isPreloaderDismissed]);

  const toggleSound = async () => {
    await soundEngine.toggle();
  };

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      const lenis = getLenis();
      if (lenis) {
        lenis.scrollTo(element, { offset: 0, duration: 1.2 });
      } else {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <>
      <motion.header
        initial={{ opacity: 0, y: -24, filter: 'blur(8px)' }}
        animate={
          isPreloaderDismissed
            ? { opacity: 1, y: 0, filter: 'blur(0px)' }
            : { opacity: 0, y: -24, filter: 'blur(8px)' }
        }
        transition={{ duration: 1.1, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className={`vanta-navbar ${scrolled ? 'vanta-navbar-scrolled' : ''}`}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '1.25rem 2.5rem',
          transition: 'background 0.4s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.4s ease',
          background: scrolled ? 'rgba(5, 5, 5, 0.85)' : 'transparent',
          backdropFilter: scrolled ? 'blur(16px)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(16px)' : 'none',
          borderBottom: scrolled ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid transparent',
          willChange: 'transform, background',
        }}
      >
        {/* Brand Monogram */}
        <div
          onClick={() => {
            const lenis = getLenis();
            if (lenis) lenis.scrollTo(0, { duration: 1.2 });
            else window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          {/* MT Geometric Crest */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M2 3L12 19L22 3H17.5L12 12.5L6.5 3H2Z" fill="#F1F1F1" />
              <path d="M8 21H16" stroke="#FF5A1F" strokeWidth="2.5" strokeLinecap="square" />
            </svg>
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.45rem',
                letterSpacing: '0.12em',
                color: '#FFFFFF',
                lineHeight: 1,
              }}
            >
              MT<span style={{ color: '#FF5A1F', margin: '0 0.15rem' }}>—</span>15
            </span>
          </div>

          <div
            className="navbar-brand-tag"
            style={{
              paddingLeft: '0.85rem',
              borderLeft: '1px solid rgba(255, 255, 255, 0.15)',
              display: 'flex',
              flexDirection: 'column',
              lineHeight: 1.1,
            }}
          >
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', letterSpacing: '0.22em', color: '#888888', textTransform: 'uppercase' }}>
              Dark Side of Japan
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.55rem', letterSpacing: '0.15em', color: '#555555' }}>
              HYPER-NAKED // 155CC
            </span>
          </div>
        </div>

        {/* Center / Right Links */}
        <nav className="desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: '2.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
            <button
              onClick={() => scrollTo('reveal-section')}
              className="nav-link-btn"
            >
              REVEAL
            </button>
            <button
              onClick={() => scrollTo('machine-section')}
              className="nav-link-btn"
            >
              MACHINE
            </button>
            <button
              onClick={() => scrollTo('specs-section')}
              className="nav-link-btn"
            >
              SPECS
            </button>
            <button
              onClick={() => scrollTo('details-section')}
              className="nav-link-btn"
            >
              DETAILS
            </button>
          </div>

          {/* Audio Engine Idle Toggle */}
          <button
            onClick={toggleSound}
            className={`btn-pill-toggle ${audioActive ? 'active' : ''}`}
            title="Toggle Engine Audio Synthesis"
          >
            <div className={`audio-waves ${audioActive ? 'playing' : ''}`}>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
            </div>
            <span>{audioActive ? 'MOTOR IDLE ON' : 'MOTOR IDLE OFF'}</span>
          </button>

          {/* Reserve / Acquisition CTA */}
          <button
            onClick={onOpenReserve}
            className="btn-vanta"
            style={{
              borderColor: 'rgba(255, 255, 255, 0.35)',
              fontWeight: 600,
            }}
          >
            RESERVE
          </button>
        </nav>

        {/* Mobile menu button */}
        <button
          className="mobile-menu-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
          style={{
            background: 'none',
            border: 'none',
            color: '#fff',
            display: 'none',
            cursor: 'pointer',
            padding: '0.5rem',
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            {mobileMenuOpen ? (
              <path d="M18 6L6 18M6 6l12 12" />
            ) : (
              <path d="M4 8h16M4 16h16" />
            )}
          </svg>
        </button>
      </motion.header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: '#050505',
            zIndex: 99,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '2rem',
            padding: '2rem',
          }}
        >
          <button
            onClick={() => scrollTo('reveal-section')}
            style={{ background: 'none', border: 'none', color: '#fff', fontFamily: 'var(--font-display)', fontSize: '2.5rem', letterSpacing: '0.1em' }}
          >
            REVEAL
          </button>
          <button
            onClick={() => scrollTo('machine-section')}
            style={{ background: 'none', border: 'none', color: '#fff', fontFamily: 'var(--font-display)', fontSize: '2.5rem', letterSpacing: '0.1em' }}
          >
            MACHINE
          </button>
          <button
            onClick={() => scrollTo('specs-section')}
            style={{ background: 'none', border: 'none', color: '#fff', fontFamily: 'var(--font-display)', fontSize: '2.5rem', letterSpacing: '0.1em' }}
          >
            SPECS
          </button>
          <button
            onClick={() => scrollTo('details-section')}
            style={{ background: 'none', border: 'none', color: '#fff', fontFamily: 'var(--font-display)', fontSize: '2.5rem', letterSpacing: '0.1em' }}
          >
            DETAILS
          </button>

          <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%', maxWidth: '280px' }}>
            <button
              onClick={toggleSound}
              className={`btn-pill-toggle ${audioActive ? 'active' : ''}`}
              style={{ justifyContent: 'center', padding: '0.8rem' }}
            >
              <span>{audioActive ? 'MOTOR IDLE ON' : 'MOTOR IDLE OFF'}</span>
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenReserve();
              }}
              className="btn-vanta-orange"
              style={{ justifyContent: 'center' }}
            >
              RESERVE ALLOCATION
            </button>
          </div>
        </div>
      )}

      <style>{`
        .nav-link-btn {
          background: none;
          border: none;
          color: #888888;
          font-family: var(--font-mono);
          font-size: 0.7rem;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          cursor: pointer;
          transition: color 0.25s ease;
          padding: 0.25rem 0;
          position: relative;
        }
        .nav-link-btn:hover {
          color: #ffffff;
        }
        .nav-link-btn::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          width: 0;
          height: 1px;
          background: #ffffff;
          transition: width 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .nav-link-btn:hover::after {
          width: 100%;
        }
        @media (max-width: 900px) {
          .desktop-nav {
            display: none !important;
          }
          .mobile-menu-toggle {
            display: block !important;
          }
          .navbar-brand-tag {
            display: none !important;
          }
          .vanta-navbar {
            padding: 1rem 1.5rem !important;
          }
        }
      `}</style>
    </>
  );
};

