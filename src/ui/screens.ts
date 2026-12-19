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
  { file: 'level-7-frog.json',        icon: '🐸', label: 'Function Frog' },
  { file: 'level-8-fort.json',        icon: '🏰', label: 'Ice Fort' },
  { file: 'level-9-delivery.json',    icon: '🚚', label: 'Delivery' },
  { file: 'level-10-snake.json',      icon: '🐍', label: 'The Snake' },
  { file: 'level-11-frozen-stairs.json', icon: '🥶', label: 'Frozen Stairs' },
];

const PROGRESS_KEY = 'robotTurtles.unlocked';
const DIFF_KEY = 'robotTurtles.difficulty';
const GRADES_KEY = 'robotTurtles.grades';

function readGrades(): Record<string, Grade> {
  try {
    return JSON.parse(localStorage.getItem(GRADES_KEY) ?? '{}') as Record<string, Grade>;
  } catch {
    return {};
  }
}

export function getGrade(file: string): Grade | null {
  return readGrades()[file] ?? null;
}

/** Record a finished run; keeps the best grade ever earned for the level. */
export function recordGrade(file: string, grade: Grade): Grade {
  const grades = readGrades();
  const best = grades[file] ? betterGrade(grades[file], grade) : grade;
  grades[file] = best;
  try {
    localStorage.setItem(GRADES_KEY, JSON.stringify(grades));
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
    { d: 'easy', icon: '🐣', name: 'Easy', hint: 'turtle moves each card' },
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
  vlabel.textContent = 'Turtle voice:';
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
    const grade = getGrade(lvl.file);
    b.innerHTML = `
      <span class="lvl-icon">${lvl.icon}</span>
      <span class="lvl-num">${i + 1}</span>
      <span class="lvl-name">${lvl.label}</span>` +
      (grade ? `<span class="lvl-grade grade-${grade.replace('+', 'plus')}">${grade}</span>` : '');
    if (i <= unlocked || unlockAll) {
      b.addEventListener('click', () => onPick(i));
    }
    container.appendChild(b);
  });
}

export function showScreen(id: string): void {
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
