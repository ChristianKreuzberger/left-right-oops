/** WebAudio lifecycle: lazy init on first user gesture, master gain, mute. */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;

export function ensureAudio(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function getCtx(): AudioContext | null {
  return ctx;
}

export function getMaster(): GainNode | null {
  return master;
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(m: boolean): void {
  muted = m;
  if (master && ctx) {
    master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.02);
  }
}

export function toggleMuted(): boolean {
  setMuted(!muted);
  return muted;
}

/** Convenience for SFX: envelope a gain from `peak` to ~0 over `dur` seconds. */
export function env(node: GainNode, at: number, peak: number, dur: number): void {
  node.gain.setValueAtTime(0.0001, at);
  node.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + 0.012);
  node.gain.exponentialRampToValueAtTime(0.0001, at + dur);
}

/** Filtered noise burst for SFX/voices (thumps, whooshes, breath, quacks). */
export function noiseBurst(
  dur: number,
  peak: number,
  filterType: BiquadFilterType,
  freq: number,
  sweepTo?: number,
  at = 0,
): void {
  const c = ensureAudio();
  const m = getMaster();
  if (!m) return;
  const t0 = c.currentTime + at;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = filterType;
  f.frequency.setValueAtTime(freq, t0);
  if (sweepTo !== undefined) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const g = c.createGain();
  env(g, t0, peak, dur);
  src.connect(f);
  f.connect(g);
  g.connect(m);
  src.start(t0);
}
