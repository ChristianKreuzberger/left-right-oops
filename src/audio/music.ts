import { ensureAudio, getMaster, env } from './audio';
import { createSong, BEATS_PER_BAR, type NoteEvent, type Song } from './song';

const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

const BPM = 104;
const BEAT = 60 / BPM; // seconds per quarter note

let enabled = true;
let timer: number | null = null;
let song: Song | null = null;
let nextBarTime = 0;
let musicGain: GainNode | null = null;
let shakerBuf: AudioBuffer | null = null;

/** One decaying tone: the building block for every mallet / plucked voice. */
function pluck(
  type: OscillatorType,
  freq: number,
  t: number,
  peak: number,
  dur: number,
  cutoff?: number,
): void {
  const ctx = ensureAudio();
  if (!musicGain) return;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  const g = ctx.createGain();
  env(g, t, peak, dur);
  if (cutoff) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    o.connect(f); f.connect(g);
  } else {
    o.connect(g);
  }
  g.connect(musicGain);
  o.start(t); o.stop(t + dur + 0.02);
}

function shake(t: number, peak: number): void {
  const ctx = ensureAudio();
  if (!musicGain) return;
  if (!shakerBuf) {
    const len = Math.floor(ctx.sampleRate * 0.04);
    shakerBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = shakerBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  const src = ctx.createBufferSource();
  src.buffer = shakerBuf;
  const f = ctx.createBiquadFilter();
  f.type = 'highpass'; f.frequency.value = 6000;
  const g = ctx.createGain();
  env(g, t, peak, 0.04);
  src.connect(f); f.connect(g); g.connect(musicGain);
  src.start(t);
}

function playEvent(e: NoteEvent, t: number): void {
  const f = NOTE(e.midi);
  switch (e.voice) {
    case 'lead':
      // marimba: round sine body + a short knock two octaves up
      pluck('sine', f, t, 0.2 * e.vel, 0.5);
      pluck('sine', f * 4, t, 0.04 * e.vel, 0.09);
      break;
    case 'bell':
      // music box: long ring + a faint glassy overtone
      pluck('sine', f, t, 0.07 * e.vel, 0.9);
      pluck('sine', f * 2.76, t, 0.012 * e.vel, 0.25);
      break;
    case 'bass':
      // plucked upright bass
      pluck('triangle', f, t, 0.22 * e.vel, 0.4, 700);
      break;
    case 'chord':
      // ukulele-ish strum (one call per string)
      pluck('triangle', f, t, 0.05 * e.vel, 0.22, 1800);
      break;
    case 'block':
      pluck('sine', f, t, 0.06 * e.vel, 0.06);
      break;
    case 'shaker':
      shake(t, 0.035 * e.vel);
      break;
  }
}

function tick(): void {
  const ctx = ensureAudio();
  if (!song) return;
  // A throttled background tab falls behind; skip ahead rather than play the
  // whole backlog at once when it wakes up.
  if (nextBarTime < ctx.currentTime) nextBarTime = ctx.currentTime + 0.05;
  // schedule each bar shortly before it starts
  while (nextBarTime < ctx.currentTime + 0.2) {
    for (const e of song.nextBar().events) playEvent(e, nextBarTime + e.at * BEAT);
    nextBarTime += BEATS_PER_BAR * BEAT;
  }
}

export function startMusic(): void {
  if (!enabled) return;
  const ctx = ensureAudio();
  const master = getMaster();
  if (!master || timer !== null) return;
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.5;
  musicGain.connect(master);
  song = createSong();
  nextBarTime = ctx.currentTime + 0.1;
  timer = window.setInterval(tick, 80);
}

export function setMusicEnabled(value: boolean): void {
  enabled = value;
  if (enabled) return startMusic();
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
  song = null;
  if (musicGain) {
    musicGain.disconnect();
    musicGain = null;
  }
}
