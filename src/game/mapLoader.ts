import {
  BOARD_SIZE,
  Cell,
  CardType,
  Direction,
  GameState,
  LevelDef,
} from './types';

const VALID_CARDS: CardType[] = ['forward', 'left', 'right', 'pop', 'frog', 'pull', 'vault', 'loop'];

const DIR_CHARS = ['^', '>', 'v', '<'] as const;
const DIR_FROM_CHAR: Record<string, Direction> = {
  '^': 0, // N
  '>': 1, // E
  v: 2,   // S
  '<': 3, // W
};

function cellFromChar(ch: string): Cell {
  switch (ch) {
    case '.': return { kind: 'empty' };
    case '#': return { kind: 'stone' };
    case 'I': return { kind: 'balloon' };
    case 'C': return { kind: 'crate' };
    case 'X': return { kind: 'spikes' };
    case '~': return { kind: 'confetti' };
    case 'J': return { kind: 'jewel' };
    default:
      throw new Error(
        `Unknown map character "${ch}". Valid: . # I C X ~ J and T> T^ T< Tv for the turtle.`,
      );
  }
}

/**
 * Validate a LevelDef and produce a GameState. Throws on invalid maps.
 *
 * Row format: exactly BOARD_SIZE chars per row; the turtle start is the
 * two-char token 'T' + facing char ('T>' = turtle facing east). The facing
 * char occupies its own cell, which is treated as empty.
 */
export function levelToState(def: LevelDef): GameState {
  if (typeof def.name !== 'string' || !def.name) throw new Error('Map needs a "name".');
  if (def.mode !== 'basic' && def.mode !== 'write-program')
    throw new Error(`Map "${def.name}": mode must be "basic" or "write-program".`);
  if (!Array.isArray(def.cards) || def.cards.length === 0)
    throw new Error(`Map "${def.name}": "cards" must be a non-empty array.`);
  for (const c of def.cards) {
    if (!VALID_CARDS.includes(c))
      throw new Error(`Map "${def.name}": unknown card "${c}".`);
  }
  if (def.cards.includes('frog') && !def.frogEnabled)
    console.warn(`Map "${def.name}": "frog" card listed but frogEnabled is false.`);
  if (!Array.isArray(def.rows) || def.rows.length !== BOARD_SIZE)
    throw new Error(`Map "${def.name}": "rows" must have exactly ${BOARD_SIZE} strings.`);

  const grid: Cell[][] = [];
  let turtle: GameState['turtle'] | null = null;
  let jewelCount = 0;
  let balloonCount = 0;

  for (let r = 0; r < BOARD_SIZE; r++) {
    const row = def.rows[r];
    if (typeof row !== 'string' || row.length !== BOARD_SIZE)
      throw new Error(
        `Map "${def.name}": row ${r} must be ${BOARD_SIZE} chars, got ${JSON.stringify(row)}.`,
      );
    const cells: Cell[] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      const ch = row[c];
      if (ch === 'T') {
        const facing = row[c + 1];
        if (c + 1 >= BOARD_SIZE || !(facing in DIR_FROM_CHAR))
          throw new Error(
            `Map "${def.name}" row ${r} col ${c}: 'T' must be followed by a facing char (${DIR_CHARS.join(' ')}).`,
          );
        if (turtle)
          throw new Error(`Map "${def.name}": more than one turtle found.`);
        turtle = { row: r, col: c, dir: DIR_FROM_CHAR[facing] };
        cells.push({ kind: 'empty' });
        cells.push({ kind: 'empty' }); // the facing char's cell is empty floor
        c++; // consume the direction char
        continue;
      }
      if (facingCharsOnly(ch))
        throw new Error(
          `Map "${def.name}" row ${r} col ${c}: stray facing char "${ch}" — write the turtle as T${ch}.`,
        );
      const cell = cellFromChar(ch);
      if (cell.kind === 'balloon') balloonCount++;
      if (cell.kind === 'jewel') jewelCount++;
      cells.push(cell);
    }
    grid.push(cells);
  }

  if (!turtle)
    throw new Error(
      `Map "${def.name}": no turtle start. Write it as T> T^ T< or Tv inside a row.`,
    );
  if (jewelCount !== 1)
    throw new Error(`Map "${def.name}": exactly one jewel 'J' required, found ${jewelCount}.`);
  if (def.cards.includes('pop') && balloonCount === 0)
    console.warn(`Map "${def.name}": pop in palette but no balloons on the board.`);

  return {
    grid,
    turtle,
    won: false,
    crashed: false,
    mode: def.mode,
    cards: [...def.cards],
  };
}

function facingCharsOnly(ch: string): boolean {
  return ch === '^' || ch === '>' || ch === 'v' || ch === '<';
}

/** Fetch + parse + validate a map file. */
export async function loadLevel(url: string): Promise<{ def: LevelDef; state: GameState }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load map ${url} (HTTP ${res.status}).`);
  const def = (await res.json()) as LevelDef;
  return { def, state: levelToState(def) };
}
