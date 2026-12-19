import { CardType } from '../game/types';
import { text } from './i18n';
import { CARD_INFO } from './palette';

/** A row of card chips; chips are clickable for removal. */
export class ProgramLine {
  private chips: HTMLButtonElement[] = [];

  constructor(private el: HTMLElement) {}

  render(
    cards: CardType[],
    opts: {
      onRemove?: (i: number) => void;
      removable?: (i: number) => boolean;
      highlight?: number; // expanded-run chip highlight
      popLast?: boolean;
      taken?: (i: number) => boolean; // chips whose steps already executed
    } = {},
  ): void {
    this.el.innerHTML = '';
    this.chips = [];
    cards.forEach((c, i) => {
      const info = CARD_INFO[c];
      const chip = document.createElement('button');
      chip.className = `chip ${info.cls}`;
      chip.innerHTML = `${info.icon}<span class="idx">${i + 1}</span>`;
      if (c === 'loop') {
        chip.title = text.loopHint;
        chip.setAttribute('aria-label', `${i + 1}. ${text.loopHint}`);
      }
      if (opts.popLast && i === cards.length - 1) chip.classList.add('pop-in');
      if (opts.highlight === i) chip.classList.add('active-card');
      if (opts.taken?.(i)) chip.classList.add('taken');
      const canRemove = opts.onRemove && (opts.removable ? opts.removable(i) : true);
      if (canRemove) {
        chip.addEventListener('click', () => opts.onRemove!(i));
      } else {
        chip.style.cursor = 'default';
      }
      this.el.appendChild(chip);
      this.chips.push(chip);
    });
    if (opts.popLast) {
      this.el.scrollLeft = this.el.scrollWidth;
      this.el.scrollTop = this.el.scrollHeight;
    }
  }

  highlight(i: number | null): void {
    if (i !== null) this.chips[i]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    this.chips.forEach((chip, idx) => {
      chip.classList.toggle('active-card', idx === i);
    });
  }

  showLoop(i: number, count: number, blocked: boolean): void {
    const body = this.chips[i]?.querySelector('.loop-body');
    if (body) body.textContent = `${blocked ? '🧱' : '⬆️'}×${count}`;
  }

  /** Visually mark a chip as already executed (during/after a run). */
  markTaken(i: number): void {
    this.chips[i]?.classList.add('taken');
  }

  clearHighlight(): void {
    this.highlight(null);
  }
}
