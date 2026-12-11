// Procedural Web Audio API Engine Sound Synthesizer
// Simulates a 155cc single-cylinder 4-stroke liquid-cooled motorcycle engine idle & throttle response

class MotorSoundEngine {
  private ctx: AudioContext | null = null;
  private isRunning: boolean = false;
  private masterGain: GainNode | null = null;
  private lowOsc: OscillatorNode | null = null;
  private midOsc: OscillatorNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private baseFreq: number = 28; // Idle frequency ~1680 RPM (28 pulses/sec)
  private targetFreq: number = 28;
  private stopTimerId: number | null = null;
  private listeners: Set<(active: boolean) => void> = new Set();

  public subscribe(fn: (active: boolean) => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify() {
    this.listeners.forEach((fn) => fn(this.isRunning));
  }

  public get active(): boolean {
    return this.isRunning;
  }

  private cleanupNodes() {
    try {
      this.lowOsc?.stop();
      this.midOsc?.stop();
      this.noiseNode?.stop();
    } catch {
      // already stopped
    }
    try {
      this.lowOsc?.disconnect();
      this.midOsc?.disconnect();
      this.noiseNode?.disconnect();
      this.filter?.disconnect();
      this.masterGain?.disconnect();
    } catch {
      // ignore disconnect errors
    }
    this.lowOsc = null;
    this.midOsc = null;
    this.noiseNode = null;
    this.filter = null;
    this.masterGain = null;
  }

  public async toggle(): Promise<boolean> {
    if (this.isRunning) {
      this.stop();
      return false;
    } else {
      await this.start();
      return true;
    }
  }

  public async start(): Promise<void> {
    // Cancel pending fade-out teardown so rapid toggle never kills fresh oscillators
    if (this.stopTimerId !== null) {
      window.clearTimeout(this.stopTimerId);
      this.stopTimerId = null;
      this.cleanupNodes();
      this.isRunning = false;
    }
    if (this.isRunning) return;

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }

      const now = this.ctx.currentTime;

      // Master output
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.28, now + 0.4);
      this.masterGain.connect(this.ctx.destination);

      // Low rumble oscillator (fundamental cylinder pulse)
      this.lowOsc = this.ctx.createOscillator();
      this.lowOsc.type = 'sawtooth';
      this.lowOsc.frequency.setValueAtTime(this.baseFreq, now);

      // Mid mechanical overtone (valves & cam harmonics)
      this.midOsc = this.ctx.createOscillator();
      this.midOsc.type = 'triangle';
      this.midOsc.frequency.setValueAtTime(this.baseFreq * 2, now);

      // Noise generator for intake air & exhaust hiss
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * 0.12;
      }

      this.noiseNode = this.ctx.createBufferSource();
      this.noiseNode.buffer = noiseBuffer;
      this.noiseNode.loop = true;

      // Resonant Lowpass Filter (muffler & engine bay acoustics)
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.setValueAtTime(140, now);
      this.filter.Q.setValueAtTime(3.5, now);

      // Mix noise through subtle gain
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.35, now);
      this.noiseNode.connect(noiseGain);
      noiseGain.connect(this.filter);

      // Connect oscillators
      const oscGain = this.ctx.createGain();
      oscGain.gain.setValueAtTime(0.65, now);
      this.lowOsc.connect(oscGain);
      this.midOsc.connect(oscGain);
      oscGain.connect(this.filter);

      // Filter to master
      this.filter.connect(this.masterGain);

      this.lowOsc.start(now);
      this.midOsc.start(now);
      this.noiseNode.start(now);

      this.isRunning = true;
      this.notify();
    } catch (err) {
      console.warn('Audio playback not permitted or supported yet:', err);
      this.isRunning = false;
      this.notify();
    }
  }

  public stop(): void {
    if (!this.isRunning || !this.ctx || !this.masterGain) return;

    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.3);

      this.stopTimerId = window.setTimeout(() => {
        this.stopTimerId = null;
        this.cleanupNodes();
        this.isRunning = false;
        this.notify();
      }, 350);
    } catch {
      this.cleanupNodes();
      this.isRunning = false;
      this.notify();
    }
  }

  // Modulate engine pitch and throttle based on scroll activity / user interactions
  public throttle(intensity: number): void {
    if (!this.isRunning || !this.ctx || !this.lowOsc || !this.midOsc || !this.filter) return;

    const clamped = Math.max(0, Math.min(1, intensity));
    const target = this.baseFreq + clamped * 42; // Up to ~70 Hz (approx 4200 RPM)
    this.targetFreq = target;

    const now = this.ctx.currentTime;
    this.lowOsc.frequency.setTargetAtTime(this.targetFreq, now, 0.08);
    this.midOsc.frequency.setTargetAtTime(this.targetFreq * 2, now, 0.08);

    // Open up filter on throttle
    const filterCutoff = 140 + clamped * 320;
    this.filter.frequency.setTargetAtTime(filterCutoff, now, 0.08);
  }
}

export const soundEngine = new MotorSoundEngine();

