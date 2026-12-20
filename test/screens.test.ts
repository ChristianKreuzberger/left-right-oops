import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canGoHome, earnedItems, getDifficulty, getUnlocked, hasSeenCoderIntro, LEVELS, recordGrade,
  getStats, markMovesSeen, needsMovesIntro, renderLevelSelect, setDifficulty, setUnlocked, totalScore,
} from '../src/ui/screens';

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

  it('totals only current levels and keeps the best run even within a grade band', () => {
    const file = LEVELS[0].file;
    saved.set('leftRightOops.grades', JSON.stringify({
      [file]: 'A', [LEVELS[1].file]: { grade: 'A+', moves: 12 }, obsolete: 'S',
    }));
    expect(totalScore()).toBe(180);
    recordGrade(file, 90, 10);
    recordGrade(file, 80, 11);
    expect(totalScore()).toBe(190);
    expect(getStats(file)).toEqual({ grade: 'A', score: 90, moves: 10 });
    recordGrade(file, 110, 8);
    expect(totalScore()).toBe(210);
    expect(getStats(file)?.grade).toBe('S');
  });

  it('awards one item per distinct A-or-better level, including older saves', () => {
    saved.set('leftRightOops.grades', JSON.stringify({ [LEVELS[0].file]: 'A', obsolete: 'A+' }));
    expect(earnedItems()).toBe(1);
    recordGrade(LEVELS[0].file, 'A+', 9);
    recordGrade(LEVELS[1].file, 'B', 12);
    expect(earnedItems()).toBe(1);
    recordGrade(LEVELS[1].file, 'A+', 8);
    recordGrade(LEVELS[2].file, 'S', 5);
    recordGrade(LEVELS[2].file, 'C', 20);
    expect(earnedItems()).toBe(3);
  });

  it('shows the first moves once without unlocking Levels or skipping the Coder lesson', () => {
    expect(needsMovesIntro()).toBe(true);
    markMovesSeen();
    expect(needsMovesIntro()).toBe(false);
    expect(canGoHome()).toBe(false);
    expect(hasSeenCoderIntro()).toBe(false);
  });

  it('skips the first moves for playtesting and existing saves', () => {
    window.location.search = '?unlockAll=1';
    expect(needsMovesIntro()).toBe(false);
    window.location.search = '';
    setUnlocked(1);
    expect(needsMovesIntro()).toBe(false);
  });

  it('opens Home only after the first win or in explicit playtest mode', () => {
    expect(canGoHome()).toBe(false);
    window.location.search = '?unlockAll=1';
    expect(canGoHome()).toBe(true);
    window.location.search = '';
    setUnlocked(1);
    expect(canGoHome()).toBe(true);
  });

  it.each(['easy', 'coder'])('ignores legacy %s and scopes mode changes to level 6+', (legacy) => {
    saved.set('leftRightOops.difficulty', legacy);
    setUnlocked(10);
    expect(hasSeenCoderIntro()).toBe(false);
    LEVELS.forEach((_, i) => expect(getDifficulty(i)).toBe(i < 5 ? 'easy' : 'coder'));
    setDifficulty('coder');
    expect(hasSeenCoderIntro()).toBe(true);
    expect(getDifficulty(4)).toBe('easy');
    setDifficulty('easy');
    expect(getDifficulty(5)).toBe('easy');
    expect(getDifficulty(9)).toBe('easy');
    expect(hasSeenCoderIntro()).toBe(true);
  });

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

  it('keeps progress and mode in memory when storage writes fail', async () => {
    vi.resetModules();
    const { setUnlocked, getUnlocked, setDifficulty, hasSeenCoderIntro, getDifficulty } =
      await import('../src/ui/screens');
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw Error('blocked'); } });
    setUnlocked(5);
    setUnlocked(1);
    expect(getUnlocked()).toBe(5);
    setDifficulty('coder');
    expect(hasSeenCoderIntro()).toBe(true);
    setDifficulty('easy');
    expect(getDifficulty(5)).toBe('easy');
  });
});
