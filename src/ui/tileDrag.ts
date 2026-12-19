import { canTeach, Program } from '../game/program';
import { CardType } from '../game/types';

export type Slot = { line: 'cards' | 'frogDef'; index: number };

export function enableTileDrag(
  bar: HTMLElement,
  program: Program,
  drop: (card: CardType, source: Slot | null, target: Slot) => void,
): void {
  const lines = {
    cards: bar.querySelector<HTMLElement>('#program-line')!,
    frogDef: bar.querySelector<HTMLElement>('#frog-line')!,
  };
  bar.addEventListener('pointerdown', start => {
    const tile = (start.target as Element).closest<HTMLElement>('.chip, .card-btn:enabled');
    if (!tile || !start.isPrimary || start.button !== 0 || bar.classList.contains('busy')) return;
    const coder = bar.classList.contains('coder');
    const line = tile.parentElement === lines.cards ? 'cards' : 'frogDef';
    const source: Slot | null = tile.classList.contains('chip')
      ? { line, index: [...lines[line].children].indexOf(tile) } : null;
    const card = source ? program[source.line][source.index] : tile.dataset.card as CardType;
    const destinations = (['cards', 'frogDef'] as const).filter(key =>
      key === 'cards' ? coder : canTeach(card) && lines.frogDef.offsetWidth > 0);
    if (!destinations.length || (!coder && source?.line === 'cards')) return;

    const events = new AbortController();
    const options = { signal: events.signal };
    let ghost: HTMLElement | undefined;
    let marker: HTMLElement | undefined;
    let scroll = 0;
    let panFrom: number | undefined;
    tile.setPointerCapture(start.pointerId);

    function locate(e: PointerEvent): Slot | null {
      cancelAnimationFrame(scroll);
      marker?.classList.remove('drop-before', 'drop-end');
      for (const key of destinations) {
        const row = lines[key];
        const rect = row.getBoundingClientRect();
        if (e.clientY < rect.top || e.clientY > rect.bottom ||
            e.clientX < rect.left || e.clientX > rect.right) continue;
        const dx = e.clientX < rect.left + 18 ? -6 : e.clientX > rect.right - 18 ? 6 : 0;
        if (dx && row.scrollWidth > row.clientWidth) {
          scroll = requestAnimationFrame(() => {
            row.scrollLeft += dx;
            locate(e);
          });
        }
        const next = [...row.children].find(child => {
          const box = child.getBoundingClientRect();
          return e.clientX < box.left + box.width / 2;
        });
        marker = (next ?? row.lastElementChild ?? row) as HTMLElement;
        marker.classList.add(next ? 'drop-before' : 'drop-end');
        return { line: key, index: next ? [...row.children].indexOf(next) : row.children.length };
      }
      return null;
    }

    bar.addEventListener('pointermove', e => {
      if (e.pointerId !== start.pointerId) return;
      const dx = e.clientX - start.clientX;
      const dy = e.clientY - start.clientY;
      if (panFrom !== undefined) {
        lines[line].scrollLeft = panFrom - dx;
        return;
      }
      if (!ghost) {
        if (Math.hypot(dx, dy) < 7) return;
        // Route the release click to the bar, not the tile's tap-to-delete handler.
        bar.setPointerCapture(e.pointerId);
        // Keep quick horizontal swipes for scrolling long programs. Hold to reorder.
        const row = lines[line];
        if (source && e.pointerType === 'touch' && row.scrollWidth > row.clientWidth &&
            e.timeStamp - start.timeStamp < 180 && Math.abs(dx) > 2 * Math.abs(dy)) {
          panFrom = row.scrollLeft;
          row.scrollLeft = panFrom - dx;
          return;
        }
        ghost = tile.cloneNode(true) as HTMLElement;
        ghost.classList.remove('pop-in', 'taken');
        ghost.classList.add('drag-ghost');
        document.body.append(ghost);
        tile.classList.add('drag-source');
        destinations.forEach(key => lines[key].classList.add('drop-row'));
      }
      ghost.style.left = `${e.clientX}px`;
      ghost.style.top = `${e.clientY}px`;
      locate(e);
    }, options);

    const finish = (e: PointerEvent) => {
      if (e.pointerId !== start.pointerId) return;
      const target = ghost && e.type === 'pointerup' && tile.isConnected ? locate(e) : null;
      events.abort();
      cancelAnimationFrame(scroll);
      marker?.classList.remove('drop-before', 'drop-end');
      destinations.forEach(key => lines[key].classList.remove('drop-row'));
      tile.classList.remove('drag-source');
      ghost?.remove();
      if (target) drop(card, source, target);
    };
    window.addEventListener('pointerup', finish, options);
    window.addEventListener('pointercancel', finish, options);
  });
}
