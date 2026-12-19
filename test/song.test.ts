import { describe, it, expect } from 'vitest';
import { createSong, BEATS_PER_BAR, BARS_PER_SECTION, type Bar } from '../src/audio/song';

/** Small seeded PRNG so the generated music is reproducible in tests. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bars(seed: number, count: number): Bar[] {
  const song = createSong(seeded(seed));
  return Array.from({ length: count }, () => song.nextBar());
}

/** Section name of each 8-bar block. */
function sectionOrder(bs: Bar[]): string[] {
  return bs.filter((_, i) => i % BARS_PER_SECTION === 0).map((b) => b.section);
}

const melodyOf = (b: Bar) =>
  b.events.filter((e) => e.voice === 'lead' || e.voice === 'bell').map((e) => `${e.voice}:${e.midi}@${e.at}`).join(' ');

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const C_MAJOR = [0, 2, 4, 5, 7, 9, 11];
const PITCHED = ['lead', 'bell', 'bass', 'chord'];

describe('background song', () => {
  it('is reproducible for a given random source', () => {
    expect(bars(42, 64)).toEqual(bars(42, 64));
  });

  it('keeps every event inside its bar with a sane loudness', () => {
    for (const seed of SEEDS) {
      for (const bar of bars(seed, 160)) {
        expect(bar.events.length).toBeGreaterThan(0);
        for (const e of bar.events) {
          expect(e.at).toBeGreaterThanOrEqual(0);
          expect(e.at).toBeLessThan(BEATS_PER_BAR);
          expect(e.vel).toBeGreaterThan(0);
          expect(e.vel).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('stays child-friendly: only C-major notes, nothing rumbling or shrill', () => {
    for (const seed of SEEDS) {
      for (const bar of bars(seed, 160)) {
        for (const e of bar.events.filter((e) => PITCHED.includes(e.voice))) {
          expect(C_MAJOR, `${e.voice} ${e.midi} in section ${bar.section}`).toContain(e.midi % 12);
          expect(e.midi).toBeGreaterThanOrEqual(40); // E2
          expect(e.midi).toBeLessThanOrEqual(98); // D7
        }
      }
    }
  });

  it('keeps a steady pulse: a bass note on the downbeat of every bar', () => {
    for (const bar of bars(3, 160)) {
      expect(bar.events.some((e) => e.voice === 'bass' && e.at === 0)).toBe(true);
    }
  });

  it('opens with the plain main theme on the marimba', () => {
    const first = bars(5, BARS_PER_SECTION);
    expect(new Set(first.map((b) => b.section))).toEqual(new Set(['A']));
    expect(first.flatMap((b) => b.events).some((e) => e.voice === 'bell')).toBe(false);
    // no random ornaments on the first pass: every seed opens identically
    expect(first.map(melodyOf)).toEqual(bars(6, BARS_PER_SECTION).map(melodyOf));
  });

  it('never plays the same section twice in a row and uses at least three sections', () => {
    for (const seed of SEEDS) {
      const order = sectionOrder(bars(seed, 20 * BARS_PER_SECTION));
      for (let i = 1; i < order.length; i++) expect(order[i]).not.toBe(order[i - 1]);
      expect(new Set(order).size).toBeGreaterThanOrEqual(3);
    }
  });

  it('keeps coming back to the main theme', () => {
    for (const seed of SEEDS) {
      const order = sectionOrder(bars(seed, 20 * BARS_PER_SECTION));
      // A is "home": never more than two other sections between visits
      for (let i = 0; i + 2 < order.length; i++) {
        expect(order.slice(i, i + 3)).toContain('A');
      }
    }
  });

  it('does not settle into a fixed loop of sections', () => {
    const orders = SEEDS.map((s) => sectionOrder(bars(s, 12 * BARS_PER_SECTION)).join(''));
    expect(new Set(orders).size).toBeGreaterThan(1);
  });

  it('varies the main theme between visits', () => {
    for (const seed of SEEDS) {
      const all = bars(seed, 30 * BARS_PER_SECTION);
      const visits = new Set<string>();
      for (let i = 0; i < all.length; i += BARS_PER_SECTION) {
        if (all[i].section !== 'A') continue;
        visits.add(
          all
            .slice(i, i + BARS_PER_SECTION)
            .map((b) => JSON.stringify(b.events))
            .join('|'),
        );
      }
      expect(visits.size).toBeGreaterThanOrEqual(3);
    }
  });
});
