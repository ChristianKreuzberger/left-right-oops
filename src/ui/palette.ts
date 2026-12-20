import { canTeach } from '../game/program';
import { CardType } from '../game/types';
import { text } from './i18n';

export const CARD_INFO: Record<CardType, { icon: string; cls: string }> = {
  forward: { icon: '⬆️', cls: 'card-forward' },
  left:    { icon: '↩️', cls: 'card-left' },
  right:   { icon: '↪️', cls: 'card-right' },
  pop:     { icon: '💥', cls: 'card-pop' },
  frog:    { icon: '🐸', cls: 'card-frog' },
  pull:    { icon: '🧲', cls: 'card-pull' },
  vault:   { icon: '🪽', cls: 'card-vault' },
  loop:    { icon: '🔁<span class="loop-body">⬆️🧱</span>', cls: 'card-loop' },
};

export class Palette {
  private buttons = new Map<CardType, HTMLButtonElement>();

  constructor(
    container: HTMLElement,
    onCard: (c: CardType) => void,
  ) {
    // fixed order
    const order: CardType[] = ['forward', 'left', 'right', 'pop', 'frog', 'pull', 'vault', 'loop'];
    for (const c of order) {
      const info = CARD_INFO[c];
      const b = document.createElement('button');
      b.className = `card-btn ${info.cls}`;
      b.dataset.card = c;
      b.innerHTML = `${info.icon}<span class="card-name"></span>`;
      b.style.display = 'none';
      b.addEventListener('click', () => onCard(c));
      container.appendChild(b);
      this.buttons.set(c, b);
    }
  }

  translate(): void {
    for (const [card, button] of this.buttons) {
      const hint = card === 'pop' ? text.popHint : card === 'pull' ? text.pullHint : card === 'vault' ? text.vaultHint :
        card === 'loop' ? text.loopHint : null;
      button.querySelector('.card-name')!.textContent = text[card];
      button.title = hint ? `${text[card]}: ${hint}` : text[card];
      if (hint) button.setAttribute('aria-label', button.title);
    }
  }

  /** Show only the cards enabled for this level. */
  configure(cards: CardType[]): void {
    for (const [c, b] of this.buttons) {
      b.style.display = cards.includes(c) ? '' : 'none';
    }
  }

  setEnabled(enabled: boolean, editingFrog = false): void {
    for (const [card, button] of this.buttons) {
      const excluded = editingFrog && !canTeach(card);
      button.classList.toggle('hidden', excluded && card !== 'frog');
      button.disabled = !enabled || excluded;
    }
  }
}
