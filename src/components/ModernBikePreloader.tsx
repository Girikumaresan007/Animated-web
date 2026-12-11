import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { soundEngine } from './SoundEngine';
import type { LoadingPhase } from '../types/loading';

interface ModernBikePreloaderProps {
  progress: number; // Genuine monotonic 0 to 100 readiness
  phase: LoadingPhase;
  totalFrames: number;
  loadedFrames: number;
  failedFrames?: number;
  isInitialFrameReady: boolean;
  onComplete: () => void;
}

const GAUGE_MIN_DEG = -130; // Bottom-left start tick (screen 140 deg)
const GAUGE_SWEEP_DEG = 260; // Total active arc sweep (-130 deg -> +130 deg)
const NEEDLE_SETTLE_HOLD_MS = 350;
const EMERGENCY_STALL_TIMEOUT_MS = 18000;

export const ModernBikePreloader: React.FC<ModernBikePreloaderProps> = ({
  progress,
  phase,
  totalFrames,
  loadedFrames,
  failedFrames = 0,
  isInitialFrameReady,
  onComplete,
}) => {
  const [displayCount, setDisplayCount] = useState(0);
  const [isExiting, setIsExiting] = useState(false);

  const isFinishedRef = useRef(false);
  const audioStartedRef = useRef(false);
  const targetProgressRef = useRef(Math.max(0, Math.min(100, progress)));
  const renderedProgressRef = useRef(0);
  const lastDisplayIntRef = useRef(0);
  const holdTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);

  // Direct SVG & DOM refs so needle sweeps smoothly at 60fps without per-frame React re-renders
  const needleGroupRef = useRef<SVGGElement>(null);
  const progressArcRef = useRef<SVGCircleElement>(null);
  const bottomBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Enforce strict monotonic non-decreasing target progress
  useEffect(() => {
    const clamped = Math.max(0, Math.min(100, progress));
    if (clamped > targetProgressRef.current) {
      targetProgressRef.current = clamped;
    }
  }, [progress]);

  const radius = 115;
  const circumference = 2 * Math.PI * radius; // ~722.57
  const arcLength = circumference * (GAUGE_SWEEP_DEG / 360); // ~521.85
  const arcDashArray = `${arcLength.toFixed(2)} ${circumference.toFixed(2)}`;

  // Genuine Asset-Driven Damped Needle & Readout Sweep Loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const applyVisualState = (pct: number) => {
      const clamped = Math.max(0, Math.min(100, pct));
      const needleDeg = GAUGE_MIN_DEG + (clamped / 100) * GAUGE_SWEEP_DEG;

      if (needleGroupRef.current) {
        needleGroupRef.current.setAttribute('transform', `rotate(${needleDeg.toFixed(2)} 140 140)`);
        needleGroupRef.current.setAttribute('data-needle-deg', needleDeg.toFixed(1));
      }
      if (progressArcRef.current) {
        const dashOffset = arcLength - arcLength * (clamped / 100);
        progressArcRef.current.style.strokeDashoffset = dashOffset.toFixed(2);
        progressArcRef.current.style.opacity = clamped > 0.4 ? '1' : '0';
      }
      if (bottomBarRef.current) {
        bottomBarRef.current.style.width = `${clamped.toFixed(1)}%`;
      }

      const nextInt = Math.floor(clamped + 0.001);
      if (nextInt !== lastDisplayIntRef.current) {
        lastDisplayIntRef.current = nextInt;
        setDisplayCount(nextInt);
      }
    };

    const completeBoot = () => {
      if (isFinishedRef.current) return;
      isFinishedRef.current = true;

      if (!audioStartedRef.current) {
        audioStartedRef.current = true;
        soundEngine.throttle(0.85);
        window.setTimeout(() => soundEngine.throttle(0.15), 350);
      }

      holdTimerRef.current = window.setTimeout(() => {
        setIsExiting(true);
        onCompleteRef.current();
      }, NEEDLE_SETTLE_HOLD_MS);
    };

    const tick = (now: number) => {
      if (isFinishedRef.current) return;

      const dtSec = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      const target = targetProgressRef.current;
      const current = renderedProgressRef.current;

      // Never advance needle ahead of actual settled loading progress
      if (prefersReducedMotion) {
        renderedProgressRef.current = target;
      } else {
        const diff = target - current;
        if (diff > 0.03) {
          // Deliberate, weighty mechanical sweep (~64%/s max slew, ~2.2s full dial visibility on fast loads)
          const easedStep = diff * (1 - Math.exp(-4.5 * dtSec));
          const maxFrameStep = 64 * dtSec;
          const minCrawl = Math.min(diff, 14 * dtSec);
          const step = Math.min(diff, maxFrameStep, Math.max(minCrawl, easedStep));
          renderedProgressRef.current = Math.min(target, current + step);
        } else {
          renderedProgressRef.current = target;
        }
      }

      applyVisualState(renderedProgressRef.current);

      if (target >= 100 && Math.abs(100 - renderedProgressRef.current) < 0.08) {
        renderedProgressRef.current = 100;
        applyVisualState(100);
        completeBoot();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    applyVisualState(renderedProgressRef.current);
    rafId = requestAnimationFrame(tick);

    // Emergency timeout guard if network completely hangs offline past individual frame timeouts
    const failsafeTimer = window.setTimeout(() => {
      if (!isFinishedRef.current) {
        targetProgressRef.current = 100;
        renderedProgressRef.current = 100;
        applyVisualState(100);
        completeBoot();
      }
    }, EMERGENCY_STALL_TIMEOUT_MS);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(failsafeTimer);
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, [arcLength]);

  // Allow user fast-forward once Priority 1 initial anchor frame is decoded & painted
  const handleSkip = () => {
    if (!isInitialFrameReady || isFinishedRef.current) return;
    isFinishedRef.current = true;
    setIsExiting(true);
    onCompleteRef.current();
  };

  return (
    <motion.div
      key="modern-bike-preloader"
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        scale: 1.05,
        filter: 'blur(16px)',
        transition: { duration: 0.85, ease: [0.16, 1, 0.3, 1] },
      }}
      onClick={handleSkip}
      className="modern-bike-preloader"
      data-progress={displayCount}
      data-ready={isInitialFrameReady ? 'true' : 'false'}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        backgroundColor: '#050505',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 'clamp(1.25rem, 4vw, 3rem)',
        cursor: isInitialFrameReady ? 'pointer' : 'progress',
        overflow: 'hidden',
        userSelect: 'none',
        pointerEvents: isExiting ? 'none' : 'auto',
      }}
    >
      {/* Background radial studio spotlight */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 'min(90vw, 750px)',
          height: 'min(90vw, 750px)',
          background: 'radial-gradient(circle, rgba(255, 90, 31, 0.05) 0%, transparent 65%)',
          pointerEvents: 'none',
        }}
      />

      {/* Subtle fine geometric horizon grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, 0.02) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.02) 1px, transparent 1px)
          `,
          backgroundSize: '30px 30px',
          pointerEvents: 'none',
        }}
      />

      {/* Top Header Row */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          maxWidth: '1200px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          paddingBottom: '1.15rem',
        }}
      >
        {/* Brand identity */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M2 3L12 19L22 3H17.5L12 12.5L6.5 3H2Z" fill="#FFFFFF" />
            <path d="M8 21H16" stroke="#FF5A1F" strokeWidth="2.5" />
          </svg>
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.25rem',
              letterSpacing: '0.12em',
              color: '#FFFFFF',
            }}
          >
            YAMAHA MT<span style={{ color: '#FF5A1F' }}>—</span>15
          </span>
          <span
            className="micro-label preloader-cockpit-tag"
            style={{ color: '#666666', borderLeft: '1px solid rgba(255, 255, 255, 0.15)', paddingLeft: '0.75rem' }}
          >
            TFT DIGITAL COCKPIT
          </span>
        </div>

        {/* Genuine Frame Buffer Status (Failed reported separately without breaking telemetry) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {failedFrames > 0 && (
            <span className="micro-label" style={{ color: '#FF5A1F', fontSize: '0.62rem' }}>
              DEGRADED: {failedFrames}
            </span>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="dot-record" />
            <span className="micro-label" style={{ color: '#888888' }}>
              HERO STREAM [{loadedFrames} / {totalFrames}]
            </span>
          </div>
        </div>
      </div>

      {/* Centerpiece: Analog-Digital Motorcycle Speedometer 0 to 100 Gauge */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          margin: 'auto 0',
        }}
      >
        {/* Main Gauge Dial Container */}
        <div
          style={{
            position: 'relative',
            width: 'clamp(280px, 42vw, 380px)',
            height: 'clamp(280px, 42vw, 380px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Layer 1: Circular 260-degree SVG Speedometer Track & Tick Marks */}
          <svg
            viewBox="0 0 280 280"
            style={{
              position: 'relative',
              zIndex: 2,
              width: '100%',
              height: '100%',
              transform: 'rotate(140deg)', // Starts 260-deg arc at bottom-left (140 deg screen)
              overflow: 'visible',
            }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="meterGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#444444" />
                <stop offset="50%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#FF5A1F" />
              </linearGradient>
              <filter id="orangeGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Background Arc Track */}
            <circle
              cx="140"
              cy="140"
              r={radius}
              fill="none"
              stroke="#141414"
              strokeWidth="6"
              strokeDasharray={arcDashArray}
              strokeDashoffset="0"
              strokeLinecap="round"
            />

            {/* 27 Outer Tick Marks */}
            {Array.from({ length: 27 }).map((_, i) => {
              const angle = 140 + i * (GAUGE_SWEEP_DEG / 26);
              const rad = (angle * Math.PI) / 180;
              const isMajor = i % 5 === 0 || i === 13 || i === 26;
              const innerR = isMajor ? 125.5 : 128.5;
              const x1 = 140 + innerR * Math.cos(rad);
              const y1 = 140 + innerR * Math.sin(rad);
              const x2 = 140 + 135 * Math.cos(rad);
              const y2 = 140 + 135 * Math.sin(rad);
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={i <= (displayCount / 100) * 26 ? (i > 20 ? '#FF5A1F' : '#888888') : '#242424'}
                  strokeWidth={isMajor ? 2 : 1}
                  transform="rotate(-140 140 140)"
                />
              );
            })}

            {/* Active Progress Arc (Updated directly at 60fps via ref alongside needle) */}
            <circle
              ref={progressArcRef}
              cx="140"
              cy="140"
              r={radius}
              fill="none"
              stroke="url(#meterGradient)"
              strokeWidth="7"
              strokeDasharray={arcDashArray}
              strokeDashoffset={arcLength}
              strokeLinecap="round"
              filter={displayCount > 80 ? 'url(#orangeGlow)' : 'none'}
              style={{ opacity: 0 }}
            />
          </svg>

          {/* Layer 1.5: Brushed Dark Cluster Face, Inner Sub-Ticks, Numerals & Classic Static Sub-Speedometer Above Pivot */}
          <svg
            viewBox="0 0 280 280"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 1,
            }}
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="dialFaceBg" cx="50%" cy="40%" r="60%">
                <stop offset="0%" stopColor="#121419" />
                <stop offset="65%" stopColor="#090A0D" />
                <stop offset="100%" stopColor="#050507" />
              </radialGradient>
              <radialGradient id="subDialBg" cx="50%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#15181E" />
                <stop offset="75%" stopColor="#090A0D" />
                <stop offset="100%" stopColor="#040506" />
              </radialGradient>
              <linearGradient id="subBezelMetal" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgba(255, 255, 255, 0.24)" />
                <stop offset="50%" stopColor="rgba(120, 125, 135, 0.12)" />
                <stop offset="100%" stopColor="rgba(255, 255, 255, 0.06)" />
              </linearGradient>
            </defs>

            {/* Recessed dark anodized tachometer faceplate */}
            <circle
              cx="140"
              cy="140"
              r="107"
              fill="url(#dialFaceBg)"
              stroke="rgba(255, 255, 255, 0.07)"
              strokeWidth="0.9"
            />
            <circle
              cx="140"
              cy="140"
              r="76"
              fill="none"
              stroke="rgba(255, 255, 255, 0.04)"
              strokeWidth="0.7"
              strokeDasharray="2 4"
            />

            {/* Dense inner micro-graduation ring (53 fine hairlines across 260-deg arc) */}
            {Array.from({ length: 53 }).map((_, i) => {
              const angle = 140 + i * (GAUGE_SWEEP_DEG / 52);
              const rad = (angle * Math.PI) / 180;
              const isStep = i % 4 === 0;
              const rIn = isStep ? 79.5 : 81.8;
              const rOut = 84.5;
              return (
                <line
                  key={`sub-${i}`}
                  x1={140 + rIn * Math.cos(rad)}
                  y1={140 + rIn * Math.sin(rad)}
                  x2={140 + rOut * Math.cos(rad)}
                  y2={140 + rOut * Math.sin(rad)}
                  stroke={i >= 42 ? 'rgba(255, 90, 31, 0.48)' : isStep ? 'rgba(255, 255, 255, 0.26)' : 'rgba(255, 255, 255, 0.09)'}
                  strokeWidth={isStep ? 1 : 0.6}
                />
              );
            })}

            {/* Speed / readiness numerals along inner perimeter */}
            {[0, 20, 40, 60, 80, 100].map((val) => {
              const angle = 140 + (val / 100) * GAUGE_SWEEP_DEG;
              const rad = (angle * Math.PI) / 180;
              const tx = 140 + 96 * Math.cos(rad);
              const ty = 140 + 96 * Math.sin(rad);
              const isLit = displayCount >= val;
              const isRedzone = val >= 80;
              return (
                <text
                  key={`num-${val}`}
                  x={tx}
                  y={ty}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={
                    isRedzone
                      ? isLit
                        ? '#FF5A1F'
                        : 'rgba(255, 90, 31, 0.45)'
                      : isLit
                      ? 'rgba(255, 255, 255, 0.85)'
                      : 'rgba(255, 255, 255, 0.26)'
                  }
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '7.2px',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                  }}
                >
                  {val.toString().padStart(2, '0')}
                </text>
              );
            })}

            {/* Lateral brushed datum brackets flanking main pivot hub */}
            <path
              d="M 116 140 A 24 24 0 0 1 124 122 M 164 140 A 24 24 0 0 0 156 122"
              fill="none"
              stroke="rgba(255, 255, 255, 0.14)"
              strokeWidth="0.9"
            />
            <line x1="94" y1="140" x2="112" y2="140" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.8" />
            <line x1="168" y1="140" x2="186" y2="140" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.8" />

            {/* CLASSIC PULSAR-STYLE SMALL STATIC INSET SPEEDOMETER ABOVE CENTER PIVOT */}
            <g transform="translate(140, 82)">
              {/* Outer machined bezel collar */}
              <circle r="31.5" fill="#07080A" stroke="url(#subBezelMetal)" strokeWidth="1.2" />
              <circle r="28.5" fill="url(#subDialBg)" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.7" />

              {/* Inner mini 240-deg track ring */}
              <circle
                r="22.5"
                fill="none"
                stroke="rgba(255, 255, 255, 0.08)"
                strokeWidth="2.2"
                strokeDasharray="94.2 141.4"
                transform="rotate(150)"
                strokeLinecap="round"
              />

              {/* Redzone accent arc segment at upper-right of mini-gauge */}
              <circle
                r="22.5"
                fill="none"
                stroke="rgba(255, 90, 31, 0.68)"
                strokeWidth="2.2"
                strokeDasharray="24 141.4"
                transform="rotate(330)"
                strokeLinecap="round"
              />

              {/* 13 radial ticks inside mini static dial */}
              {Array.from({ length: 13 }).map((_, idx) => {
                const a = 150 + idx * (240 / 12);
                const r = (a * Math.PI) / 180;
                const major = idx % 3 === 0;
                const inR = major ? 17.5 : 19;
                const outR = 21.5;
                return (
                  <line
                    key={`mini-t-${idx}`}
                    x1={inR * Math.cos(r)}
                    y1={inR * Math.sin(r)}
                    x2={outR * Math.cos(r)}
                    y2={outR * Math.sin(r)}
                    stroke={idx >= 9 ? '#FF5A1F' : major ? 'rgba(255,255,255,0.62)' : 'rgba(255,255,255,0.22)'}
                    strokeWidth={major ? 1 : 0.6}
                  />
                );
              })}

              {/* Static miniature instrument pointer & pivot inside sub-dial */}
              <g transform="rotate(42)">
                <polygon points="0,-19 -1.5,4 1.5,4" fill="#E5E7EB" />
                <polygon points="0,-19 -0.8,-7 0.8,-7" fill="#FF5A1F" />
              </g>
              <circle r="3.4" fill="#181A1F" stroke="rgba(255, 255, 255, 0.3)" strokeWidth="0.7" />
              <circle r="1.2" fill="#FF5A1F" />

              {/* Sub-dial micro typography */}
              <text
                y="10.2"
                textAnchor="middle"
                fill="rgba(255, 255, 255, 0.58)"
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '3.6px',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                }}
              >
                VVA TACHO
              </text>
              <text
                y="15.2"
                textAnchor="middle"
                fill="#FF5A1F"
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '3.2px',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                }}
              >
                10K RPM
              </text>
            </g>
          </svg>

          {/* Layer 2: Digital TFT Percentage Readout in Open Lower Cutaway Sector */}
          <div
            style={{
              position: 'absolute',
              top: '55%',
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              zIndex: 3,
              pointerEvents: 'none',
            }}
          >
            {/* Top Micro Label */}
            <span
              className="micro-label"
              style={{
                fontSize: '0.56rem',
                letterSpacing: '0.2em',
                color: '#888888',
                marginBottom: '0.12rem',
                whiteSpace: 'nowrap',
              }}
            >
              DIGITAL SPEED // VVA
            </span>

            {/* Crisp Tabular 0 to 100 Counter */}
            <div style={{ display: 'flex', alignItems: 'baseline', lineHeight: 0.86 }}>
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(2.9rem, 6.2vw, 4.35rem)',
                  color: displayCount === 100 ? '#FFFFFF' : '#F1F1F1',
                  letterSpacing: '0.02em',
                  fontVariantNumeric: 'tabular-nums',
                  textShadow: displayCount > 85 ? '0 0 28px rgba(255, 90, 31, 0.4)' : 'none',
                }}
              >
                {displayCount.toString().padStart(2, '0')}
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 'clamp(0.8rem, 1.55vw, 1.15rem)',
                  color: '#FF5A1F',
                  fontWeight: 700,
                  marginLeft: '0.2rem',
                }}
              >
                %
              </span>
            </div>

            {/* Gear & Mode Pill (Authentic Modern Bike Cockpit) */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginTop: '0.32rem',
                padding: '0.18rem 0.58rem',
                borderRadius: '999px',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                backgroundColor: 'rgba(14, 14, 14, 0.85)',
                whiteSpace: 'nowrap',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.6rem',
                  fontWeight: 700,
                  color: displayCount === 100 ? '#FF5A1F' : '#00E676',
                }}
              >
                GEAR {displayCount < 60 ? 'N' : '1'}
              </span>
              <span style={{ color: '#333333' }}>|</span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.56rem',
                  letterSpacing: '0.14em',
                  color: '#888888',
                }}
              >
                155CC VVA
              </span>
            </div>
          </div>

          {/* Layer 3: Precision Mechanical Speedometer Needle + Machined Pivot Hub (Exact 140,140 Origin) */}
          <svg
            viewBox="0 0 280 280"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              overflow: 'visible',
              pointerEvents: 'none',
              zIndex: 4,
            }}
            aria-hidden="true"
          >
            <defs>
              {/* Faceted brushed-steel longitudinal bevels */}
              <linearGradient id="needleSteelLeft" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#7C818B" />
                <stop offset="100%" stopColor="#F4F6F9" />
              </linearGradient>
              <linearGradient id="needleSteelRight" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#C8CDD6" />
                <stop offset="100%" stopColor="#2B2F36" />
              </linearGradient>
              {/* Subtle metallic orange pointer highlight */}
              <linearGradient id="needleOrangeTip" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.2" />
                <stop offset="55%" stopColor="#FF5A1F" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#FF8E63" stopOpacity="1" />
              </linearGradient>
              {/* Machined dark gunmetal center pivot radial metallic gradient */}
              <radialGradient id="pivotHubMetal" cx="36%" cy="32%" r="68%">
                <stop offset="0%" stopColor="#656A75" />
                <stop offset="42%" stopColor="#21242A" />
                <stop offset="84%" stopColor="#0D0E11" />
                <stop offset="100%" stopColor="#3E424B" />
              </radialGradient>
              <filter id="needlePhysicalShadow" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" floodColor="#000000" floodOpacity="0.88" />
                <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#FF5A1F" floodOpacity="0.22" />
              </filter>
            </defs>

            {/* Rotating Needle Body — rotates strictly around dial center pivot (140, 140) */}
            <g
              ref={needleGroupRef}
              className="speedometer-needle-group"
              transform={`rotate(${GAUGE_MIN_DEG} 140 140)`}
              data-needle-deg={GAUGE_MIN_DEG.toFixed(1)}
              filter="url(#needlePhysicalShadow)"
            >
              {/* Mechanical counterweight tail behind center pivot */}
              <polygon
                points="136.4,140 143.6,140 145,163 135,163"
                fill="#181A1F"
                stroke="rgba(255, 255, 255, 0.14)"
                strokeWidth="0.6"
              />
              {/* Faceted brushed-steel tapered blade (thicker base at y=140, razor point at y=28) */}
              <polygon points="140,28 136.5,140 140,140" fill="url(#needleSteelLeft)" />
              <polygon points="140,28 143.5,140 140,140" fill="url(#needleSteelRight)" />
              {/* Orange race accent tip & ultra-fine glowing spine */}
              <polygon points="140,26 138.8,74 141.2,74" fill="url(#needleOrangeTip)" />
              <line
                x1="140"
                y1="74"
                x2="140"
                y2="128"
                stroke="#FF5A1F"
                strokeWidth="0.7"
                strokeOpacity="0.55"
              />
            </g>

            {/* Fixed Machined Mechanical Center Pivot Collar at (140, 140) */}
            <circle cx="140" cy="140" r="14.5" fill="#09090B" stroke="rgba(255, 255, 255, 0.16)" strokeWidth="1" />
            <circle cx="140" cy="140" r="11.2" fill="url(#pivotHubMetal)" stroke="rgba(255, 255, 255, 0.24)" strokeWidth="0.75" />
            <circle cx="140" cy="140" r="4.6" fill="#121317" stroke="rgba(255, 90, 31, 0.6)" strokeWidth="0.9" />
            <circle cx="140" cy="140" r="2" fill="#FF5A1F" />
          </svg>
        </div>

        {/* Truthful Loading Phase Telemetry */}
        <div
          style={{
            marginTop: '1.85rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.45rem',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.75rem',
              letterSpacing: '0.2em',
              color: displayCount === 100 ? '#FF5A1F' : '#D4D4D4',
              textTransform: 'uppercase',
              fontWeight: 600,
              transition: 'color 0.25s ease',
            }}
          >
            {phase}
          </div>
          <span
            className="micro-label"
            style={{ fontSize: '0.6rem', color: '#555555', letterSpacing: '0.15em' }}
          >
            {displayCount === 100
              ? 'ACCESS GRANTED // LAUNCHING REVEAL...'
              : isInitialFrameReady
              ? 'CLICK ANYWHERE TO ENTER EARLY // STREAMING ASSETS...'
              : 'SYSTEM TELEMETRY SYNCHRONIZING...'}
          </span>
        </div>
      </div>

      {/* Bottom Horizontal Modern Progress Track & Technical Specs */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          maxWidth: '1200px',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          paddingTop: '1.15rem',
        }}
      >
        {/* Sleek Horizontal Bar (Ref updated at 60fps cleanly) */}
        <div
          style={{
            width: '100%',
            height: '2px',
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            ref={bottomBarRef}
            style={{
              height: '100%',
              width: '0%',
              backgroundColor: '#FF5A1F',
              boxShadow: '0 0 12px #FF5A1F',
            }}
          />
        </div>

        {/* Micro Specs Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div className="micro-label" style={{ color: '#666666' }}>
            DELTABOX RACING PLATFORM // ASSIST & SLIPPER CLUTCH
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span className="micro-label" style={{ color: '#888888' }}>
              READINESS: {displayCount}%
            </span>
            <span className="micro-label" style={{ color: '#FF5A1F' }}>
              DARK SIDE OF JAPAN // 2026
            </span>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 600px) {
          .preloader-cockpit-tag {
            display: none !important;
          }
        }
      `}</style>
    </motion.div>
  );
};
