import { CardType, GameState, cloneState } from './types';

interface Snapshot {
  state: GameState;
  programIndex: number; // program position this snapshot precedes
  frogDef?: CardType[];
}

/**
 * Undo stack for the Bug button.
 * - Basic mode: pop one snapshot → undo the last played card.
 * - Write-program: restore the beginRun snapshot → rewind the whole program.
 */
export class History {
  private stack: Snapshot[] = [];
  private runStart: GameState | null = null;

  reset(): void {
    this.stack = [];
    this.runStart = null;
  }

  /** Call before executing a card at program index i. */
  push(state: GameState, programIndex: number, frogDef?: CardType[]): void {
    this.stack.push({ state: cloneState(state), programIndex, frogDef: frogDef?.slice() });
  }

  // Easy lets players reteach Frog between calls, even before a refresh.
  frogCalls(): CardType[][] {
    return this.stack.flatMap(snap => snap.frogDef ? [snap.frogDef] : []);
  }

  /** Basic-mode Bug: pop the newest snapshot (its state is a fresh clone). */
  popState(): Snapshot | null {
    return this.stack.pop() ?? null;
  }

  get length(): number {
    return this.stack.length;
  }

  /** Write-program: snapshot before a run begins. */
  beginRun(state: GameState): void {
    this.runStart = cloneState(state);
    this.stack = [];
  }

  /** Write-program: the pre-run snapshot, without consuming it. */
  peekRun(): GameState | null {
    return this.runStart;
  }

  /** Write-program: full rewind — returns the pre-run snapshot, or null. */
  rewindRun(): GameState | null {
    const s = this.runStart;
    this.runStart = null;
    return s ? cloneState(s) : null;
  }
}
