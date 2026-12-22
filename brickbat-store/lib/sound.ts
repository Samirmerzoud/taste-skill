/** Small knocks and thuds made on the spot, so there are no sound files to load. */
export class RoundSound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private last = 0;
  muted = false;

  /** Browsers only allow sound after a press, so call this from one. */
  wake(): void {
    if (this.muted) return;
    if (!this.context) {
      const Context = window.AudioContext;
      if (!Context) return;
      this.context = new Context();
      this.out = this.context.createGain();
      this.out.gain.value = 0.32;
      this.out.connect(this.context.destination);
    }
    void this.context.resume();
  }

  private knock(pitch: number, length: number, level: number, type: OscillatorType = "triangle"): void {
    const { context, out } = this;
    if (!context || !out || this.muted) return;
    const now = context.currentTime;
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.type = type;
    tone.frequency.setValueAtTime(pitch * 1.5, now);
    tone.frequency.exponentialRampToValueAtTime(pitch, now + 0.02);
    volume.gain.setValueAtTime(level, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + length);
    tone.connect(volume).connect(out);
    tone.start(now);
    tone.stop(now + length);
  }

  /** Higher bricks ring higher. */
  brick(row: number): void {
    const now = performance.now();
    if (now - this.last < 24) return;
    this.last = now;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19];
    this.knock(330 * 2 ** ((scale[8 - Math.min(8, row)] ?? 0) / 12), 0.11, 0.5);
    this.knock(1900 + Math.random() * 500, 0.022, 0.16, "square");
  }

  bat(): void {
    this.knock(150, 0.13, 0.7);
  }

  lost(): void {
    this.knock(98, 0.3, 0.5, "sine");
  }

  land(): void {
    this.knock(210 + Math.random() * 60, 0.06, 0.2);
  }

  done(): void {
    [0, 4, 7, 12].forEach((step, index) => {
      window.setTimeout(() => this.knock(392 * 2 ** (step / 12), 0.35, 0.36), index * 85);
    });
  }

  close(): void {
    void this.context?.close();
    this.context = null;
  }
}
