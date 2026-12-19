import { ensureAudio, getMaster, env } from './audio';

const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// Cheerful C-major melody, 8 bars of eighth notes at ~126 bpm.
// 0 = rest. Two bars of 8 eighth-notes per array line.
const MELODY: number[] = [
  72, 0, 76, 0, 79, 0, 76, 0,   // C E G E
  81, 0, 79, 0, 76, 0, 72, 0,   // A G E C
  74, 0, 76, 0, 77, 0, 79, 0,   // D E F G
  77, 0, 76, 0, 74, 0, 72, 0,   // F E D C
  72, 0, 76, 0, 79, 0, 84, 0,   // C E G C'
  81, 0, 79, 0, 76, 0, 74, 0,   // A G E D
  76, 0, 77, 0, 79, 0, 77, 0,   // E F G F
  76, 0, 74, 0, 72, 0, 0, 0,    // E D C rest
];

// Root notes per quarter beat (4 per bar line above → 16 slots, pairs of eighths)
const BASS: number[] = [
  48, 48, 55, 55,  // C C G G
  53, 53, 55, 55,  // F F G G
  48, 48, 55, 55,  // C C G G
  53, 53, 48, 48,  // F F C C
  48, 48, 55, 55,
  53, 53, 55, 55,
  48, 48, 53, 53,
  55, 55, 48, 48,
];

const BPM = 126;
const EIGHTH = 60 / BPM / 2; // seconds per eighth note

let timer: number | null = null;
let step = 0;
let nextTime = 0;
let musicGain: GainNode | null = null;

function scheduleNote(stepIdx: number, t: number): void {
  const ctx = ensureAudio();
  if (!musicGain) return;
  const mel = MELODY[stepIdx % MELODY.length];
  if (mel !== 0) {
    const o = ctx.createOscillator();
    o.type = 'square';
    o.frequency.value = NOTE(mel);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 2600;
    const g = ctx.createGain();
    env(g, t, 0.09, EIGHTH * 0.95);
    o.connect(f); f.connect(g); g.connect(musicGain);
    o.start(t); o.stop(t + EIGHTH);
  }
  // bass: one triangle note per quarter (every 2 eighths)
  if (stepIdx % 2 === 0) {
    const b = BASS[(stepIdx / 2) % BASS.length | 0];
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = NOTE(b);
    const g = ctx.createGain();
    env(g, t, 0.14, EIGHTH * 1.8);
    o.connect(g); g.connect(musicGain);
    o.start(t); o.stop(t + EIGHTH * 2);
  }
  // soft "hat" tick on off-beats
  if (stepIdx % 2 === 1) {
    const len = Math.floor(ctx.sampleRate * 0.03);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 6000;
    const g = ctx.createGain();
    env(g, t, 0.05, 0.03);
    src.connect(f); f.connect(g); g.connect(musicGain);
    src.start(t);
  }
}

function tick(): void {
  const ctx = ensureAudio();
  // schedule up to 200ms ahead
  while (nextTime < ctx.currentTime + 0.2) {
    scheduleNote(step, nextTime);
    step++;
    nextTime += EIGHTH;
  }
}

export function startMusic(): void {
  const ctx = ensureAudio();
  const master = getMaster();
  if (!master || timer !== null) return;
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.5;
  musicGain.connect(master);
  step = 0;
  nextTime = ctx.currentTime + 0.1;
  timer = window.setInterval(tick, 80);
}

export function stopMusic(): void {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
  if (musicGain) {
    musicGain.disconnect();
    musicGain = null;
  }
}
