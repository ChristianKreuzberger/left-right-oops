import { ensureAudio, getMaster, env, noiseBurst } from './audio';
import type { Character } from '../render/characters';
import { speak } from './voices';

export interface Sfx {
  cardPlace(): void;
  hop(): void;
  turn(): void;
  laser(): void;
  melt(): void;
  boing(): void;
  bug(): void;
  crash(): void;
  push(): void;
  fanfare(): void;
  chirp(id: Character): void;
}

const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12); // midi → Hz

export const sfx: Sfx = {
  crash() {
    const ctx = ensureAudio();
    const master = getMaster();
    if (!master) return;
    const t = ctx.currentTime;
    noiseBurst(0.13, 0.2, 'highpass', 1200);
    const buzz = ctx.createOscillator();
    buzz.type = 'square';
    for (const [i, hz] of [440, 330, 220, 110, 55].entries()) {
      buzz.frequency.setValueAtTime(hz, t + i * 0.1);
    }
    const gain = ctx.createGain();
    env(gain, t, 0.12, 0.65);
    buzz.connect(gain).connect(master);
    buzz.start(t);
    buzz.stop(t + 0.7);
  },

  /** short click-plip when a card lands on the program line */
  cardPlace() {
    const ctx = ensureAudio();
    const m = getMaster();
    if (!m) return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(620, t0);
    o.frequency.exponentialRampToValueAtTime(280, t0 + 0.08);
    const g = ctx.createGain();
    env(g, t0, 0.22, 0.09);
    o.connect(g); g.connect(m);
    o.start(t0); o.stop(t0 + 0.12);
  },

  /** hop: pitch-up blip + soft thump */
  hop() {
    const ctx = ensureAudio();
    const m = getMaster();
    if (!m) return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(300, t0);
    o.frequency.exponentialRampToValueAtTime(640, t0 + 0.12);
    const g = ctx.createGain();
    env(g, t0, 0.28, 0.16);
    o.connect(g); g.connect(m);
    o.start(t0); o.stop(t0 + 0.2);
    noiseBurst(0.07, 0.1, 'lowpass', 300);
  },

  /** turn: whoosh + tiny "whee" slide */
  turn() {
    noiseBurst(0.15, 0.18, 'bandpass', 900, 2200);
    const ctx = ensureAudio();
    const m = getMaster();
    if (!m) return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(500, t0);
    o.frequency.exponentialRampToValueAtTime(900, t0 + 0.13);
    const g = ctx.createGain();
    env(g, t0, 0.12, 0.14);
    o.connect(g); g.connect(m);
    o.start(t0); o.stop(t0 + 0.18);
  },

  /** laser zap: descending saw + noise */
  laser() {
    const ctx = ensureAudio();
    const m = getMaster();
    if (!m) return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(1800, t0);
    o.frequency.exponentialRampToValueAtTime(220, t0 + 0.22);
    const g = ctx.createGain();
    env(g, t0, 0.22, 0.25);
    o.connect(g); g.connect(m);
    o.start(t0); o.stop(t0 + 0.3);
    noiseBurst(0.2, 0.1, 'highpass', 3000, 800);
  },

  /** melt: bubbly descending arpeggio + crackle */
  melt() {
    const ctx = ensureAudio();
    const m = getMaster();
    if (!m) return;
    const t0 = ctx.currentTime;
    const notes = [76, 72, 67, 64]; // E C G C descending
    notes.forEach((n, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = NOTE(n);
      const g = ctx.createGain();
      env(g, t0 + i * 0.07, 0.18, 0.1);
      o.connect(g); g.connect(m);
      o.start(t0 + i * 0.07); o.stop(t0 + i * 0.07 + 0.15);
    });
    noiseBurst(0.3, 0.08, 'bandpass', 1400, 400);
  },

  /** blocked: classic boing (triangle wobble) */
  boing() {
    const ctx = ensureAudio();
    const m = getMaster();
    if (!m) return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(150, t0);
    o.frequency.exponentialRampToValueAtTime(80, t0 + 0.28);
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 22;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 22;
    lfo.connect(lfoGain); lfoGain.connect(o.frequency);
    const g = ctx.createGain();
    env(g, t0, 0.3, 0.3);
    o.connect(g); g.connect(m);
    o.start(t0); o.stop(t0 + 0.35);
    lfo.start(t0); lfo.stop(t0 + 0.35);
  },

  /** bug rewind: reversed-feel rising sweep */
  bug() {
    const ctx = ensureAudio();
    const m = getMaster();
    if (!m) return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(200, t0);
    o.frequency.exponentialRampToValueAtTime(1200, t0 + 0.22);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 2500;
    const g = ctx.createGain();
    env(g, t0, 0.16, 0.24);
    o.connect(f); f.connect(g); g.connect(m);
    o.start(t0); o.stop(t0 + 0.3);
    // quick backward arpeggio
    [72, 67, 64].forEach((n, i) => {
      const o2 = ctx.createOscillator();
      o2.type = 'square';
      o2.frequency.value = NOTE(n);
      const g2 = ctx.createGain();
      env(g2, t0 + 0.05 + i * 0.06, 0.1, 0.07);
      const f2 = ctx.createBiquadFilter();
      f2.type = 'lowpass'; f2.frequency.value = 1800;
      o2.connect(f2); f2.connect(g2); g2.connect(m);
      o2.start(t0 + 0.05 + i * 0.06); o2.stop(t0 + 0.05 + i * 0.06 + 0.1);
    });
  },

  /** crate push: low knock + slide */
  push() {
    const ctx = ensureAudio();
    const m = getMaster();
    if (!m) return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, t0);
    o.frequency.exponentialRampToValueAtTime(70, t0 + 0.1);
    const g = ctx.createGain();
    env(g, t0, 0.4, 0.12);
    o.connect(g); g.connect(m);
    o.start(t0); o.stop(t0 + 0.16);
    noiseBurst(0.3, 0.12, 'bandpass', 500, 900);
  },

  /** win fanfare: C-E-G-C arpeggio + sparkle */
  fanfare() {
    const ctx = ensureAudio();
    const m = getMaster();
    if (!m) return;
    const t0 = ctx.currentTime;
    [60, 64, 67, 72].forEach((n, i) => {
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = NOTE(n);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 2400;
      const g = ctx.createGain();
      env(g, t0 + i * 0.11, 0.2, i === 3 ? 0.5 : 0.14);
      o.connect(f); f.connect(g); g.connect(m);
      o.start(t0 + i * 0.11); o.stop(t0 + i * 0.11 + 0.6);
    });
    // sparkle
    [84, 88, 91].forEach((n, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = NOTE(n);
      const g = ctx.createGain();
      env(g, t0 + 0.45 + i * 0.06, 0.1, 0.12);
      o.connect(g); g.connect(m);
      o.start(t0 + 0.45 + i * 0.06); o.stop(t0 + 0.45 + i * 0.06 + 0.15);
    });
  },

  chirp: speak,
};
