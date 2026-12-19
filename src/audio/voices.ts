/** Selectable turtle voices — the kid picks what their turtle sounds like. */
import { ensureAudio, getMaster, env, noiseBurst } from './audio';

export interface TurtleVoice {
  id: string;
  icon: string;
  name: string;
  speak(): void;
}

/** Per-call pitch jitter so repeated sounds don't feel robotic. */
const j = () => 0.9 + Math.random() * 0.25;

/**
 * Voice oscillator: pitch sweep f0→f1 with optional vibrato.
 * `at` is a start offset in seconds.
 */
function vox(
  type: OscillatorType,
  f0: number,
  f1: number,
  dur: number,
  peak: number,
  at = 0,
  lfoHz = 0,
  lfoAmt = 0,
): void {
  const ctx = ensureAudio();
  const m = getMaster();
  if (!m) return;
  const t0 = ctx.currentTime + at;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(1, f0), t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
  if (lfoHz > 0) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = lfoHz;
    const lg = ctx.createGain();
    lg.gain.value = lfoAmt;
    lfo.connect(lg);
    lg.connect(o.frequency);
    lfo.start(t0);
    lfo.stop(t0 + dur + 0.05);
  }
  const g = ctx.createGain();
  env(g, t0, peak, dur);
  o.connect(g);
  g.connect(m);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

export const VOICES: TurtleVoice[] = [
  {
    id: 'robot',
    icon: '🤖',
    name: 'Robot',
    // beep-beep-BOOP: cheerful ascending square arpeggio + tiny servo whirr
    speak() {
      const p = j();
      vox('square', 620 * p, 620 * p, 0.06, 0.12);
      vox('square', 830 * p, 830 * p, 0.06, 0.12, 0.08);
      vox('square', 1100 * p, 760 * p, 0.12, 0.13, 0.16, 25, 30);
      noiseBurst(0.12, 0.04, 'bandpass', 2600, 3800, 0.02);
    },
  },
  {
    id: 'kitty',
    icon: '🐱',
    name: 'Kitty',
    // mee-ooOW: rising sine then long vibrato fall + a soft second meow
    speak() {
      const p = j();
      vox('sine', 620 * p, 840 * p, 0.11, 0.2, 0, 8, 25);          // "me-"
      vox('sine', 800 * p, 340 * p, 0.26, 0.2, 0.09, 11, 55);       // "ooow"
      vox('sine', 900 * p, 620 * p, 0.12, 0.07, 0.38, 10, 35);      // trailing "mew"
    },
  },
  {
    id: 'puppy',
    icon: '🐶',
    name: 'Puppy',
    // ruff-ruff-ruff: three punchy barks — sawtooth snap + breath noise
    speak() {
      const p = j();
      const woof = (at: number, f: number) => {
        vox('sawtooth', f * p, f * 0.45 * p, 0.09, 0.2, at);
        vox('square', f * 0.5 * p, f * 0.3 * p, 0.08, 0.1, at);
        noiseBurst(0.06, 0.1, 'bandpass', 900 * p, 500, at);
      };
      woof(0, 320);
      woof(0.14, 350);
      woof(0.28, 300);
    },
  },
  {
    id: 'froggy',
    icon: '🐸',
    name: 'Froggy',
    // griii-bit: long low croak, then a brighter "bit" — classic ribbit
    speak() {
      const p = j();
      vox('square', 120 * p, 105 * p, 0.16, 0.18, 0, 32, 40);       // "griii"
      vox('square', 190 * p, 150 * p, 0.09, 0.16, 0.17, 26, 30);    // "bit!"
      vox('sine', 90 * p, 70 * p, 0.1, 0.06, 0.28);                 // throaty tail
    },
  },
  {
    id: 'ducky',
    icon: '🦆',
    name: 'Ducky',
    // quaaack-quack: nasal descending honks with a breathy edge
    speak() {
      const p = j();
      const quack = (at: number, f: number) => {
        vox('sawtooth', f * p, f * 0.55 * p, 0.14, 0.18, at, 14, 18);
        noiseBurst(0.1, 0.09, 'bandpass', 1600 * p, 700, at);
      };
      quack(0, 420);
      quack(0.18, 360);
    },
  },
];

const VOICE_KEY = 'leftRightOops.voice';
let current = 'robot';

try {
  const saved = localStorage.getItem(VOICE_KEY);
  if (saved && VOICES.some((v) => v.id === saved)) current = saved;
} catch {
  /* private mode — ignore */
}

export function getVoice(): string {
  return current;
}

export function setVoice(id: string): void {
  if (!VOICES.some((v) => v.id === id)) return;
  current = id;
  try {
    localStorage.setItem(VOICE_KEY, id);
  } catch {
    /* ignore */
  }
}

export function getCurrentVoice(): TurtleVoice {
  return VOICES.find((v) => v.id === current) ?? VOICES[0];
}

/** The turtle makes its chosen sound — called on moves/turns during a run. */
export function speakTurtle(): void {
  getCurrentVoice().speak();
}
