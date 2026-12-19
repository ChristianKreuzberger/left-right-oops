/** DOM screens: level select, win screen, toast. */
import { VOICES, getVoice, setVoice, speakTurtle } from '../audio/voices';
import { Grade, betterGrade } from '../game/grades';

export interface LevelEntry {
  file: string;   // maps/<file>
  icon: string;
  label: string;
}

export const LEVELS: LevelEntry[] = [
  { file: 'level-1-open.json',        icon: '🐢', label: 'First Steps' },
  { file: 'level-2-ice.json',         icon: '🧊', label: 'Ice Walls' },
  { file: 'level-3-laser.json',       icon: '⚡', label: 'Lasers' },
  { file: 'level-4-stone.json',       icon: '🪨', label: 'Stone Walls' },
  { file: 'level-5-crates.json',      icon: '📦', label: 'Crates' },
  { file: 'level-6-write-open.json',  icon: '▶️', label: 'Write Program' },
  { file: 'level-6-write-mixed.json', icon: '🧱', label: 'Program + Stuff' },
  { file: 'level-7-frog.json',        icon: '🐸', label: 'Frog Replay' },
  { file: 'level-8-fort.json',        icon: '🏰', label: 'Ice Fort' },
  { file: 'level-9-delivery.json',    icon: '🚚', label: 'Delivery' },
  { file: 'level-10-snake.json',      icon: '🐍', label: 'The Snake' },
  { file: 'level-11-frozen-stairs.json', icon: '🥶', label: 'Frozen Stairs' },
  { file: 'level-12-loading-dock.json', icon: '🧲', label: 'Loading Dock' },
  { file: 'level-13-ice-crossing.json', icon: '🪽', label: 'Ice Crossing' },
  { file: 'level-14-double-lock.json', icon: '🔐', label: 'Double Lock' },
];

const PROGRESS_KEY = 'leftRightOops.unlocked';
const DIFF_KEY = 'leftRightOops.difficulty';
const GRADES_KEY = 'leftRightOops.grades';

/** Best result ever earned on a level. `moves` may be missing for stats
 *  recorded before move counts were tracked. */
export interface LevelStats {
  grade: Grade;
  moves?: number;
}

function readStats(): Record<string, LevelStats> {
  try {
    const raw = JSON.parse(localStorage.getItem(GRADES_KEY) ?? '{}') as Record<string, LevelStats | Grade>;
    const stats: Record<string, LevelStats> = {};
    for (const [file, v] of Object.entries(raw)) {
      stats[file] = typeof v === 'string' ? { grade: v } : v;
    }
    return stats;
  } catch {
    return {};
  }
}

export function getStats(file: string): LevelStats | null {
  return readStats()[file] ?? null;
}

/** Record a finished run; keeps the best grade ever earned for the level.
 *  On equal grades the lower move count wins. */
export function recordGrade(file: string, grade: Grade, moves: number): LevelStats {
  const stats = readStats();
  const prev = stats[file];
  const best: LevelStats =
    prev && betterGrade(prev.grade, grade) === prev.grade
      ? { grade: prev.grade, moves: Math.min(prev.moves ?? moves, moves) }
      : { grade, moves };
  stats[file] = best;
  try {
    localStorage.setItem(GRADES_KEY, JSON.stringify(stats));
  } catch {
    /* private mode — ignore */
  }
  return best;
}

/** 'easy' = turtle moves after every card; 'coder' = write all, then ▶️ Run. */
export type Difficulty = 'easy' | 'coder';

export function getDifficulty(): Difficulty {
  try {
    return localStorage.getItem(DIFF_KEY) === 'coder' ? 'coder' : 'easy';
  } catch {
    return 'easy';
  }
}

export function setDifficulty(d: Difficulty): void {
  try {
    localStorage.setItem(DIFF_KEY, d);
  } catch {
    /* private mode — ignore */
  }
}

/** Difficulty toggle + turtle voice picker for the level-select screen. */
export function renderSettings(container: HTMLElement): void {
  container.innerHTML = '';

  const diff = document.createElement('div');
  diff.className = 'seg';
  const diffOpts: { d: Difficulty; icon: string; name: string; hint: string }[] = [
    { d: 'easy', icon: '🐣', name: 'Easy', hint: 'animal moves after each card' },
    { d: 'coder', icon: '🧠', name: 'Coder', hint: 'write all, then ▶️' },
  ];
  for (const o of diffOpts) {
    const b = document.createElement('button');
    b.className = 'seg-btn' + (getDifficulty() === o.d ? ' on' : '');
    b.innerHTML = `${o.icon} ${o.name}<span class="seg-hint">${o.hint}</span>`;
    b.addEventListener('click', () => {
      setDifficulty(o.d);
      renderSettings(container);
    });
    diff.appendChild(b);
  }

  const vrow = document.createElement('div');
  vrow.className = 'voice-row';
  const vlabel = document.createElement('span');
  vlabel.className = 'voice-label';
  vlabel.textContent = 'Animal voice:';
  vrow.appendChild(vlabel);
  for (const v of VOICES) {
    const b = document.createElement('button');
    b.className = 'voice-btn' + (getVoice() === v.id ? ' on' : '');
    b.textContent = v.icon;
    b.title = v.name;
    b.addEventListener('click', () => {
      setVoice(v.id);
      speakTurtle();
      renderSettings(container);
    });
    vrow.appendChild(b);
  }

  container.append(diff, vrow);
}

export function getUnlocked(): number {
  try {
    return Math.max(0, parseInt(localStorage.getItem(PROGRESS_KEY) ?? '0', 10) || 0);
  } catch {
    return 0;
  }
}

export function setUnlocked(levelIdx: number): void {
  try {
    if (levelIdx > getUnlocked()) localStorage.setItem(PROGRESS_KEY, String(levelIdx));
  } catch {
    /* private mode etc. — ignore */
  }
}

export function renderLevelSelect(
  container: HTMLElement,
  onPick: (idx: number) => void,
): void {
  container.innerHTML = '';
  const unlocked = getUnlocked();
  const unlockAll = new URLSearchParams(window.location.search).get('unlockAll') === '1';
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
      <span class="lvl-name">${lvl.label}</span>` +
      (stats
        ? `<span class="lvl-grade grade-${stats.grade.replace('+', 'plus')}">${stats.grade}</span>` +
          (stats.moves !== undefined ? `<span class="lvl-moves">${stats.moves} cards</span>` : '')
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
