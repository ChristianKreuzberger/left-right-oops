/** Pure game-model types. No Three.js imports allowed in src/game/. */

export type Direction = 0 | 1 | 2 | 3; // N, E, S, W

export const DIRS: readonly { dr: number; dc: number }[] = [
  { dr: -1, dc: 0 }, // 0 N (row decreases)
  { dr: 0, dc: 1 },  // 1 E
  { dr: 1, dc: 0 },  // 2 S
  { dr: 0, dc: -1 }, // 3 W
];

export type CardType = 'forward' | 'left' | 'right' | 'pop' | 'frog' | 'pull' | 'vault' | 'loop';

export type Cell =
  | { kind: 'empty' }
  | { kind: 'stone' }
  | { kind: 'balloon' }
  | { kind: 'confetti' }
  | { kind: 'crate' }
  | { kind: 'spikes' }
  | { kind: 'jewel' };

export type CellKind = Cell['kind'];

export interface Pos {
  row: number;
  col: number;
}

export interface TurtleState extends Pos {
  dir: Direction;
}

export type GameMode = 'basic' | 'write-program';

export interface GameState {
  grid: Cell[][]; // [row][col], row 0 = north edge
  turtle: TurtleState;
  won: boolean;
  crashed: boolean;
  mode: GameMode;
  cards: CardType[]; // enabled palette
}

/** JSON map file format (public/maps/*.json) */
export interface LevelDef {
  name: string;
  level: number;
  mode: GameMode;
  cards: CardType[];
  frogEnabled?: boolean;
  legendNote?: string;
  /** Minimum number of cards needed to win (computed by tools/solve.ts). */
  minMoves?: number;
  rows: string[];
}

/** Atomic step for the animator. Produced by engine.applyCard. */
export type StepResult =
  | { type: 'move'; from: Pos; to: Pos }
  | { type: 'turn'; dir: Direction }
  | { type: 'push'; crateFrom: Pos; crateTo: Pos; from: Pos; to: Pos }
  | { type: 'pop'; at: Pos }
  | { type: 'crash' }
  | { type: 'blocked'; reason: 'wall' | 'edge' | 'crate-blocked' | 'fizzle' | 'missing-target'; at: Pos }
  | { type: 'win' };

export const BOARD_SIZE = 8;

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

export function cloneState(state: GameState): GameState {
  return {
    grid: state.grid.map((row) => row.map((c) => ({ ...c }) as Cell)),
    turtle: { ...state.turtle },
    won: state.won,
    crashed: state.crashed,
    mode: state.mode,
    cards: [...state.cards],
  };
}
