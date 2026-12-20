let ctx: AudioContext | null = null;
let muted = false;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

export function setMuted(value: boolean) {
  muted = value;
}

export function isMuted() {
  return muted;
}

export function getAudioContext() {
  return audio();
}

export async function unlockAudio() {
  const context = audio();
  if (context?.state === "suspended") {
    await context.resume();
  }
}

function tone(frequency: number, duration: number, type: OscillatorType, gainValue: number, delay = 0) {
  if (muted) return;
  const context = audio();
  if (!context) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

export const sounds = {
  join() {
    tone(660, 0.12, "triangle", 0.08);
    tone(880, 0.16, "triangle", 0.08, 0.1);
  },
  ready() {
    tone(523, 0.1, "square", 0.05);
    tone(784, 0.16, "square", 0.05, 0.08);
  },
  tick() {
    tone(920, 0.06, "square", 0.04);
  },
  go() {
    tone(523, 0.12, "sawtooth", 0.05);
    tone(659, 0.12, "sawtooth", 0.05, 0.1);
    tone(784, 0.2, "sawtooth", 0.06, 0.2);
  },
  lock() {
    tone(420, 0.08, "triangle", 0.06);
  },
  correct() {
    tone(523, 0.12, "triangle", 0.08);
    tone(659, 0.12, "triangle", 0.08, 0.1);
    tone(784, 0.22, "triangle", 0.09, 0.2);
  },
  wrong() {
    tone(220, 0.18, "sawtooth", 0.06);
    tone(165, 0.28, "sawtooth", 0.06, 0.12);
  },
  podium() {
    tone(392, 0.16, "triangle", 0.07);
    tone(523, 0.16, "triangle", 0.07, 0.14);
    tone(659, 0.16, "triangle", 0.07, 0.28);
    tone(784, 0.32, "triangle", 0.09, 0.42);
  },
};
