import { describe, it, expect } from 'vitest';
import { levelToState } from '../src/game/mapLoader';
import { previewProgram } from '../src/game/preview';
import { expandChips } from '../src/game/program';
import { CardType, GameState, LevelDef } from '../src/game/types';

function makeState(rows: string[]): GameState {
  const def: LevelDef = {
    name: 'test',
    level: 0,
    mode: 'write-program',
    cards: ['forward', 'left', 'right', 'pop', 'frog'],
    frogEnabled: true,
    rows,
  };
  return levelToState(def);
}

// turtle (0,0) facing east, jewel (4,4)
const OPEN = [
  'T>......',
  '........',
  '........',
  '........',
  '....J...',
  '........',
  '........',
  '........',
];

// same, with a balloon two squares ahead of the turtle
const BALLOON = ['T>I.....', ...OPEN.slice(1)];

it('offers the pop only for adjacent, unpopped balloons at the preview destination', () => {
  const state = makeState(BALLOON);
  expect(previewProgram(state, [], []).canPop).toBe(false);
  expect(previewProgram(state, ['forward'], []).canPop).toBe(true);
  expect(previewProgram(state, ['forward', 'left'], []).canPop).toBe(false);
  expect(previewProgram(state, ['forward', 'pop'], []).canPop).toBe(false);
  state.cards = ['forward'];
  expect(previewProgram(state, ['forward'], []).canPop).toBe(false);
});

describe('expandChips', () => {
  it('tags each card with the main-line chip it came from', () => {
    const cards: CardType[] = ['forward', 'frog', 'right'];
    expect(expandChips(cards, ['left', 'forward'])).toEqual([
      { card: 'forward', chip: 0 },
      { card: 'left', chip: 1, frogIndex: 0 },
      { card: 'forward', chip: 1, frogIndex: 1 },
      { card: 'right', chip: 2 },
    ]);
  });

  it('skips chips that already ran', () => {
    const cards: CardType[] = ['forward', 'frog', 'right'];
    expect(expandChips(cards, ['left'], 2)).toEqual([{ card: 'right', chip: 2 }]);
  });

  it('ignores a frog inside the frog definition', () => {
    expect(expandChips(['frog'], ['frog', 'forward'])).toEqual([{ card: 'forward', chip: 0, frogIndex: 1 }]);
  });
});

describe('Repeat until blocked', () => {
  it('stops before balloon, repeats zero times when blocked and continues without a bump', () => {
    const state = makeState(BALLOON);
    const p = previewProgram(state, ['loop', 'loop', 'right'], []);
    expect(p.steps.map(({ chip, step }) => [chip, step.type])).toEqual([[0, 'move'], [2, 'turn']]);
    expect(p.end).toEqual({ row: 0, col: 1, dir: 2 });
    expect(state.turtle.col).toBe(0);
  });

  it.each([
    ['T>......', 7, 'move'],
    ['T>..#...', 3, 'move'],
    ['T>C~.#..', 3, 'push'],
    ['T>X.....', 2, 'crash'],
  ] as const)('checks each square in %s', (row, col, last) => {
    const p = previewProgram(makeState([row, ...OPEN.slice(1)]), ['loop'], []);
    expect(p.end.col).toBe(col);
    expect(p.steps[p.steps.length - 1].step.type).toBe(last);
    expect(p.steps.every(({ chip }) => chip === 0)).toBe(true);
  });

  it('stops on gold even with open ground beyond it', () => {
    const win = previewProgram(makeState(OPEN), [
      'forward', 'forward', 'forward', 'forward', 'right', 'loop', 'left',
    ], []);
    expect(win.won).toBe(true);
    expect(win.end).toEqual({ row: 4, col: 4, dir: 2 });
  });

  it('does not allow loops inside Frog', () => {
    expect(expandChips(['frog'], ['loop', 'forward'])).toEqual([{ card: 'forward', chip: 0, frogIndex: 1 }]);
  });
});

describe('previewProgram', () => {
  it('reports each step and where the turtle ends up', () => {
    const p = previewProgram(makeState(OPEN), ['forward', 'forward', 'right'], []);
    expect(p.start).toEqual({ row: 0, col: 0, dir: 1 });
    expect(p.end).toEqual({ row: 0, col: 2, dir: 2 });
    expect(p.won).toBe(false);
    expect(p.steps).toEqual([
      { chip: 0, step: { type: 'move', from: { row: 0, col: 0 }, to: { row: 0, col: 1 } } },
      { chip: 1, step: { type: 'move', from: { row: 0, col: 1 }, to: { row: 0, col: 2 } } },
      { chip: 2, step: { type: 'turn', dir: 2 } },
    ]);
  });

  it('never changes the real game state', () => {
    const s = makeState(BALLOON);
    const before = structuredClone(s);
    const p = previewProgram(s, ['forward', 'pop', 'forward'], []);
    // the dry run popped the balloon and walked through it...
    expect(p.steps.map((x) => x.step.type)).toEqual(['move', 'pop', 'move']);
    expect(p.end).toEqual({ row: 0, col: 2, dir: 1 });
    // ...but the real board is untouched
    expect(s).toEqual(before);
    expect(s.grid[0][2].kind).toBe('balloon');
  });

  it('tags frog steps with the frog chip', () => {
    const p = previewProgram(makeState(OPEN), ['right', 'frog'], ['forward', 'forward']);
    expect(p.steps.map((x) => x.chip)).toEqual([0, 1, 1]);
    expect(p.end).toEqual({ row: 2, col: 0, dir: 2 });
  });

  it('continues from the chips that already ran', () => {
    const p = previewProgram(makeState(OPEN), ['left', 'left', 'forward'], [], 2);
    expect(p.steps).toHaveLength(1);
    expect(p.steps[0].chip).toBe(2);
    expect(p.end).toEqual({ row: 0, col: 1, dir: 1 });
  });

  it('shows bumps without moving the turtle', () => {
    const p = previewProgram(makeState(OPEN), ['left', 'forward'], []);
    expect(p.steps[1].step).toEqual({ type: 'blocked', reason: 'edge', at: { row: -1, col: 0 } });
    expect(p.end).toEqual({ row: 0, col: 0, dir: 0 });
  });

  it('stops at the jewel, like a real run', () => {
    const route: CardType[] = [
      'forward', 'forward', 'forward', 'forward',
      'right',
      'forward', 'forward', 'forward', 'forward',
      'forward', 'left', // never reached
    ];
    const p = previewProgram(makeState(OPEN), route, []);
    expect(p.won).toBe(true);
    expect(p.end).toEqual({ row: 4, col: 4, dir: 2 });
    expect(p.steps[p.steps.length - 1]).toEqual({ chip: 8, step: { type: 'win' } });
  });
});
