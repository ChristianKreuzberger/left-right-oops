import { History } from '../game/history';
import { canTeach, playCard, Program } from '../game/program';
import { CardType, GameMode, GameState } from '../game/types';
import { FIRST_CODER, getUnlocked, isPlaytest, LEVELS } from './screens';

const key = 'leftRightOops.refresh';

export interface Draft {
  file: string;
  mode: GameMode;
  cards: CardType[];
  frogDef: CardType[];
  frogCalls: CardType[][];
}

export function saveDraft(draft: Draft | null): void {
  try {
    if (draft) sessionStorage.setItem(key, JSON.stringify(draft));
    else sessionStorage.removeItem(key);
  } catch {
    // Storage may be unavailable in private browsing.
  }
}

export function readDraft(): { index: number; draft: Draft } | null {
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (navigation?.type !== 'reload') return null;
  try {
    const draft: Draft = JSON.parse(sessionStorage.getItem(key) ?? 'null');
    if (!draft) return null;
    const index = LEVELS.findIndex(level => level.file === draft.file);
    if (index < 0 || (!isPlaytest() && index > getUnlocked())) return null;
    if (draft.mode !== 'basic' && (draft.mode !== 'write-program' || index < FIRST_CODER)) return null;
    return { index, draft };
  } catch {
    return null;
  }
}

export function hasProgram(draft: Draft, state: GameState): boolean {
  const valid = (card: CardType) => state.cards.includes(card);
  const teachable = (cards: CardType[]) => Array.isArray(cards) &&
    (!cards.length || valid('frog')) && cards.every(card => valid(card) && canTeach(card));
  return Array.isArray(draft.cards) && draft.cards.every(valid) && teachable(draft.frogDef) &&
    Array.isArray(draft.frogCalls) && draft.frogCalls.every(teachable) &&
    (draft.mode !== 'basic' || draft.frogCalls.length === draft.cards.filter(c => c === 'frog').length) &&
    (draft.cards.length > 0 || draft.frogDef.length > 0);
}

export function restoreProgram(draft: Draft, state: GameState, program: Program, history: History): void {
  program.cards = draft.cards.slice();
  program.frogDef = draft.frogDef.slice();
  if (state.mode !== 'basic') return;

  // Easy has already played these moves. Rebuild the board, Undo and Frog bonus
  // without animating or playing sounds, using the definition at each call.
  let call = 0;
  for (const [chip, card] of program.cards.entries()) {
    const sequence = card === 'frog' ? draft.frogCalls[call++] : undefined;
    history.push(state, chip, sequence);
    for (const step of sequence ?? [card]) {
      program.recordStep(chip, step);
      Array.from(playCard(state, step));
      if (state.crashed || state.won) return;
    }
  }
}
