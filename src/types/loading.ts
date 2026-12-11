export type LoadingPhase =
  | 'INITIALIZING SYSTEM'
  | 'LOADING HERO FRAMES'
  | 'DECODING VISUAL ASSETS'
  | 'PREPARING EXPERIENCE'
  | 'EXPERIENCE READY';

export interface HeroBootProgress {
  /** Monotonic 0..100 readiness of Priority 1+2 boot assets for initial experience */
  progress: number;
  /** Human-readable phase label synced cleanly to real loading milestones */
  phase: LoadingPhase;
  /** Count of settled Priority 1+2 boot milestones (successfully decoded or failed) */
  bootSettled: number;
  /** Total Priority 1+2 boot milestones */
  bootTotal: number;
  /** Total decoded Hero frames across full 167 sequence */
  loadedFrames: number;
  /** Total failed/timed-out Hero frames reported separately */
  failedFrames: number;
  /** Total Hero sequence frames (167) */
  totalFrames: number;
  /** True once Priority 1 initial anchor frame (001) has decoded and painted */
  isInitialFrameReady: boolean;
}
