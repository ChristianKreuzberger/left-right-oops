import { applyCard } from './engine';
import { expandChips } from './program';
import { CardType, GameState, StepResult, TurtleState, cloneState } from './types';

/** One step the program would take, tagged with the chip that causes it. */
export interface PreviewStep {
  chip: number;
  step: StepResult;
}

export interface ProgramPreview {
  start: TurtleState;
  steps: PreviewStep[];
  end: TurtleState;
  won: boolean;
}

/**
 * Dry-run the program on a copy of `state` (which is never mutated): the
 * same steps ▶️ Run would take, stopping at gold or spikes. Chips before `from`
 * are skipped.
 */
export function previewProgram(
  state: GameState,
  cards: CardType[],
  frogDef: CardType[],
  from = 0,
): ProgramPreview {
  const s = cloneState(state);
  const start = { ...s.turtle };
  const steps: PreviewStep[] = [];
  for (const { card, chip } of expandChips(cards, frogDef, from)) {
    for (const step of applyCard(s, card)) steps.push({ chip, step });
    if (s.won || s.crashed) break;
  }
  return { start, steps, end: { ...s.turtle }, won: s.won };
}
