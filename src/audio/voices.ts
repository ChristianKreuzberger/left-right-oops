import type { Character } from '../render/characters';
import { ensureAudio, getMaster, env, noiseBurst } from './audio';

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

const voices: Record<Character, (pitch: number) => void> = {
  turtle(p) {
    // Hollow shell tap and a mellow whistle.
    vox('triangle', 305 * p, 185 * p, 0.09, 0.17);
    vox('sine', 405 * p, 570 * p, 0.22, 0.18, 0.06, 7, 16);
  },
  monster(p) {
    // A low wobble with two bubbles popping above it.
    vox('triangle', 175 * p, 83 * p, 0.29, 0.23, 0, 19, 34);
    vox('sine', 230 * p, 670 * p, 0.11, 0.19, 0.055);
    vox('sine', 330 * p, 920 * p, 0.085, 0.13, 0.18);
  },
  smiley(p) {
    for (const [i, f] of [660, 830, 990].entries()) {
      vox('sine', f * p, f * p * 0.78, 0.11, 0.16, i * 0.09, 12, 22);
    }
  },
  duck(p) {
    const quack = (at: number, f: number) => {
      vox('sawtooth', f * p, f * 0.55 * p, 0.14, 0.18, at, 14, 18);
      noiseBurst(0.1, 0.09, 'bandpass', 1600 * p, 700, at);
    };
    quack(0, 420);
    quack(0.18, 360);
  },
  bunny(p) {
    noiseBurst(0.075, 0.09, 'bandpass', 2400, 3900);
    vox('sine', 970 * p, 1350 * p, 0.085, 0.105, 0.025);
    vox('sine', 1260 * p, 810 * p, 0.12, 0.11, 0.135, 16, 45);
  },
  robot(p) {
    vox('square', 620 * p, 620 * p, 0.06, 0.12);
    vox('square', 830 * p, 830 * p, 0.06, 0.12, 0.08);
    vox('square', 1100 * p, 760 * p, 0.12, 0.13, 0.16, 25, 30);
    noiseBurst(0.12, 0.04, 'bandpass', 2600, 3800, 0.02);
  },
  rocket(p) {
    noiseBurst(0.33, 0.26, 'lowpass', 1800, 240);
    vox('sawtooth', 85 * p, 240 * p, 0.25, 0.085);
    vox('sine', 350 * p, 1250 * p, 0.32, 0.12, 0.035);
  },
  racer(p) {
    vox('sawtooth', 92 * p, 252 * p, 0.21, 0.13, 0, 32, 9);
    vox('triangle', 210 * p, 112 * p, 0.16, 0.16, 0.16, 23, 11);
    noiseBurst(0.12, 0.07, 'bandpass', 3100, 1350, 0.17);
  },
  teddy(p) {
    vox('sine', 296 * p, 402 * p, 0.16, 0.21, 0, 8, 18);
    vox('triangle', 369 * p, 235 * p, 0.23, 0.16, 0.13, 9, 16);
    vox('sine', 184 * p, 119 * p, 0.21, 0.1, 0.14);
  },
};

export function speak(id: Character): void {
  voices[id](0.94 + Math.random() * 0.12);
}
