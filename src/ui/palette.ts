import { CardType } from '../game/types';
import { text } from './i18n';

export const CARD_INFO: Record<CardType, { icon: string; cls: string }> = {
  forward: { icon: '⬆️', cls: 'card-forward' },
  left:    { icon: '↩️', cls: 'card-left' },
  right:   { icon: '↪️', cls: 'card-right' },
  laser:   { icon: '⚡', cls: 'card-laser' },
  frog:    { icon: '🐸', cls: 'card-frog' },
  pull:    { icon: '🧲', cls: 'card-pull' },
  vault:   { icon: '🪽', cls: 'card-vault' },
};

export class Palette {
  private buttons = new Map<CardType, HTMLButtonElement>();

  constructor(
    container: HTMLElement,
    onCard: (c: CardType) => void,
  ) {
    // fixed order
    const order: CardType[] = ['forward', 'left', 'right', 'laser', 'frog', 'pull', 'vault'];
    for (const c of order) {
      const info = CARD_INFO[c];
      const b = document.createElement('button');
      b.className = `card-btn ${info.cls}`;
      b.innerHTML = `${info.icon}<span class="card-name"></span>`;
      b.style.display = 'none';
      b.addEventListener('click', () => onCard(c));
      container.appendChild(b);
      this.buttons.set(c, b);
    }
  }

  translate(): void {
    for (const [card, button] of this.buttons) {
      const hint = card === 'pull' ? text.pullHint : card === 'vault' ? text.vaultHint : null;
      button.querySelector('.card-name')!.textContent = text[card];
      button.title = hint ? `${text[card]}: ${hint}` : text[card];
    }
  }

  /** Show only the cards enabled for this level. */
  configure(cards: CardType[]): void {
    for (const [c, b] of this.buttons) {
      b.style.display = cards.includes(c) ? '' : 'none';
    }
  }

  setEnabled(enabled: boolean): void {
    for (const b of this.buttons.values()) b.disabled = !enabled;
  }

  setCardEnabled(card: CardType, enabled: boolean): void {
    const b = this.buttons.get(card);
    if (b) b.disabled = !enabled;
  }
}
