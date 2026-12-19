import { CardType } from './types';

/**
 * The program line: the ordered list of cards the player has laid down,
 * plus the reusable Frog sequence.
 */
export class Program {
  cards: CardType[] = [];
  frogDef: CardType[] = [];
  private frogSteps: CardType[][] = [];

  clear(): void {
    this.cards = [];
    this.frogDef = [];
    this.frogSteps = [];
  }

  recordStep(chip: number, card: CardType): void {
    if (this.cards[chip] === 'frog') (this.frogSteps[chip] ??= []).push(card);
  }

  rewindFrom(chip: number): void {
    this.frogSteps.length = chip;
  }

  get frogBonus(): number {
    // A win or interrupt can cut a replay short, and Easy allows reteaching
    // between calls. Only credit steps explained by the current definition.
    let cost = this.frogDef.length;
    let played = 0;
    this.cards.forEach((card, chip) => {
      if (card !== 'frog') return;
      cost++;
      const steps = this.frogSteps[chip];
      if (steps?.every((step, i) => step === this.frogDef[i])) played += steps.length;
    });
    return played > cost ? 1 : 0;
  }

  add(card: CardType): void {
    this.cards.push(card);
  }

  removeAt(index: number): CardType | undefined {
    this.frogSteps.splice(index, 1);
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
  const cleanDef = frogDef.filter((c) => c !== 'frog');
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
}

/**
 * Like expand(), but remembers which main-line chip each card came from and
 * skips the first `from` chips — those already ran before a 🐞 interrupt.
 */
export function expandChips(cards: CardType[], frogDef: CardType[], from = 0): ChipCard[] {
  const cleanDef = frogDef.filter((c) => c !== 'frog');
  const out: ChipCard[] = [];
  cards.forEach((c, chip) => {
    if (chip < from) return;
    for (const card of c === 'frog' ? cleanDef : [c]) out.push({ card, chip });
  });
  return out;
}
