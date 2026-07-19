type SoundName =
  | "jump"
  | "land"
  | "collect"
  | "splash"
  | "checkpoint"
  | "complete"
  | "ui"
  | "fish";

const NOTES: Record<SoundName, [number, number, OscillatorType]> = {
  jump: [340, 0.09, "sine"],
  land: [180, 0.08, "triangle"],
  collect: [820, 0.12, "sine"],
  splash: [110, 0.22, "sine"],
  checkpoint: [620, 0.2, "triangle"],
  complete: [520, 0.45, "sine"],
  ui: [410, 0.06, "sine"],
  fish: [150, 0.18, "sawtooth"],
};

export class AudioManager {
  private context: AudioContext | null = null;
  private muted: boolean;

  constructor(muted: boolean) {
    this.muted = muted;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  unlock() {
    if (this.muted) return;
    this.context ??= new AudioContext();
    if (this.context.state === "suspended") void this.context.resume();
  }

  play(name: SoundName) {
    if (this.muted) return;
    this.unlock();
    const context = this.context;
    if (!context) return;

    const [frequency, duration, type] = NOTES[name];
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    if (name === "jump") {
      oscillator.frequency.exponentialRampToValueAtTime(
        frequency * 1.5,
        context.currentTime + duration,
      );
    }
    if (name === "splash") {
      oscillator.frequency.exponentialRampToValueAtTime(
        60,
        context.currentTime + duration,
      );
    }
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      context.currentTime + duration,
    );
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration + 0.02);

    if (name === "complete") {
      window.setTimeout(() => this.tone(660, 0.3), 120);
      window.setTimeout(() => this.tone(880, 0.38), 260);
    }
  }

  private tone(frequency: number, duration: number) {
    if (this.muted || !this.context) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.08, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      this.context.currentTime + duration,
    );
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start();
    oscillator.stop(this.context.currentTime + duration);
  }
}
