// Plays pre-recorded voice lines and reports a smoothed loudness level.
// Mute takes effect immediately (the element is paused and muted).
export class VoicePlayer {
  private audio = new Audio();
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private buf: Uint8Array<ArrayBuffer> | null = null;
  private raf = 0;
  private muted = false;
  onLevel?: (v: number) => void;

  constructor() {
    this.audio.preload = 'auto';
  }

  private wire() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      const src = this.ctx.createMediaElementSource(this.audio);
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 512;
      src.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.buf = new Uint8Array(new ArrayBuffer(this.analyser.fftSize));
    } catch {
      this.ctx = null;
    }
  }

  private meter = () => {
    this.raf = requestAnimationFrame(this.meter);
    if (!this.analyser || !this.buf) {
      this.onLevel?.(this.audio.paused ? 0 : 0.35 + 0.25 * Math.sin(performance.now() / 120));
      return;
    }
    this.analyser.getByteTimeDomainData(this.buf);
    let sum = 0;
    for (let i = 0; i < this.buf.length; i++) { const v = (this.buf[i] - 128) / 128; sum += v * v; }
    this.onLevel?.(Math.min(1, Math.sqrt(sum / this.buf.length) * 5));
  };

  preload(src: string) { const a = new Audio(); a.preload = 'auto'; a.src = src; }

  /** Resolves when the line ends, is stopped, or is muted. */
  play(src: string, signal: AbortSignal): Promise<void> {
    this.stop();
    if (this.muted) return Promise.resolve();
    this.wire();
    this.ctx?.resume().catch(() => {});
    this.audio.src = src;
    this.audio.muted = false;
    return new Promise((res) => {
      const done = () => {
        this.audio.removeEventListener('ended', done);
        this.audio.removeEventListener('error', done);
        this.audio.removeEventListener('pause', done);
        cancelAnimationFrame(this.raf);
        this.onLevel?.(0);
        res();
      };
      this.audio.addEventListener('ended', done);
      this.audio.addEventListener('error', done);
      this.audio.addEventListener('pause', done);
      signal.addEventListener('abort', () => this.stop(), { once: true });
      this.audio.play().then(() => { this.raf = requestAnimationFrame(this.meter); }).catch(done);
    });
  }

  stop() {
    if (!this.audio.paused) this.audio.pause();
    cancelAnimationFrame(this.raf);
    this.onLevel?.(0);
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.audio.muted = m;
    if (m) this.stop();
  }

  dispose() {
    this.stop();
    this.audio.removeAttribute('src');
    this.ctx?.close().catch(() => {});
  }
}
