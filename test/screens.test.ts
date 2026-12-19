import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getUnlocked, LEVELS, renderLevelSelect, setUnlocked } from '../src/ui/screens';

function renderButtons() {
  const buttons: { classList: Set<string>; click: () => void }[] = [];
  vi.stubGlobal('document', {
    createElement: () => {
      const button = { classList: new Set<string>(), click: () => {}, addEventListener: (_: string, callback: () => void) => { button.click = callback; } };
      return button;
    },
  });
  const onPick = vi.fn();
  renderLevelSelect({ innerHTML: '', appendChild: (button: typeof buttons[number]) => buttons.push(button) } as unknown as HTMLElement, onPick);
  return { buttons, onPick };
}

describe('playtest level selection', () => {
  let saved: Map<string, string>;

  beforeEach(() => {
    saved = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
    });
    vi.stubGlobal('window', { location: { search: '' } });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('keeps later levels locked by default', () => {
    const { buttons, onPick } = renderButtons();
    buttons.forEach((button) => button.click());
    expect(onPick.mock.calls).toEqual([[0]]);
    expect(buttons.filter((button) => button.classList.has('locked'))).toHaveLength(LEVELS.length - 1);
  });

  it('makes every level selectable without marking them completed or saving progress', () => {
    window.location.search = '?unlockAll=1';
    const { buttons, onPick } = renderButtons();
    buttons.forEach((button) => button.click());
    expect(onPick.mock.calls).toEqual(LEVELS.map((_, i) => [i]));
    expect(buttons.every((button) => !button.classList.has('locked') && !button.classList.has('done'))).toBe(true);
    expect(saved.size).toBe(0);
    expect(getUnlocked()).toBe(0);
  });

  it.each(['?unlockAll=0', '?unlockAll=false', '?unlockAll'])('requires an explicit opt-in: %s', (search) => {
    window.location.search = search;
    const { buttons, onPick } = renderButtons();
    buttons[LEVELS.length - 1].click();
    expect(onPick).not.toHaveBeenCalled();
  });

  it('retains earned progress and restores locks when the override is removed', () => {
    setUnlocked(2);
    window.location.search = '?unlockAll=1';
    setUnlocked(3);
    expect(getUnlocked()).toBe(3);
    window.location.search = '';
    const { buttons, onPick } = renderButtons();
    buttons.forEach((button) => button.click());
    expect(onPick.mock.calls).toEqual([[0], [1], [2], [3]]);
    expect(buttons.filter((button) => button.classList.has('done'))).toHaveLength(3);
  });

  it('allows playtesting when browser storage is unavailable', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('Storage blocked'); } });
    window.location.search = '?unlockAll=1';
    const { buttons, onPick } = renderButtons();
    buttons[LEVELS.length - 1].click();
    expect(onPick).toHaveBeenCalledWith(LEVELS.length - 1);
  });
});
