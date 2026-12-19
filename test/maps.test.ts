import { describe, it, expect } from 'vitest';
import { levelToState } from '../src/game/mapLoader';
import { applyCard } from '../src/game/engine';
import { LevelDef, CardType } from '../src/game/types';

import l1 from '../public/maps/level-1-open.json';
import l2 from '../public/maps/level-2-ice.json';
import l3 from '../public/maps/level-3-laser.json';
import l4 from '../public/maps/level-4-stone.json';
import l5 from '../public/maps/level-5-crates.json';
import l6a from '../public/maps/level-6-write-open.json';
import l6b from '../public/maps/level-6-write-mixed.json';
import l7 from '../public/maps/level-7-frog.json';

const MAPS: { file: string; def: LevelDef }[] = [
  { file: 'level-1-open.json', def: l1 as LevelDef },
  { file: 'level-2-ice.json', def: l2 as LevelDef },
  { file: 'level-3-laser.json', def: l3 as LevelDef },
  { file: 'level-4-stone.json', def: l4 as LevelDef },
  { file: 'level-5-crates.json', def: l5 as LevelDef },
  { file: 'level-6-write-open.json', def: l6a as LevelDef },
  { file: 'level-6-write-mixed.json', def: l6b as LevelDef },
  { file: 'level-7-frog.json', def: l7 as LevelDef },
];

describe('shipped maps', () => {
  for (const { file, def } of MAPS) {
    it(`${file} loads into a valid GameState`, () => {
      const s = levelToState(def);
      expect(s.grid).toHaveLength(8);
      expect(s.turtle).toBeTruthy();
      expect(s.cards.length).toBeGreaterThan(0);
      expect(s.won).toBe(false);
    });
  }

  // brute-force solvability: BFS over (turtle pos+dir + coarse grid signature)
  // is heavy for crates; instead verify each map is winnable with a scripted
  // solution where we know one, and at minimum that forward-play reaches jewel
  // for the two "open" maps.
  it('level-1 is winnable: F×4, R, F×4', () => {
    const s = levelToState(l1 as LevelDef);
    const seq: CardType[] = [
      'forward', 'forward', 'forward', 'forward',
      'right',
      'forward', 'forward', 'forward', 'forward',
    ];
    for (const c of seq) applyCard(s, c);
    expect(s.won).toBe(true);
  });

  it('level-2 is winnable around the ice', () => {
    const s = levelToState(l2 as LevelDef);
    // (0,0)E → F,F → (0,2); R→S; F,F → (2,2); L→E; F,F → (2,4); R→S; F,F → (4,4) J
    const seq: CardType[] = [
      'forward', 'forward', 'right',
      'forward', 'forward', 'left',
      'forward', 'forward', 'right',
      'forward', 'forward',
    ];
    for (const c of seq) applyCard(s, c);
    expect(s.won).toBe(true);
  });

  it('level-3 is winnable using the laser', () => {
    const s = levelToState(l3 as LevelDef);
    // (0,0)E → F×3 → (0,3); laser melts (0,4); F → (0,4); R→S; F×4 → (4,4) J
    const seq: CardType[] = [
      'forward', 'forward', 'forward', 'laser',
      'forward', 'right',
      'forward', 'forward', 'forward', 'forward',
    ];
    for (const c of seq) applyCard(s, c);
    expect(s.won).toBe(true);
  });

  it('level-4 is winnable around stone walls', () => {
    const s = levelToState(l4 as LevelDef);
    // (0,0)S → F×7 → (7,0); L→E; F×5 → (7,5); L→N; F×3 → (4,5); L→W; F → (4,4) J
    const seq: CardType[] = [
      'forward', 'forward', 'forward', 'forward', 'forward', 'forward', 'forward',
      'left',
      'forward', 'forward', 'forward', 'forward', 'forward',
      'left',
      'forward', 'forward', 'forward',
      'left',
      'forward',
    ];
    for (const c of seq) applyCard(s, c);
    expect(s.won).toBe(true);
  });

  it('level-5 is winnable by pushing the crate through the door', () => {
    const s = levelToState(l5 as LevelDef);
    // (0,0)E → F×3 → (0,3); R→S; F → (1,3); F pushes crate (2,3)→(3,3), turtle (2,3)
    // L→E; F → (2,4); R→S; F → (3,4) J
    const seq: CardType[] = [
      'forward', 'forward', 'forward', 'right',
      'forward', 'forward',
      'left',
      'forward', 'right',
      'forward',
    ];
    for (const c of seq) applyCard(s, c);
    expect(s.won).toBe(true);
  });

  it('level-6-write-open is winnable', () => {
    const s = levelToState(l6a as LevelDef);
    const seq: CardType[] = [
      'forward', 'forward', 'forward', 'forward',
      'right',
      'forward', 'forward', 'forward', 'forward',
    ];
    for (const c of seq) applyCard(s, c);
    expect(s.won).toBe(true);
  });

  it('level-6-write-mixed is winnable', () => {
    const s = levelToState(l6b as LevelDef);
    // (0,0)E → F×3 → (0,3); laser melts ice (0,4); F×3 → (0,6); F pushes crate?
    // simpler route: laser ice (0,4), walk E to (0,7), go S, push crate (3,7)→(4,7), W to jewel.
    const seq: CardType[] = [
      'forward', 'forward', 'forward',
      'laser',                                // melt (0,4)
      'forward', 'forward', 'forward', 'forward', // → (0,7)
      'right',                                // S
      'forward', 'forward',                   // → (2,7)
      'forward',                              // push crate (3,7)→(4,7), turtle (3,7)
      'forward',                              // → (4,7)
      'right',                                // W
      'forward', 'forward', 'forward',        // → (4,4) J
    ];
    for (const c of seq) applyCard(s, c);
    expect(s.won).toBe(true);
  });

  it('level-7 wins with frog=[F,R,F,L] × 4', () => {
    const s = levelToState(l7 as LevelDef);
    const frogDef: CardType[] = ['forward', 'right', 'forward', 'left'];
    const main: CardType[] = ['frog', 'frog', 'frog', 'frog'];
    const flat: CardType[] = [];
    for (const c of main) flat.push(...(c === 'frog' ? frogDef : [c]));
    for (const c of flat) applyCard(s, c);
    expect(s.won).toBe(true);
  });
});
