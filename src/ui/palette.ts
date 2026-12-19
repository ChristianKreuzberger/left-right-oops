import { CardType } from '../game/types';

export const CARD_INFO: Record<CardType, { icon: string; name: string; cls: string; hint?: string }> = {
  forward: { icon: '⬆️', name: 'Forward', cls: 'card-forward' },
  left:    { icon: '↩️', name: 'Left',    cls: 'card-left' },
  right:   { icon: '↪️', name: 'Right',   cls: 'card-right' },
  laser:   { icon: '⚡', name: 'Laser',   cls: 'card-laser' },
  frog:    { icon: '🐸', name: 'Frog',    cls: 'card-frog' },
  pull:    { icon: '🧲', name: 'Pull',    cls: 'card-pull', hint: 'Step back with the crate in front of you.' },
  vault:   { icon: '🪽', name: 'Vault',   cls: 'card-vault', hint: 'Jump over one ice wall onto a clear square.' },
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
      b.innerHTML = `${info.icon}<span class="card-name">${info.name}</span>`;
      b.title = info.hint ? `${info.name}: ${info.hint}` : info.name;
      b.style.display = 'none';
      b.addEventListener('click', () => onCard(c));
      container.appendChild(b);
      this.buttons.set(c, b);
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
