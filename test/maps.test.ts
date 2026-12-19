import { describe, it, expect } from 'vitest';
import { levelToState } from '../src/game/mapLoader';
import { applyCard } from '../src/game/engine';
import { previewProgram } from '../src/game/preview';
import { LevelDef, CardType, GameState } from '../src/game/types';

import l1 from '../public/maps/level-1-open.json';
import l2 from '../public/maps/level-2-ice.json';
import l3 from '../public/maps/level-3-laser.json';
import l4 from '../public/maps/level-4-stone.json';
import l5 from '../public/maps/level-5-crates.json';
import l6a from '../public/maps/level-6-write-open.json';
import l6b from '../public/maps/level-6-write-mixed.json';
import l7 from '../public/maps/level-7-frog.json';
import l8 from '../public/maps/level-8-fort.json';
import l9 from '../public/maps/level-9-delivery.json';
import l10 from '../public/maps/level-10-snake.json';
import l11 from '../public/maps/level-11-frozen-stairs.json';
import l12 from '../public/maps/level-12-loading-dock.json';
import l13 from '../public/maps/level-13-ice-crossing.json';
import l14 from '../public/maps/level-14-double-lock.json';
import l15 from '../public/maps/level-15-fatal-bug.json';
import l16 from '../public/maps/level-16-keep-going.json';
import l17 from '../public/maps/level-17-stretch.json';
import l18 from '../public/maps/level-18-early-turn.json';

const MAPS: { file: string; def: LevelDef }[] = [
  { file: 'level-1-open.json', def: l1 as LevelDef },
  { file: 'level-2-ice.json', def: l2 as LevelDef },
  { file: 'level-3-laser.json', def: l3 as LevelDef },
  { file: 'level-4-stone.json', def: l4 as LevelDef },
  { file: 'level-5-crates.json', def: l5 as LevelDef },
  { file: 'level-6-write-open.json', def: l6a as LevelDef },
  { file: 'level-6-write-mixed.json', def: l6b as LevelDef },
  { file: 'level-7-frog.json', def: l7 as LevelDef },
  { file: 'level-8-fort.json', def: l8 as LevelDef },
  { file: 'level-9-delivery.json', def: l9 as LevelDef },
  { file: 'level-10-snake.json', def: l10 as LevelDef },
  { file: 'level-11-frozen-stairs.json', def: l11 as LevelDef },
  { file: 'level-12-loading-dock.json', def: l12 as LevelDef },
  { file: 'level-13-ice-crossing.json', def: l13 as LevelDef },
  { file: 'level-14-double-lock.json', def: l14 as LevelDef },
  { file: 'level-16-keep-going.json', def: l16 as LevelDef },
  { file: 'level-17-stretch.json', def: l17 as LevelDef },
  { file: 'level-18-early-turn.json', def: l18 as LevelDef },
  { file: 'level-15-fatal-bug.json', def: l15 as LevelDef },
];

describe('shipped maps', () => {
  it('offers Frog from menu level 8 onward', () => {
    MAPS.forEach(({ def }, index) => {
      expect(def.cards.includes('frog'), def.name).toBe(index >= 7);
      expect(def.frogEnabled, def.name).toBe(index >= 7);
    });
  });

  it('introduces Repeat only on the loop puzzles', () => {
    for (const { def } of MAPS) expect(def.cards.includes('loop')).toBe(def.level >= 16);
  });

  const turns: CardType[] = ['right', 'loop', 'left', 'loop'];
  it.each([l16, l17])('$name uses the same program despite different distances', def => {
    const route: CardType[] = ['loop', ...turns];
    expect(route).toHaveLength(def.minMoves);
    expect(previewProgram(levelToState(def as LevelDef), route, []).won).toBe(true);
  });

  it('Turn Early needs single steps before the first turn', () => {
    const state = levelToState(l18 as LevelDef);
    expect(previewProgram(state, ['loop', ...turns], []).won).toBe(false);
    const route: CardType[] = ['forward', 'forward', ...turns];
    expect(route).toHaveLength(l18.minMoves);
    expect(previewProgram(state, route, []).won).toBe(true);
  });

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

  it('level-3 is winnable melting twice into the ice ring', () => {
    const s = levelToState(l3 as LevelDef);
    // (0,0)E → F×3 → (0,3); Z melts (0,4); F → (0,4); R→S; F×2 → (2,4);
    // Z melts (3,4); F×2 → (4,4) J
    const seq: CardType[] = [
      'forward', 'forward', 'forward', 'laser',
      'forward', 'right',
      'forward', 'forward', 'laser',
      'forward', 'forward',
    ];
    for (const c of seq) applyCard(s, c);
    expect(s.won).toBe(true);
    expect(seq).toHaveLength(l3.minMoves);
  });

  it('level-4 is winnable around stone walls', () => {
    const s = levelToState(l4 as LevelDef);
    // (0,0)S → F×2 → (2,0); L→E; F×3 → (2,3); R→S; F×2 → (4,3); L→E; F → (4,4) J
    const seq: CardType[] = [
      'forward', 'forward', 'left',
      'forward', 'forward', 'forward', 'right',
      'forward', 'forward', 'left',
      'forward',
    ];
    for (const c of seq) applyCard(s, c);
    expect(s.won).toBe(true);
    expect(seq).toHaveLength(l4.minMoves);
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

  it('level-7 wins with frog=[F,R,F,L] × 7 down the stairs', () => {
    const s = levelToState(l7 as LevelDef);
    const frogDef: CardType[] = ['forward', 'right', 'forward', 'left'];
    const main: CardType[] = Array(7).fill('frog');
    const flat: CardType[] = [];
    for (const c of main) flat.push(...(c === 'frog' ? frogDef : [c]));
    for (const c of flat) applyCard(s, c);
    expect(s.won).toBe(true);
    expect(main.length + frogDef.length).toBe(l7.minMoves);
  });

  it('level-8 wins by melting twice into the fort', () => {
    const s = levelToState(l8 as LevelDef);
    // (0,0)E → F×4 → (0,4); R→S; Z melts (1,4); F → (1,4);
    // Z melts (2,4); F → (2,4); F → (3,4) J
    const seq: CardType[] = [
      'forward', 'forward', 'forward', 'forward', 'right',
      'laser', 'forward', 'laser', 'forward', 'forward',
    ];
    for (const c of seq) applyCard(s, c);
    expect(s.won).toBe(true);
    expect(seq).toHaveLength(l8.minMoves);
  });

  it('level-9 wins by pushing the crate three times', () => {
    const s = levelToState(l9 as LevelDef);
    // (0,0)E → F×3 → (0,3); R→S; F pushes C (1,3)→(2,3); F pushes →(3,3);
    // F pushes →(4,3), turtle (3,3); L→E; F → (3,4) J
    const seq: CardType[] = [
      'forward', 'forward', 'forward', 'right',
      'forward', 'forward', 'forward',
      'left', 'forward',
    ];
    for (const c of seq) applyCard(s, c);
    expect(s.won).toBe(true);
    expect(seq).toHaveLength(l9.minMoves);
  });

  it('level-10 wins by walking the snake', () => {
    const s = levelToState(l10 as LevelDef);
    // E to (0,7); S to (2,7); W to (2,0); S to (4,0); E to (4,7); S to (6,7); W to (6,0) J
    const seq: CardType[] = [
      ...Array(7).fill('forward'), 'right',
      'forward', 'forward', 'right',
      ...Array(7).fill('forward'), 'left',
      'forward', 'forward', 'left',
      ...Array(7).fill('forward'), 'right',
      'forward', 'forward', 'right',
      ...Array(7).fill('forward'),
    ];
    for (const c of seq) applyCard(s, c);
    expect(s.won).toBe(true);
    expect(seq).toHaveLength(l10.minMoves);
  });

  it('level-11 wins with frog=[Z,F,R,Z,F,L] × 7', () => {
    const s = levelToState(l11 as LevelDef);
    const frogDef: CardType[] = [
      'laser', 'forward', 'right', 'laser', 'forward', 'left',
    ];
    const main: CardType[] = Array(7).fill('frog');
    const flat: CardType[] = [];
    for (const c of main) flat.push(...(c === 'frog' ? frogDef : [c]));
    for (const c of flat) applyCard(s, c);
    expect(s.won).toBe(true);
    expect(main.length + frogDef.length).toBe(l11.minMoves);
  });

  const cards: Record<string, CardType> = {
    F: 'forward', L: 'left', R: 'right', P: 'pull', V: 'vault', Z: 'laser',
  };
  it.each([
    { def: l12, route: 'FFFPRFFLFFLFFFFRFFFRFFFFFRFFLFFRFF' },
    { def: l13, route: 'VZFRFFRFVFLFFLVFFVFLVFVV' },
    { def: l14, route: 'FLFFRFLFPLFFRVRFFLFFRFZFVRFFRFLVFPLVRVRFFLF' },
    { def: l15, route: 'FLVRFFLVLFVRVRFVFFRVLVRFFRFLV' },
  ])('$def.name wins in $def.minMoves cards', ({ def, route }) => {
    const s = levelToState(def as LevelDef);
    expect(route).toHaveLength(def.minMoves);
    playRoute(s, route);
  });

  it.each([
    { strategy: 'Vault', route: 'VLVLFRFRVRVVFRFVFLFFLVFFVFLVFVV' },
    { strategy: 'Laser', route: 'ZFFZFRFFRFZFFFLFFLZFFFFZFFFLZFFFZFFZFF' },
  ])('Ice Crossing also works with $strategy alone for ice', ({ route }) => {
    playRoute(levelToState(l13 as LevelDef), route);
  });

  function playRoute(s: GameState, route: string) {
    for (const letter of route) {
      expect(s.cards).toContain(cards[letter]);
      expect(s.won).toBe(false);
      applyCard(s, cards[letter]);
    }
    expect(s.won).toBe(true);
  }
});
