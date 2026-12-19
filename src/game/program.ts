import { CardType } from './types';

/**
 * The program line: the ordered list of cards the player has laid down,
 * plus the Function Frog sub-program (level 7).
 */
export class Program {
  cards: CardType[] = [];
  frogDef: CardType[] = [];

  clear(): void {
    this.cards = [];
    this.frogDef = [];
  }

  add(card: CardType): void {
    this.cards.push(card);
  }

  removeAt(index: number): CardType | undefined {
    return this.cards.splice(index, 1)[0];
  }

  removeLast(): CardType | undefined {
    return this.cards.pop();
  }

  get length(): number {
    return this.cards.length;
  }
}

/**
 * Expand Function Frog cards into their stored sequences (one level only —
 * a 'frog' inside frogDef is ignored/stripped, per the docs' spirit).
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
