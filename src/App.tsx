import { useState, useCallback, useEffect, useRef, lazy, Suspense } from 'react';
import { AnimatePresence } from 'framer-motion';
import Lenis from 'lenis';
import { Navbar } from './components/Navbar';
import { CinematicHero } from './components/CinematicHero';
import { MachineManifesto } from './components/MachineManifesto';
import { GenesisRaceExperience } from './components/GenesisRaceExperience';
import { MotorcycleDetailShowcase } from './components/MotorcycleDetailShowcase';
import { MachineDetails } from './components/MachineDetails';
import { UnbreakableCinematicExperience } from './components/UnbreakableCinematicExperience';
import { MT15Configurator } from './components/MT15Configurator';
import { FinalHero } from './components/FinalHero';
import { ModernBikePreloader } from './components/ModernBikePreloader';
import { getLenis } from './utils/lenis';
import type { HeroBootProgress } from './types/loading';
import './App.css';

// Code-split modal so it loads on demand without blocking initial paint
const ReservationModal = lazy(() =>
  import('./components/ReservationModal').then((m) => ({ default: m.ReservationModal }))
);

const TOTAL_FRAMES = 167;

const INITIAL_BOOT_STATE: HeroBootProgress = {
  progress: 0,
  phase: 'INITIALIZING SYSTEM',
  bootSettled: 0,
  bootTotal: 13,
  loadedFrames: 0,
  failedFrames: 0,
  totalFrames: TOTAL_FRAMES,
  isInitialFrameReady: false,
};

export function App() {
  const [isReserveOpen, setIsReserveOpen] = useState(false);
  const [bootState, setBootState] = useState<HeroBootProgress>(INITIAL_BOOT_STATE);
  const [isPreloaderDismissed, setIsPreloaderDismissed] = useState(false);
  const preloaderDismissedRef = useRef(false);

  useEffect(() => {
    preloaderDismissedRef.current = isPreloaderDismissed;
  }, [isPreloaderDismissed]);

  // Global High-Performance Smooth Scroll Engine (Single Lenis Instance)
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const lenis = new Lenis({
      duration: prefersReducedMotion ? 0 : 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: !prefersReducedMotion,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.5,
    });

    if (!preloaderDismissedRef.current) {
      lenis.stop();
    }

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    window.__lenis = lenis;

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      delete window.__lenis;
    };
  }, []);

  // Lock smooth scroll while modal or boot preloader is active
  useEffect(() => {
    const lenis = getLenis();
    if (!lenis) return;
    if (isReserveOpen || !isPreloaderDismissed) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [isReserveOpen, isPreloaderDismissed]);

  // Single monotonic source of truth for Hero Priority 1 + 2 readiness
  const handleBootProgress = useCallback((incoming: HeroBootProgress) => {
    if (preloaderDismissedRef.current) return;
    setBootState((prev) => {
      const clampedProgress = Math.max(prev.progress, Math.min(100, incoming.progress));
      const nextLoaded = Math.max(prev.loadedFrames, incoming.loadedFrames);
      const nextFailed = Math.max(prev.failedFrames, incoming.failedFrames);
      const nextSettled = Math.max(prev.bootSettled, incoming.bootSettled);
      const nextReady = prev.isInitialFrameReady || incoming.isInitialFrameReady;

      if (
        clampedProgress === prev.progress &&
        incoming.phase === prev.phase &&
        nextLoaded === prev.loadedFrames &&
        nextFailed === prev.failedFrames &&
        nextSettled === prev.bootSettled &&
        nextReady === prev.isInitialFrameReady
      ) {
        return prev;
      }

      return {
        progress: clampedProgress,
        phase: clampedProgress >= 100 ? 'EXPERIENCE READY' : incoming.phase,
        bootSettled: nextSettled,
        bootTotal: incoming.bootTotal,
        loadedFrames: nextLoaded,
        failedFrames: nextFailed,
        totalFrames: incoming.totalFrames,
        isInitialFrameReady: nextReady,
      };
    });
  }, []);

  const handlePreloaderComplete = useCallback(() => {
    setIsPreloaderDismissed(true);
  }, []);

  return (
    <div className="vanta-experience">
      {/* Modern Motorcycle Digital 0 to 100 TFT Preloader with Real Priority Asset Sync */}
      <AnimatePresence>
        {!isPreloaderDismissed && (
          <ModernBikePreloader
            key="bike-preloader"
            progress={bootState.progress}
            phase={bootState.phase}
            totalFrames={bootState.totalFrames}
            loadedFrames={bootState.loadedFrames}
            failedFrames={bootState.failedFrames}
            isInitialFrameReady={bootState.isInitialFrameReady}
            onComplete={handlePreloaderComplete}
          />
        )}
      </AnimatePresence>

      {/* Top Floating Luxury Navbar */}
      <Navbar
        isPreloaderDismissed={isPreloaderDismissed}
        onOpenReserve={() => setIsReserveOpen(true)}
      />

      {/* Main Experience Flow */}
      <main>
        {/* SECTION 01 — THE REVEAL: Pinned Canvas Scrubbing through 167 frames */}
        <CinematicHero
          onBootProgress={handleBootProgress}
          isPreloaderDismissed={isPreloaderDismissed}
        />

        {/* SECTION 02 — THE MACHINE: Editorial Manifesto */}
        <MachineManifesto />

        {/* SECTION 02.1 — THE GENESIS: Cinematic MT-15 Scroll Experience */}
        <GenesisRaceExperience />

        {/* SECTION 03 — DETAIL: Cinematic Horizontal Motorcycle-Detail Showcase */}
        <MotorcycleDetailShowcase />

        {/* SECTION 04 — DETAILS: Aggressive Anatomy & Feature Breakdown */}
        <MachineDetails />

        {/* SECTION 04.1 — UNBREAKABLE: Cinematic Scroll-Driven Night Riding Story */}
        <UnbreakableCinematicExperience />

        {/* SECTION 05 — MAKE IT YOURS: Interactive 3D & Studio Colour Configurator */}
        <MT15Configurator />

        {/* SECTION 06 — FINAL HERO: Typographic Closer & Epilogue */}
        <FinalHero onOpenReserve={() => setIsReserveOpen(true)} />
      </main>

      {/* VIP Allocation Acquisition Modal (Lazy Loaded with Suspense) */}
      <Suspense fallback={null}>
        {isReserveOpen && (
          <ReservationModal
            isOpen={isReserveOpen}
            onClose={() => setIsReserveOpen(false)}
          />
        )}
      </Suspense>
    </div>
  );
}

export default App;
