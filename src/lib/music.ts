import { getAudioContext, unlockAudio } from "@/lib/sounds";

const MUSIC_KEY = "pubquiz-music";

let master: GainNode | null = null;
let musicMuted = false;
let playing = false;
let loopTimer: number | null = null;
let nextBarTime = 0;
let barIndex = 0;

const BPM = 118;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;

type Chord = {
  bass: number;
  fifth: number;
  tones: number[];
};

const PROGRESSION: Chord[] = [
  { bass: 174.61, fifth: 261.63, tones: [349.23, 440.0, 523.25, 659.25] },
  { bass: 196.0, fifth: 293.66, tones: [392.0, 493.88, 587.33, 698.46] },
  { bass: 164.81, fifth: 246.94, tones: [329.63, 392.0, 493.88, 587.33] },
  { bass: 220.0, fifth: 329.63, tones: [440.0, 554.37, 659.25, 783.99] },
  { bass: 146.83, fifth: 220.0, tones: [293.66, 349.23, 440.0, 523.25] },
  { bass: 196.0, fifth: 293.66, tones: [392.0, 493.88, 587.33, 659.25] },
  { bass: 130.81, fifth: 196.0, tones: [261.63, 329.63, 392.0, 493.88] },
  { bass: 130.81, fifth: 196.0, tones: [261.63, 329.63, 392.0, 493.88] },
];

function midiGain() {
  const context = getAudioContext();
  if (!context) return null;
  if (!master) {
    master = context.createGain();
    master.gain.value = musicMuted ? 0 : 0.18;
    master.connect(context.destination);
  }
  return master;
}

function pluck(frequency: number, time: number, duration: number, gainValue: number, type: OscillatorType) {
  const context = getAudioContext();
  const output = midiGain();
  if (!context || !output) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, time);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(gainValue, time + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  oscillator.connect(gain);
  gain.connect(output);
  oscillator.start(time);
  oscillator.stop(time + duration + 0.03);
}

function noise(time: number, duration: number, gainValue: number, highpass: number) {
  const context = getAudioContext();
  const output = midiGain();
  if (!context || !output) return;
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * duration), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = "highpass";
  filter.frequency.value = highpass;
  gain.gain.setValueAtTime(gainValue, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(output);
  source.start(time);
  source.stop(time + duration);
}

function scheduleBar(start: number, chord: Chord) {
  pluck(chord.bass, start, BEAT * 0.9, 0.55, "sine");
  pluck(chord.fifth, start + BEAT * 1.5, BEAT * 0.7, 0.38, "sine");
  pluck(chord.bass, start + BEAT * 2, BEAT * 0.9, 0.5, "sine");
  pluck(chord.fifth, start + BEAT * 3.5, BEAT * 0.7, 0.34, "sine");

  const comp = [0.5, 1.5, 2.5, 3.0];
  for (const offset of comp) {
    for (const tone of chord.tones) {
      pluck(tone, start + BEAT * offset, BEAT * 0.55, 0.07, "triangle");
    }
  }

  for (let step = 0; step < 8; step += 1) {
    noise(start + step * (BEAT / 2), 0.05, step % 2 === 0 ? 0.045 : 0.028, 4000);
  }
  noise(start + BEAT, 0.04, 0.05, 1800);
  noise(start + BEAT * 3, 0.04, 0.05, 1800);
}

function tick() {
  const context = getAudioContext();
  if (!playing || !context) return;
  while (nextBarTime < context.currentTime + 0.35) {
    scheduleBar(nextBarTime, PROGRESSION[barIndex % PROGRESSION.length]);
    nextBarTime += BAR;
    barIndex += 1;
  }
  loopTimer = window.setTimeout(tick, 80);
}

export function isMusicMuted() {
  return musicMuted;
}

export function loadMusicPreference() {
  if (typeof window === "undefined") return false;
  musicMuted = localStorage.getItem(MUSIC_KEY) === "off";
  return musicMuted;
}

export function setMusicMuted(value: boolean) {
  musicMuted = value;
  if (typeof window !== "undefined") {
    localStorage.setItem(MUSIC_KEY, value ? "off" : "on");
  }
  if (master) master.gain.value = value ? 0 : 0.18;
  if (!value) void startLoungeMusic();
}

export async function startLoungeMusic() {
  loadMusicPreference();
  await unlockAudio();
  const context = getAudioContext();
  if (!context || musicMuted) return;
  if (context.state === "suspended") await context.resume();
  midiGain();
  if (playing) return;
  playing = true;
  nextBarTime = context.currentTime + 0.05;
  tick();
}

export function stopLoungeMusic() {
  playing = false;
  if (loopTimer) {
    window.clearTimeout(loopTimer);
    loopTimer = null;
  }
}
