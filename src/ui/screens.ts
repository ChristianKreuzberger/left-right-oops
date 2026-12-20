/** DOM screens: level select, win screen, toast. */
import { Grade, MIN_SCORE, gradeForScore } from '../game/grades';
import { read, save } from './storage';
import { text, translatedLevel } from './i18n';

export const LEVELS = [
  { file: 'level-1-open.json',        icon: '🤖', label: 'First Steps' },
  { file: 'level-2-ice.json',         icon: '🎈', label: 'Balloons' },
  { file: 'level-3-laser.json',       icon: '💥', label: 'Pop' },
  { file: 'level-4-stone.json',       icon: '🪨', label: 'Stone Walls' },
  { file: 'level-5-crates.json',      icon: '📦', label: 'Crates' },
  { file: 'level-6-write-open.json',  icon: '▶️', label: 'Write Program' },
  { file: 'level-6-write-mixed.json', icon: '🧱', label: 'Program + Stuff' },
  { file: 'level-7-frog.json',        icon: '🐸', label: 'Frog Replay' },
  { file: 'level-8-fort.json',        icon: '🏰', label: 'Balloon Fort' },
  { file: 'level-9-delivery.json',    icon: '🚚', label: 'Delivery' },
  { file: 'level-10-snake.json',      icon: '🐍', label: 'The Snake' },
  { file: 'level-11-frozen-stairs.json', icon: '🎈', label: 'Balloon Stairs' },
  { file: 'level-12-loading-dock.json', icon: '🧲', label: 'Loading Dock' },
  { file: 'level-13-ice-crossing.json', icon: '🪽', label: 'Balloon Crossing' },
  { file: 'level-14-double-lock.json', icon: '🔐', label: 'Double Lock' },
  { file: 'level-16-keep-going.json', icon: '🔁', label: 'Keep Going!' },
  { file: 'level-17-stretch.json', icon: '📏', label: 'Stretch the Path' },
  { file: 'level-18-early-turn.json', icon: '🚦', label: 'Turn Early' },
  { file: 'level-15-fatal-bug.json', icon: '💥', label: 'Fatal Bug' },
] as const;
export type LevelEntry = typeof LEVELS[number];

const PROGRESS_KEY = 'leftRightOops.unlocked';
const MOVES_KEY = 'leftRightOops.movesSeen';
export const FIRST_CODER = 5;
// First written on intro dismissal. Old global preferences don't apply.
const DIFF_KEY = 'leftRightOops.level6PlusMode';
const GRADES_KEY = 'leftRightOops.grades';

/** Best result ever earned on a level. `moves` may be missing for stats
 *  recorded before move counts were tracked. */
export interface LevelStats {
  grade: Grade;
  score: number;
  moves?: number;
}

function readStats(): Record<string, LevelStats> {
  try {
    const raw = JSON.parse(read(GRADES_KEY) ?? '{}') as Record<string, LevelStats | Grade>;
    const stats: Record<string, LevelStats> = {};
    for (const [file, v] of Object.entries(raw)) {
      const grade = typeof v === 'string' ? v : v?.grade;
      if (!Object.prototype.hasOwnProperty.call(MIN_SCORE, grade)) continue;
      const score = typeof v !== 'string' && Number.isSafeInteger(v.score) && v.score >= MIN_SCORE.C
        ? v.score : MIN_SCORE[grade];
      stats[file] = { grade: gradeForScore(score), score };
      if (typeof v !== 'string' && Number.isSafeInteger(v.moves)) stats[file].moves = v.moves;
    }
    return stats;
  } catch {
    return {};
  }
}

export function getStats(file: string): LevelStats | null {
  return readStats()[file] ?? null;
}

export function earnedItems(): number {
  const stats = readStats();
  return LEVELS.filter(({ file }) => ['A', 'A+', 'S'].includes(stats[file]?.grade)).length;
}

export function totalScore(): number {
  const stats = readStats();
  return LEVELS.reduce((sum, { file }) => sum + (stats[file]?.score ?? 0), 0);
}

export function recordGrade(file: string, result: Grade | number, moves: number): LevelStats {
  const score = typeof result === 'number' ? result : MIN_SCORE[result];
  const stats = readStats();
  const prev = stats[file];
  if (prev && (prev.score > score || (prev.score === score && (prev.moves ?? Infinity) <= moves))) {
    return prev;
  }
  const best = { grade: gradeForScore(score), score, moves };
  stats[file] = best;
  save(GRADES_KEY, JSON.stringify(stats));
  return best;
}

/** 'easy' = turtle moves after every card; 'coder' = write all, then ▶️ Run. */
export type Difficulty = 'easy' | 'coder';

export function needsMovesIntro(): boolean {
  return !canGoHome() && read(MOVES_KEY) !== '1';
}

export function markMovesSeen(): void {
  save(MOVES_KEY, '1');
}

export function hasSeenCoderIntro(): boolean {
  const mode = read(DIFF_KEY);
  return mode === 'easy' || mode === 'coder';
}

export function getDifficulty(idx: number): Difficulty {
  return idx < FIRST_CODER || read(DIFF_KEY) === 'easy' ? 'easy' : 'coder';
}

export function setDifficulty(d: Difficulty): void {
  save(DIFF_KEY, d);
}

function renderDifficulty(container: HTMLElement): void {
  const label = document.createElement('strong');
  label.id = 'difficulty-label';
  label.textContent = text.mode;
  const diff = document.createElement('div');
  diff.className = 'seg';
  diff.setAttribute('role', 'group');
  diff.setAttribute('aria-labelledby', label.id);
  const diffOpts: { d: Difficulty; icon: string; name: string; hint: string }[] = [
    { d: 'easy', icon: '🐣', name: text.easy, hint: text.easyHint },
    { d: 'coder', icon: '🧠', name: text.coder, hint: text.coderHint },
  ];
  for (const o of diffOpts) {
    const b = document.createElement('button');
    const selected = getDifficulty(FIRST_CODER) === o.d;
    b.className = 'seg-btn' + (selected ? ' on' : '');
    b.setAttribute('aria-pressed', String(selected));
    b.innerHTML = `${o.icon} ${o.name}<span class="seg-hint">${o.hint}</span>`;
    b.addEventListener('click', () => {
      setDifficulty(o.d);
      renderSettings(container);
      container.querySelector<HTMLButtonElement>('.seg-btn.on')?.focus();
    });
    diff.appendChild(b);
  }

  container.append(label, diff);
}

export function renderSettings(container: HTMLElement): void {
  container.innerHTML = '';
  if (hasSeenCoderIntro() && (isPlaytest() || getUnlocked() >= FIRST_CODER)) {
    renderDifficulty(container);
  }
}

export function getUnlocked(): number {
  return Math.max(0, parseInt(read(PROGRESS_KEY) ?? '0', 10) || 0);
}

export function setUnlocked(levelIdx: number): void {
  if (levelIdx > getUnlocked()) save(PROGRESS_KEY, String(levelIdx));
}

export function isPlaytest(): boolean {
  return new URLSearchParams(window.location.search).get('unlockAll') === '1';
}

export function canGoHome(): boolean {
  return isPlaytest() || getUnlocked() > 0;
}

export function renderLevelSelect(
  container: HTMLElement,
  onPick: (idx: number) => void,
): void {
  container.innerHTML = '';
  const unlocked = getUnlocked();
  const unlockAll = isPlaytest();
  LEVELS.forEach((lvl, i) => {
    const b = document.createElement('button');
    b.className = 'level-btn';
    if (i > unlocked && !unlockAll) b.classList.add('locked');
    if (i < unlocked) b.classList.add('done');
    const stats = getStats(lvl.file);
    if (stats && (stats.grade === 'A+' || stats.grade === 'S')) b.classList.add('mastered');
    b.innerHTML = `
      <span class="lvl-icon">${lvl.icon}</span>
      <span class="lvl-num">${i + 1}</span>
      <span class="lvl-name">${translatedLevel(lvl)?.label ?? lvl.label}</span>` +
      (stats
        ? `<span class="lvl-score">${stats.score} ${text.points}</span>` +
          `<span class="lvl-grade grade-${stats.grade.replace('+', 'plus')}">${stats.grade}</span>` +
          (stats.moves !== undefined ? `<span class="lvl-moves" role="img" aria-label="${text.written}: ${stats.moves}"><i class="card-stack"></i>${stats.moves}</span>` : '')
        : '');
    if (i <= unlocked || unlockAll) {
      b.addEventListener('click', () => onPick(i));
    }
    container.appendChild(b);
  });
}

export function showScreen(id: string): void {
  document.getElementById('toast')?.classList.add('hidden');
  document.querySelectorAll('.screen').forEach((s) => s.classList.add('hidden'));
  document.getElementById(id)?.classList.remove('hidden');
}

export function hideScreens(): void {
  document.querySelectorAll('.screen').forEach((s) => s.classList.add('hidden'));
}

let toastTimer: number | null = null;
export function toast(msg: string, ms = 2200): void {
  const el = document.getElementById('toast')!;
  el.textContent = msg;
  el.classList.remove('hidden');
  if (toastTimer !== null) clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.add('hidden'), ms);
}
