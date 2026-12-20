import { applyCard, planForward } from './engine';
import { CardType, GameState, Pos, StepResult } from './types';

export function canTeach(card: CardType): boolean {
  return card !== 'frog' && card !== 'loop';
}

interface Beat {
  steps: StepResult[];
  check?: { at: Pos; blocked: boolean; count: number };
}

/** Advance one animation at a time so a loop can be interrupted between moves. */
export function* playCard(state: GameState, card: CardType): Generator<Beat> {
  if (card !== 'loop') {
    yield { steps: applyCard(state, card) };
    return;
  }
  // Every successful Forward advances one square in a fixed direction.
  let count = 0;
  while (!state.won && !state.crashed) {
    const next = planForward(state);
    if (next.type === 'blocked') {
      yield { steps: [], check: { at: next.at, blocked: true, count } };
      return;
    }
    yield { steps: applyCard(state, 'forward'), check: { at: next.to, blocked: false, count: ++count } };
  }
}

/**
 * The program line: the ordered list of cards the player has laid down,
 * plus the reusable Frog sequence.
 */
export class Program {
  cards: CardType[] = [];
  frogDef: CardType[] = [];
  private played: CardType[][] = [];

  clear(): void {
    this.cards = [];
    this.frogDef = [];
    this.played = [];
  }

  recordStep(chip: number, card: CardType): void {
    (this.played[chip] ??= []).push(card);
  }

  rewindFrom(chip: number): void {
    this.played.length = chip;
  }

  // One turn per executed main-line card, even for a partial Frog or loop.
  get turns(): number {
    return this.played.filter(Boolean).length;
  }

  get usedFrog(): boolean {
    return this.played.some((_, chip) => this.cards[chip] === 'frog');
  }

  get frogBonus(): number {
    // A win or interrupt can cut a replay short, and Easy allows reteaching
    // between calls. Only credit steps explained by the current definition.
    let cost = this.frogDef.length;
    let played = 0;
    this.cards.forEach((card, chip) => {
      if (card !== 'frog') return;
      cost++;
      const steps = this.played[chip];
      if (steps?.every((step, i) => step === this.frogDef[i])) played += steps.length;
    });
    return played > cost ? 1 : 0;
  }

  add(card: CardType): void {
    this.cards.push(card);
  }

  removeAt(index: number): CardType | undefined {
    this.played.splice(index, 1);
    return this.cards.splice(index, 1)[0];
  }

  removeLast(): CardType | undefined {
    return this.removeAt(this.cards.length - 1);
  }

  get length(): number {
    return this.cards.length;
  }
}

/**
 * Expand Frog cards once, ignoring nested calls.
 */
export function expand(cards: CardType[], frogDef: CardType[]): CardType[] {
  const cleanDef = frogDef.filter(canTeach);
  const out: CardType[] = [];
  for (const c of cards) {
    if (c === 'frog') out.push(...cleanDef);
    else out.push(c);
  }
  return out;
}

/** One executable card plus the main-line chip it came from. */
export interface ChipCard {
  card: CardType;
  chip: number;
  frogIndex?: number;
}

/**
 * Like expand(), but remembers which main-line chip each card came from and
 * skips the first `from` chips — those already ran before a 🐞 interrupt.
 */
export function expandChips(cards: CardType[], frogDef: CardType[], from = 0): ChipCard[] {
  const out: ChipCard[] = [];
  cards.forEach((c, chip) => {
    if (chip < from) return;
    if (c === 'frog') {
      frogDef.forEach((card, frogIndex) => {
        if (canTeach(card)) out.push({ card, chip, frogIndex });
      });
    } else {
      out.push({ card: c, chip });
    }
  });
  return out;
}
