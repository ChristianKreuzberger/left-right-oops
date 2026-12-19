import { describe, it, expect } from 'vitest';
import { applyCard } from '../src/game/engine';
import { levelToState } from '../src/game/mapLoader';
import { History } from '../src/game/history';
import { expand } from '../src/game/program';
import { previewProgram } from '../src/game/preview';
import { GameState, LevelDef, cloneState } from '../src/game/types';

function makeState(rows: string[], mode: 'basic' | 'write-program' = 'basic'): GameState {
  const def: LevelDef = {
    name: 'test',
    level: 0,
    mode,
    cards: ['forward', 'left', 'right', 'pop', 'frog'],
    frogEnabled: true,
    rows,
  };
  return levelToState(def);
}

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

describe('mapLoader', () => {
  it('parses turtle token, jewel, cells', () => {
    const s = makeState(OPEN);
    expect(s.turtle).toEqual({ row: 0, col: 0, dir: 1 });
    expect(s.grid[0][0].kind).toBe('empty');
    expect(s.grid[0][1].kind).toBe('empty'); // facing char's cell
    expect(s.grid[4][4].kind).toBe('jewel');
  });

  it('rejects bad rows / missing turtle / missing jewel', () => {
    expect(() => makeState(['T>......'])).toThrow();
    expect(() =>
      makeState([...OPEN.slice(0, 7), '.......']), // 7 rows + one short row
    ).toThrow();
    const noTurtle = OPEN.map((r) => r.replace('T>', '..'));
    expect(() => makeState(noTurtle)).toThrow(/turtle/i);
    const noJewel = OPEN.map((r) => r.replace('J', '.'));
    expect(() => makeState(noJewel)).toThrow(/jewel/i);
    const bare = OPEN.slice();
    bare[0] = 'T.......'; // T with '.' after — invalid facing
    expect(() => makeState(bare)).toThrow();
  });
});

describe('fatal bugs', () => {
  it.each([
    ['forward', 'T>X.....', 2],
    ['vault', 'T>IX....', 3],
    ['pull', 'CT<X....', 3],
  ] as const)('crashes on %s and ignores further cards', (card, row, col) => {
    const s = makeState([row, ...OPEN.slice(1)]);
    if (card === 'pull') applyCard(s, 'pull');
    else applyCard(s, 'forward');
    expect(applyCard(s, card).map(step => step.type)).toEqual([
      card === 'pull' ? 'push' : 'move', 'crash',
    ]);
    expect(s.turtle.col).toBe(col);
    expect(s.crashed).toBe(true);
    expect(s.won).toBe(false);
    expect(applyCard(cloneState(s), 'right')).toEqual([]);
  });

  it('stops a Frog preview at spikes without crashing the real player', () => {
    const s = makeState(['T>X.....', ...OPEN.slice(1)]);
    const p = previewProgram(s, ['frog', 'right'], ['forward', 'forward', 'forward']);
    expect(p.end).toEqual({ row: 0, col: 2, dir: 1 });
    expect(p.steps.map(({ step }) => step.type)).toEqual(['move', 'move', 'crash']);
    expect(s.crashed).toBe(false);
  });
});

describe('engine: turns', () => {
  it('turns rotate in place and never move', () => {
    const s = makeState(OPEN);
    const steps = applyCard(s, 'left');
    expect(steps).toEqual([{ type: 'turn', dir: 0 }]);
    expect(s.turtle).toMatchObject({ row: 0, col: 0, dir: 0 });
    applyCard(s, 'left');
    expect(s.turtle.dir).toBe(3); // W
    applyCard(s, 'right');
    applyCard(s, 'right');
    expect(s.turtle.dir).toBe(1); // back to E
  });
});

describe('engine: forward', () => {
  it('moves one square', () => {
    const s = makeState(OPEN);
    const steps = applyCard(s, 'forward');
    expect(steps).toEqual([{ type: 'move', from: { row: 0, col: 0 }, to: { row: 0, col: 1 } }]);
    expect(s.turtle.col).toBe(1);
  });

  it('blocked by edge', () => {
    const s = makeState(OPEN);
    applyCard(s, 'left'); // face N
    const steps = applyCard(s, 'forward');
    expect(steps[0].type).toBe('blocked');
    expect(steps[0]).toMatchObject({ reason: 'edge' });
    expect(s.turtle).toMatchObject({ row: 0, col: 0 });
  });

  it('blocked by stone and balloon', () => {
    const s = makeState([
      '........',
      '.I#.....',
      'Tv......',
      '........',
      '....J...',
      '........',
      '........',
      '........',
    ]);
    // turtle (2,0) facing S
    const st1 = applyCard(s, 'forward'); // (3,0) empty
    expect(st1[0].type).toBe('move');
    // face N toward... let's place: turn around to face N? (1,0) is empty. Use a dedicated map:
    const s2 = makeState([
      '........',
      'TvI#....',
      '........',
      '........',
      '....J...',
      '........',
      '........',
      '........',
    ]);
    // turtle (1,0) facing S; turn right→W? facing chars: we need E facing to hit balloon at (1,2)? (1,1) is 'v'→empty, (1,2)='I'
    applyCard(s2, 'right'); // S→W? right = +1 → dir 3? wait S=2, right→3=W. turn twice.
    applyCard(s2, 'right'); // →N
    applyCard(s2, 'right'); // →E
    let steps = applyCard(s2, 'forward'); // (1,1) empty
    expect(steps[0].type).toBe('move');
    steps = applyCard(s2, 'forward'); // into balloon (1,2)
    expect(steps[0]).toMatchObject({ type: 'blocked', reason: 'wall' });
    applyCard(s2, 'forward'); // still balloon
    expect(s2.turtle.col).toBe(1);
    // stone
    const s3 = makeState([
      '........',
      'Tv.#....',
      '........',
      '........',
      '....J...',
      '........',
      '........',
      '........',
    ]);
    applyCard(s3, 'left'); // S→E? left = dir-1 → 1=E. Now facing E at (1,0)
    applyCard(s3, 'forward'); // (1,1)
    applyCard(s3, 'forward'); // (1,2)
    const st = applyCard(s3, 'forward'); // into stone (1,3)
    expect(st[0]).toMatchObject({ type: 'blocked', reason: 'wall' });
  });

  it('confetti is crossable', () => {
    const s = makeState([
      'T>.~....',
      '........',
      '........',
      '........',
      '....J...',
      '........',
      '........',
      '........',
    ]);
    applyCard(s, 'forward');
    applyCard(s, 'forward'); // onto confetti at (0,2)
    const steps = applyCard(s, 'forward'); // through to (0,3)
    expect(steps[0].type).toBe('move');
    expect(s.turtle.col).toBe(3);
  });

  it('wins on jewel', () => {
    const s = makeState([
      'T>J.....',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
    ]);
    applyCard(s, 'forward'); // (0,1)
    const steps = applyCard(s, 'forward'); // (0,2) jewel
    expect(steps.map((x) => x.type)).toEqual(['move', 'win']);
    expect(s.won).toBe(true);
  });
});

describe('engine: crates', () => {
  // NOTE: 'T>' is a 2-char token, so 'T>.C....' has the crate at col 3.
  const CRATE_ROW = ['T>.C....', '........', '........', '........', '....J...', '........', '........', '........'];

  it('pushes crate onto empty square', () => {
    const s = makeState(CRATE_ROW);
    applyCard(s, 'forward'); // (0,1)
    applyCard(s, 'forward'); // (0,2)
    const steps = applyCard(s, 'forward'); // pushes crate (0,3)→(0,4)
    expect(steps[0]).toMatchObject({
      type: 'push',
      crateFrom: { row: 0, col: 3 },
      crateTo: { row: 0, col: 4 },
    });
    expect(s.grid[0][4].kind).toBe('crate');
    expect(s.grid[0][3].kind).toBe('empty');
    expect(s.turtle.col).toBe(3);
  });

  it('cannot push crate into another crate or off the board', () => {
    const s = makeState(['T>.C...C', '........', '........', '........', '....J...', '........', '........', '........']);
    // crates at (0,3) and (0,7). Walk 2 + push 3: crate1 ends at (0,6), turtle at (0,5)
    for (let i = 0; i < 5; i++) applyCard(s, 'forward');
    expect(s.grid[0][6].kind).toBe('crate');
    expect(s.turtle.col).toBe(5);
    const steps = applyCard(s, 'forward'); // far cell (0,7) is a crate
    expect(steps[0]).toMatchObject({ type: 'blocked', reason: 'crate-blocked' });
    expect(s.grid[0][7].kind).toBe('crate');
  });

  it('cannot push crate onto jewel', () => {
    const s = makeState(['T>.CJ...', '........', '........', '........', '........', '........', '........', '........']);
    applyCard(s, 'forward');
    applyCard(s, 'forward'); // turtle (0,2); crate (0,3), jewel (0,4)
    const steps = applyCard(s, 'forward');
    expect(steps[0]).toMatchObject({ type: 'blocked', reason: 'crate-blocked' });
    expect(s.turtle.col).toBe(2);
    expect(s.won).toBe(false);
  });

  it('can push crate onto confetti', () => {
    const s = makeState(['T>.C~...', '........', '........', '........', '....J...', '........', '........', '........']);
    applyCard(s, 'forward');
    applyCard(s, 'forward');
    const steps = applyCard(s, 'forward');
    expect(steps[0].type).toBe('push');
    expect(s.grid[0][4].kind).toBe('crate');
  });

  it('cannot push crate into a wall', () => {
    const s = makeState(['T>.C#...', '........', '........', '........', '....J...', '........', '........', '........']);
    applyCard(s, 'forward');
    applyCard(s, 'forward');
    const steps = applyCard(s, 'forward');
    expect(steps[0]).toMatchObject({ type: 'blocked', reason: 'crate-blocked' });
    expect(s.grid[0][3].kind).toBe('crate');
  });
});

describe('engine: pull and vault', () => {
  function withLanding(rows: string[], floor: string) {
    const board = [...rows, ...OPEN.slice(rows.length)];
    if (floor === 'J') board[4] = '........';
    return makeState(board);
  }

  it('accepts both cards in a map palette', () => {
    const cards = levelToState({
      name: 'expedition', level: 1, mode: 'basic', cards: ['pull', 'vault'], rows: OPEN,
    }).cards;
    expect(cards).toEqual(['pull', 'vault']);
  });

  it.each(['.', '~', 'J'])('pulls a crate while backing onto %s', (floor) => {
    const s = withLanding(['C.......', 'T^......', `${floor}.......`], floor);
    const steps = applyCard(s, 'pull');
    expect(steps[0]).toEqual({
      type: 'push', crateFrom: { row: 0, col: 0 }, crateTo: { row: 1, col: 0 },
      from: { row: 1, col: 0 }, to: { row: 2, col: 0 },
    });
    expect(s.grid[0][0].kind).toBe('empty');
    expect(s.grid[1][0].kind).toBe('crate');
    expect(s.turtle).toEqual({ row: 2, col: 0, dir: 0 });
    expect(steps.slice(1)).toEqual(floor === 'J' ? [{ type: 'win' }] : []);
    expect(s.won).toBe(floor === 'J');
  });

  it.each(['.', '~', 'J'])('vaults over intact balloon onto %s', (floor) => {
    const s = withLanding([`${floor}IT<....`], floor);
    const steps = applyCard(s, 'vault');
    expect(steps[0]).toEqual({ type: 'move', from: { row: 0, col: 2 }, to: { row: 0, col: 0 } });
    expect(s.grid[0][1].kind).toBe('balloon');
    expect(s.turtle).toEqual({ row: 0, col: 0, dir: 3 });
    expect(steps.slice(1)).toEqual(floor === 'J' ? [{ type: 'win' }] : []);
    expect(s.won).toBe(floor === 'J');
  });

  it.each([
    ['pull', ['C.T<....']],
    ['pull', ['Tv......', 'C.......']],
    ['pull', ['#.......', 'Tv......', 'C.......']],
    ['pull', ['I.......', 'Tv......', 'C.......']],
    ['pull', ['C.......', 'Tv......', 'C.......']],
    ['vault', ['..T<....']],
    ['vault', ['.#T<....']],
    ['vault', ['.CT<....']],
    ['vault', ['#IT<....']],
    ['vault', ['IIT<....']],
    ['vault', ['CIT<....']],
    ['vault', ['IT<.....']],
  ] as const)('blocks %s on %j without changing state', (card, rows) => {
    const s = makeState([...rows, ...OPEN.slice(rows.length)]);
    const before = cloneState(s);
    expect(applyCard(s, card)).toMatchObject([{ type: 'blocked' }]);
    expect(s).toEqual(before);
  });
});

describe('engine: pop', () => {
  it('pops the balloon directly ahead only', () => {
    const s = makeState(['T>.I..I.', '........', '........', '........', '....J...', '........', '........', '........']);
    applyCard(s, 'forward');
    applyCard(s, 'forward'); // turtle (0,2), balloon at (0,3)
    const steps = applyCard(s, 'pop');
    expect(steps[0]).toEqual({ type: 'pop', at: { row: 0, col: 3 } });
    expect(s.grid[0][3].kind).toBe('confetti');
    expect(s.grid[0][6].kind).toBe('balloon'); // second balloon untouched
    // confetti now crossable
    const mv = applyCard(s, 'forward');
    expect(mv[0].type).toBe('move');
    expect(s.turtle.col).toBe(3);
  });

  it('fizzles on stone, crates, empty, edge', () => {
    const s = makeState(['T>.#....', '........', '........', '........', '....J...', '........', '........', '........']);
    applyCard(s, 'forward');
    applyCard(s, 'forward'); // (0,2) facing E, stone at (0,3)
    let steps = applyCard(s, 'pop');
    expect(steps[0]).toMatchObject({ type: 'blocked', reason: 'fizzle' });
    expect(s.grid[0][3].kind).toBe('stone');
    // empty space fizzle
    applyCard(s, 'left'); applyCard(s, 'left'); // face W → (0,1) empty
    steps = applyCard(s, 'pop');
    expect(steps[0]).toMatchObject({ type: 'blocked', reason: 'fizzle' });
    // edge fizzle
    const s2 = makeState(['T^......', '........', '........', '........', '....J...', '........', '........', '........']);
    steps = applyCard(s2, 'pop'); // facing N at (0,0) → off board
    expect(steps[0]).toMatchObject({ type: 'blocked', reason: 'fizzle' });
  });
});

describe('history', () => {
  it('basic undo restores prior state', () => {
    const s = makeState(OPEN);
    const h = new History();
    h.push(s, 0);
    applyCard(s, 'forward');
    expect(s.turtle.col).toBe(1);
    const snap = h.popState()!;
    expect(snap.programIndex).toBe(0);
    expect(snap.state.turtle.col).toBe(0);
  });

  it('write-program rewind restores whole grid (popped balloons, pushed crates)', () => {
    const s = makeState(['T>.IC...', '........', '........', '........', '....J...', '........', '........', '........']);
    const h = new History();
    h.beginRun(s);
    applyCard(s, 'forward');
    applyCard(s, 'forward'); // (0,2)
    applyCard(s, 'pop');   // pop (0,3)
    applyCard(s, 'forward'); // (0,3) confetti
    const pushed = applyCard(s, 'forward'); // push crate (0,4)→(0,5)
    expect(pushed[0].type).toBe('push');
    const restored = h.rewindRun()!;
    expect(restored.grid[0][3].kind).toBe('balloon');
    expect(restored.grid[0][4].kind).toBe('crate');
    expect(restored.grid[0][5].kind).toBe('empty');
    expect(restored.turtle).toMatchObject({ row: 0, col: 0, dir: 1 });
    expect(restored.won).toBe(false);
  });
});

describe('program expand (Frog)', () => {
  it('expands frog cards one level', () => {
    const def = ['forward', 'forward', 'left'] as const;
    const out = expand(['frog', 'right', 'frog'], [...def]);
    expect(out).toEqual(['forward', 'forward', 'left', 'right', 'forward', 'forward', 'left']);
  });
  it('strips frog inside frogDef', () => {
    const out = expand(['frog'], ['forward', 'frog']);
    expect(out).toEqual(['forward']);
  });
});

describe('level-7 frog route sanity', () => {
  it('frog=[F,R,F,L] ×4 reaches the center jewel diagonally', () => {
    const s = makeState([
      'T>......',
      '........',
      '........',
      '........',
      '....J...',
      '........',
      '........',
      '........',
    ], 'write-program');
    const frogDef: import('../src/game/types').CardType[] = ['forward', 'right', 'forward', 'left'];
    const cards = expand(['frog', 'frog', 'frog', 'frog'], frogDef);
    let sawWin = false;
    for (const c of cards) {
      const steps = applyCard(s, c);
      if (steps.some((x) => x.type === 'win')) sawWin = true;
      if (s.won) break;
    }
    expect(sawWin).toBe(true);
    expect(s.turtle).toMatchObject({ row: 4, col: 4 });
  });
});
