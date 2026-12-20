import { CardType, GameState } from '../game/types';
import { levelToState, loadLevel } from '../game/mapLoader';
import { History } from '../game/history';
import { Program, canTeach, expandChips, playCard } from '../game/program';
import { previewProgram } from '../game/preview';
import { gradeForScore, scoreFor } from '../game/grades';
import { World } from '../render/world';
import { wait } from '../render/anim';
import { ensureAudio, toggleMuted } from '../audio/audio';
import { setMusicEnabled, startMusic } from '../audio/music';
import { read, save } from './storage';
import { sfx } from '../audio/sfx';
import { initLanguage, text, translatedLevel } from './i18n';
import { customizationEnabled, showCharacters } from './characters';
import { Palette } from './palette';
import { setupPlayback } from './playback';
import { ProgramLine } from './programLine';
import { Draft, hasProgram, readDraft, restoreProgram, saveDraft } from './refresh';
import { enableTileDrag, Slot } from './tileDrag';
import {
  LEVELS,
  FIRST_CODER,
  canGoHome,
  earnedItems,
  getDifficulty,
  hasSeenCoderIntro,
  isPlaytest,
  markMovesSeen,
  needsMovesIntro,
  setDifficulty,
  renderLevelSelect,
  renderSettings,
  setUnlocked,
  recordGrade,
  totalScore,
  showScreen,
  hideScreens,
  toast,
} from './screens';

const $ = (id: string) => document.getElementById(id)!;

export class GameController {
  private modePicker = $('play-mode') as HTMLSelectElement;
  private playbackSpeed = setupPlayback($('btn-run'), () => void this.onRun(), () => !this.busy && !this.won);
  private palette: Palette;
  private programLine: ProgramLine;
  private frogLine: ProgramLine;
  private program = new Program();
  private history = new History();

  private levelIdx = -1;
  private state: GameState | null = null;
  private rawDef: import('../game/types').LevelDef | null = null;

  private busy = false;
  private running = false;
  private abortRun = false;
  private needsRewind = false;
  private editingFrog = false;
  private won = false;
  private takenCount = 0;   // leading chips whose steps already executed
  private preRunTaken = 0;  // takenCount snapshot for Bug rewind
  private showHelp = false; // 💡 path preview; kept across levels

  constructor(private world: World) {
    this.palette = new Palette($('palette'), (c) => void this.onCard(c));
    this.programLine = new ProgramLine($('program-line'));
    this.frogLine = new ProgramLine($('frog-line'));
    enableTileDrag($('bottom-bar'), this.program, (card, source, target) =>
      this.editTiles(source, { ...target, card }));
  }

  init(): void {
    // Modal dialogs sit above the HUD, even above fixed-position elements.
    const badge = document.querySelector('.total-score')!;
    for (const overlay of document.querySelectorAll('dialog, .screen')) {
      overlay.prepend(badge.cloneNode(true));
    }
    this.refreshScore();
    initLanguage(() => {
      this.palette.translate();
      $('frog-line').dataset.hint = text.emptyFrog;
      if (!$('screen-levelselect').classList.contains('hidden')) {
        this.goHome();
      } else if (this.rawDef) {
        this.renderLevelTitle();
        if (!$('moves-intro').hasAttribute('open')) this.showHint();
      }
    });
    this.palette.translate();
    $('frog-line').dataset.hint = text.emptyFrog;
    const resume = readDraft();
    const launch = () => this.loadLevel(resume?.index ?? 0, resume?.draft);
    window.addEventListener('pagehide', () => {
      // Keep the original draft if the player refreshes again before answering.
      if (!this.state || $('restore-program').hasAttribute('open')) return;
      saveDraft(this.won || $('hud').classList.contains('hidden') ? null : {
        file: LEVELS[this.levelIdx].file,
        mode: this.state.mode,
        cards: this.program.cards,
        frogDef: this.program.frogDef,
        frogCalls: this.history.frogCalls(),
      });
    });
    const retry = $('btn-retry') as HTMLButtonElement;
    retry.addEventListener('click', async () => {
      retry.disabled = true;
      await launch();
      retry.disabled = false;
    });
    $('btn-bug').addEventListener('click', () => void this.onBug());
    $('btn-reset').addEventListener('click', () => void this.resetLevel());
    $('btn-home').addEventListener('click', () => this.goHome());
    const switchMode = (next: 'easy' | 'coder') => {
      if (!this.rawDef) return;
      setDifficulty(next);
      this.rawDef.mode = next === 'easy' ? 'basic' : 'write-program';
      void this.resetLevel();
    };
    this.modePicker.addEventListener('change', () => {
      if (!this.rawDef || this.levelIdx < FIRST_CODER || this.busy || this.won) return;
      const next = this.modePicker.value === 'easy' ? 'easy' : 'coder';
      if (this.program.length || this.program.frogDef.length) {
        this.modePicker.value = this.rawDef.mode === 'basic' ? 'easy' : 'coder';
        $('confirm-switch').onclick = () => switchMode(next);
        ($('switch-mode') as HTMLDialogElement).showModal();
      } else {
        switchMode(next);
      }
    });
    const music = $('btn-music');
    const musicKey = 'leftRightOops.music';
    if (read(musicKey) === 'off') {
      setMusicEnabled(false);
      music.setAttribute('aria-pressed', 'false');
    }
    music.addEventListener('click', () => {
      const enabled = music.getAttribute('aria-pressed') !== 'true';
      setMusicEnabled(enabled);
      music.setAttribute('aria-pressed', String(enabled));
      save(musicKey, enabled ? 'on' : 'off');
    });
    $('btn-mute').addEventListener('click', () => {
      ensureAudio();
      $('btn-mute').textContent = toggleMuted() ? '🔇' : '🔊';
    });
    $('btn-frog-edit').addEventListener('click', () => {
      if (this.editingFrog) void this.onCard('frog');
      else this.setFrogEdit(true);
    });
    $('frog-label').addEventListener('click', () => this.setFrogEdit(true));
    $('program-label').addEventListener('click', () => this.setFrogEdit(false));
    $('frog-line').addEventListener('click', event => {
      if (event.target === event.currentTarget && !this.program.frogDef.length) this.setFrogEdit(true);
    });
    $('btn-help').addEventListener('click', () => this.toggleHelp());
    $('btn-next-level').addEventListener('click', () => void this.loadLevel(this.levelIdx + 1));
    $('btn-play-again').addEventListener('click', () => void this.resetLevel());
    $('btn-win-home').addEventListener('click', () => this.goHome());
    const crash = $('crash') as HTMLDialogElement;
    crash.addEventListener('cancel', event => event.preventDefault());
    $('btn-restart').addEventListener('click', () => {
      crash.close();
      void this.resetLevel();
    });
    $('btn-crash-home').addEventListener('click', () => {
      crash.close();
      this.goHome();
    });
    if (isPlaytest() && !resume) this.goHome();
    else void launch();
  }

  private setBusy(busy: boolean): void {
    this.busy = busy;
    if (!busy) this.showFrogStep(null);
    $('bottom-bar').classList.toggle('busy', busy);
    this.palette.setEnabled(!busy, this.editingFrog);
    for (const id of ['btn-frog-edit', 'frog-label', 'program-label']) {
      ($(id) as HTMLButtonElement).disabled = busy;
    }
    this.modePicker.disabled = busy;
    ($('btn-character') as HTMLButtonElement).disabled = busy;
    ($('btn-home') as HTMLButtonElement).disabled = busy;
  }

  private goHome(): void {
    if (!canGoHome() || this.busy) return;
    saveDraft(null);
    renderSettings($('settings-row'));
    renderLevelSelect($('level-buttons'), (i) => void this.loadLevel(i));
    showScreen('screen-levelselect');
    $('hud').classList.add('hidden');
  }

  async loadLevel(idx: number, draft?: Draft): Promise<void> {
    if (idx < 0 || idx >= LEVELS.length) return;
    try {
      const { def, state } = await loadLevel(`maps/${LEVELS[idx].file}`);
      const mode = draft?.mode ?? (getDifficulty(idx) === 'coder' ? 'write-program' : 'basic');
      def.mode = mode;
      state.mode = mode;
      this.levelIdx = idx;
      this.rawDef = def;
      this.startState(state, !draft, draft);
    } catch (e) {
      console.error(e);
      if (!this.state && (!isPlaytest() || draft)) showScreen('screen-retry');
      else toast(text.failed);
    }
  }

  private renderLevelTitle(): void {
    const level = LEVELS[this.levelIdx];
    const local = translatedLevel(level);
    $('level-title').textContent = `${level.icon} ${local?.name ?? local?.label ?? this.rawDef?.name}`;
  }

  private showHint(): void {
    const note = translatedLevel(LEVELS[this.levelIdx])?.hint ?? this.rawDef?.legendNote;
    if (note) toast(note, this.state?.cards.includes('loop') ? 5500 : 5000);
  }

  private startState(state: GameState, entering = false, draft?: Draft): void {
    const launching = !this.state && !isPlaytest() && this.levelIdx === 0;
    this.state = state;
    $('bottom-bar').classList.toggle('coder', state.mode === 'write-program');
    this.program.clear();
    this.history.reset();
    this.needsRewind = false;
    this.setBusy(false);
    this.setFrogEdit(false);
    this.running = false;
    this.abortRun = false;
    this.won = false;
    this.takenCount = 0;
    this.preRunTaken = 0;

    this.world.syncFromState(state);
    this.palette.configure(state.cards);
    this.renderProgram();
    this.renderFrogLine();

    this.renderLevelTitle();
    $('btn-home').classList.toggle('hidden', !canGoHome());
    $('hud-language').classList.toggle('hidden', canGoHome());
    this.modePicker.classList.toggle('hidden', this.levelIdx < FIRST_CODER);
    this.modePicker.value = state.mode === 'basic' ? 'easy' : 'coder';
    $('btn-run').classList.toggle('hidden', state.mode !== 'write-program');
    $('btn-help').classList.toggle('hidden', state.mode !== 'write-program');
    $('btn-run').classList.remove('attention');
    $('btn-bug').classList.remove('attention');
    const frogOn = this.state.cards.includes('frog') && !!this.rawDef?.frogEnabled;
    $('frog-line-wrap').classList.toggle('hidden', !frogOn);
    $('program-label').classList.toggle('hidden', !frogOn);
    hideScreens();
    $('hud').classList.remove('hidden');
    const introduce = () => this.showLevelIntro(state, entering);
    if (draft && hasProgram(draft, state)) this.offerRestore(draft, state);
    else if (launching) showCharacters(introduce);
    else introduce();
  }

  private offerRestore(draft: Draft, state: GameState): void {
    const dialog = $('restore-program') as HTMLDialogElement;
    $('restore-level').textContent = $('level-title').textContent;
    dialog.addEventListener('cancel', event => event.preventDefault());
    dialog.addEventListener('close', () => {
      if (dialog.returnValue === 'restore') {
        restoreProgram(draft, state, this.program, this.history);
        if (state.mode === 'basic') {
          this.world.syncFromState(state);
        } else if (this.program.length) {
          $('btn-run').classList.add('attention');
        }
        this.renderProgram();
        this.renderFrogLine();
        if (state.crashed) return this.onCrash();
        if (state.won) return void this.onWin();
      }
      this.showHint();
    }, { once: true });
    dialog.showModal();
  }

  private showLevelIntro(state: GameState, entering: boolean): void {
    const lesson = () => {
      if (entering && LEVELS[this.levelIdx].file === 'level-12-loading-dock.json') {
        ($('pull-intro') as HTMLDialogElement).showModal();
      } else if (entering && LEVELS[this.levelIdx].file === 'level-16-keep-going.json') {
        this.showLoopIntro(state);
      } else if (entering && LEVELS[this.levelIdx].file === 'level-13-ice-crossing.json') {
        ($('vault-intro') as HTMLDialogElement).showModal();
      } else {
        this.showHint();
      }
    };
    const firstMoves = this.levelIdx === 0 && needsMovesIntro();
    if (firstMoves || (state.mode === 'write-program' && !hasSeenCoderIntro())) {
      const intro = $(firstMoves ? 'moves-intro' : 'coder-intro') as HTMLDialogElement;
      intro.addEventListener('close', () => {
        if (firstMoves) markMovesSeen();
        else setDifficulty('coder');
        document.querySelector<HTMLButtonElement>('#palette .card-forward')?.focus();
        lesson();
      }, { once: true });
      intro.showModal();
    } else {
      lesson();
    }
  }

  private showLoopIntro(state: GameState): void {
    const dialog = $('loop-intro') as HTMLDialogElement;
    const track = $('loop-track');
    const feedback = $('loop-feedback');
    const { start, end } = previewProgram(state, ['loop'], []);
    const distance = end.col - start.col;
    const player = $('btn-character').firstElementChild!.cloneNode();
    track.replaceChildren(player);
    feedback.textContent = '';
    dialog.returnValue = '';
    for (let step = 1; step <= distance; step++) {
      const square = document.createElement('button');
      square.textContent = String(step);
      square.onclick = () => {
        const stopped = step === distance;
        feedback.textContent = stopped ? text.loopStop : text.loopMore;
        for (const cell of track.querySelectorAll('button')) {
          cell.classList.toggle('reached', Number(cell.textContent) <= step);
        }
        if (stopped) {
          for (const cell of track.querySelectorAll('button')) cell.disabled = true;
          $('try-loop').focus();
        }
      };
      track.append(square);
    }
    track.append('🧱');
    dialog.addEventListener('close', async () => {
      document.querySelector<HTMLButtonElement>('#palette .card-loop')?.focus();
      if (dialog.returnValue === 'try') {
        await this.onCard('loop');
        toast(text.loopNext, 5000);
      }
    }, { once: true });
    dialog.showModal();
  }

  async resetLevel(): Promise<void> {
    if (!this.rawDef || this.busy) return;
    ensureAudio();
    sfx.cardPlace();
    try {
      this.startState(levelToState(this.rawDef));
    } catch (e) {
      console.error(e);
    }
  }

  // ---------- card play ----------

  private async onCard(card: CardType): Promise<void> {
    if (this.busy || !this.state || this.won || this.state.crashed) return;
    if (card === 'frog' && !this.program.frogDef.length) {
      this.setFrogEdit(!this.editingFrog);
      return;
    }
    if (card === 'frog' && this.editingFrog) {
      this.setFrogEdit(false);
    } else if (this.editingFrog) {
      if (canTeach(card)) {
        this.editTiles(null, { line: 'frogDef', index: this.program.frogDef.length, card }, true);
      }
      return;
    }

    if (this.state.mode === 'write-program') {
      this.editTiles(null, { line: 'cards', index: this.program.length, card }, true);
      return;
    }

    // Basic mode: append and execute immediately.
    startMusic();
    sfx.cardPlace();
    this.program.add(card);
    this.renderProgram(true);
    const chip = this.program.length - 1;
    this.history.push(this.state, chip, card === 'frog' ? this.program.frogDef : undefined);
    this.setBusy(true);
    if (card === 'loop' || card === 'frog') this.programLine.highlight(chip);
    for (const { card: c, frogIndex } of expandChips([card], this.program.frogDef)) {
      await this.animateCard(c, chip, frogIndex);
      if (this.state.won || this.state.crashed) break;
    }
    this.programLine.clearHighlight();
    this.setBusy(false);
    if (this.state.crashed) this.onCrash();
    else if (this.state.won) void this.onWin();
  }

  private showFrogStep(index: number | null): void {
    this.world.showFrog(index !== null);
    $('bottom-bar').classList.toggle('playing-frog', index !== null);
    this.frogLine.highlight(index);
  }

  private async animateCard(card: CardType, chip: number, frogIndex?: number): Promise<void> {
    if (!this.state) return;
    this.world.playbackSpeed = this.state.mode === 'write-program' ? this.playbackSpeed() : 1;
    // Keep the marker through the pause between steps of the same replay.
    this.showFrogStep(frogIndex ?? null);
    this.program.recordStep(chip, card);
    for (const { steps, check } of playCard(this.state, card)) {
      if (check) {
        this.programLine.showLoop(chip, check.count, check.blocked);
        await this.world.showLoopCheck(check.at, check.blocked);
      }
      await this.world.animateSteps(steps, sfx, this.state);
      if (this.abortRun) break;
    }
  }

  private onCrash(): void {
    this.palette.setEnabled(false);
    this.world.showPreview(null);
    $('toast').classList.add('hidden');
    ($('crash') as HTMLDialogElement).showModal();
  }

  // ---------- bug ----------

  private async onBug(): Promise<void> {
    if (!this.state || this.state.crashed) return;
    ensureAudio();
    startMusic();

    // Stop after the current movement, including inside a loop.
    if (this.busy) {
      if (this.running) {
        this.abortRun = true;
        sfx.boing();
      }
      return;
    }

    if (this.state.mode === 'write-program') {
      if (this.needsRewind) {
        await this.rewind();
      } else {
        toast(text.write);
        sfx.boing();
      }
      return;
    }

    // basic mode: undo last card
    const snap = this.history.popState();
    if (!snap) {
      toast(text.empty);
      sfx.boing();
      return;
    }
    sfx.bug();
    this.program.cards.length = snap.programIndex;
    this.program.rewindFrom(snap.programIndex);
    this.state = snap.state;
    this.renderProgram();
    this.setBusy(true);
    await this.world.bugWiggle();
    this.world.syncFromState(this.state);
    this.setBusy(false);
  }

  private async rewind(): Promise<void> {
    const s = this.history.rewindRun();
    if (!s || !this.state) return;
    this.needsRewind = false;
    $('btn-bug').classList.remove('attention');
    sfx.bug();
    this.setBusy(true);
    await this.world.bugWiggle();
    this.state = s;
    this.takenCount = this.preRunTaken;
    this.world.syncFromState(this.state);
    this.renderProgram();
    this.setBusy(false);
    toast(text.fixed);
  }

  // ---------- write-program run ----------

  private async onRun(): Promise<void> {
    if (this.busy || !this.state || this.state.mode !== 'write-program' || this.won || this.state.crashed) return;
    if (this.editingFrog) this.setFrogEdit(false);
    if (this.program.length === 0) {
      toast(text.add);
      sfx.boing();
      return;
    }
    ensureAudio();
    startMusic();

    if (this.needsRewind) {
      const s = this.history.rewindRun();
      if (s) {
        this.state = s;
        this.needsRewind = false;
        this.takenCount = this.preRunTaken;
        this.world.syncFromState(this.state);
      }
    }
    this.preRunTaken = this.takenCount;

    // expand frog cards, remembering which main-line chip each card came
    // from. Chips marked "taken" are skipped — the turtle resumes where it
    // stopped (after a mid-run 🐞 interrupt).
    const flat = expandChips(this.program.cards, this.program.frogDef, this.takenCount);
    this.program.rewindFrom(this.takenCount);
    if (flat.length === 0) {
      toast(text.done, 3000);
      sfx.boing();
      return;
    }

    this.history.beginRun(this.state);
    $('btn-run').classList.remove('attention');
    this.setBusy(true);
    this.running = true;
    this.abortRun = false;
    this.refreshPreview();

    let lastChip = this.takenCount - 1;
    for (const [i, { card, chip, frogIndex }] of flat.entries()) {
      if (this.abortRun) break;
      this.programLine.highlight(chip);
      await this.animateCard(card, chip, frogIndex);
      if (flat[i + 1]?.chip !== chip || this.state.won || this.state.crashed) {
        this.programLine.markTaken(chip);
      }
      lastChip = chip;
      if (this.state.won || this.state.crashed) break;
      if (this.abortRun) break;
      await wait(140 / this.world.playbackSpeed); // breathing room between cards
    }

    this.programLine.clearHighlight();
    this.setBusy(false);
    this.running = false;

    if (this.state.crashed) {
      this.onCrash();
    } else if (this.abortRun && !this.state.won) {
      // interrupted by 🐞 — turtle STAYS put; executed chips stay marked ✓
      this.abortRun = false;
      this.takenCount = lastChip + 1;
      this.needsRewind = false;
      this.renderProgram();
      toast(text.stopped, 3200);
    } else if (this.state.won) {
      void this.onWin();
    } else {
      this.takenCount = this.program.length;
      this.needsRewind = true;
      $('btn-bug').classList.add('attention');
      this.renderProgram();
      toast(text.almost, 3000);
    }
  }

  // ---------- win ----------

  private refreshScore(): void {
    const total = String(totalScore());
    for (const value of document.querySelectorAll('.total-score span')) value.textContent = total;
  }

  private async onWin(): Promise<void> {
    if (this.won) return;
    this.won = true;
    this.modePicker.disabled = true;
    this.refreshPreview();
    setUnlocked(this.levelIdx + 1);
    const moves = this.program.length + this.program.frogDef.length;
    const min = this.rawDef?.minMoves;
    const bonus = this.program.frogBonus;
    const { turns, usedFrog } = this.program;
    const score = scoreFor(moves - bonus, min);
    const bonusPoints = score - scoreFor(moves, min);
    const grade = gradeForScore(score);
    const previous = earnedItems();
    recordGrade(LEVELS[this.levelIdx].file, score, moves);
    this.refreshScore();
    $('btn-reward').classList.toggle('hidden', !customizationEnabled || earnedItems() === previous);
    await wait(1600); // let confetti fly
    if (!this.won || $('hud').classList.contains('hidden')) return;
    $('btn-home').classList.remove('hidden');
    $('hud-language').classList.add('hidden');
    $('win-subtitle').textContent =
      this.state?.mode === 'write-program'
        ? text.coded
        : text.found;
    const hasFrog = this.state?.cards.includes('frog');
    const targetLabel = hasFrog || grade === 'S' ? text.known : text.best;
    const beatTarget = min !== undefined && moves < min;
    const badge = (label: string, icon: string, value: string | number, style = '') =>
      `<span class="stat ${style}" role="img" aria-label="${label}: ${value}" title="${label}">` +
      `${icon}<b>${value}</b></span>`;
    $('win-stats').innerHTML =
      `<span class="stat-row">` +
      badge(text.turns, '👣', turns) +
      badge(text.written, '<i class="card-stack"></i>', moves) +
      (min !== undefined ? badge(targetLabel, '🎯', min) : '') +
      `</span>` +
      (hasFrog ? `<span class="stat frog-stat ${usedFrog ? 'played' : ''}" role="img" ` +
        `aria-label="${text.usedFrog}: ${usedFrog ? text.yes : text.no}` +
        (bonus ? `, ${text.frogBonus}: -${bonus} ${text.card}, +${bonusPoints} ${text.points}` : '') +
        `">🐸 ${usedFrog ? '✅' : '—'}` +
        (bonus ? `<i class="card-stack"></i> -${bonus}` : '') +
        (bonusPoints ? ` ⭐ +${bonusPoints}` : '') + '</span>' : '') +
      `<span class="stat-row results">` +
      badge(text.score, '⭐', score, 'run-score') +
      badge(text.grade, beatTarget ? '🌟' : '🏅', grade, `grade-${grade.replace('+', 'plus')}`) +
      `</span>`;
    $('btn-next-level').style.display = this.levelIdx + 1 < LEVELS.length ? '' : 'none';
    showScreen('screen-win');
  }

  // ---------- program line rendering ----------

  private editTiles(source: Slot | null, target: (Slot & { card: CardType }) | null, popLast = false): void {
    if (this.busy || this.won || !this.state || this.state.crashed || !this.rawDef) return;
    if (target && source?.line === target.line) {
      if (source.index < target.index) target.index--;
      if (source.index === target.index) return;
    }
    const changesFrog = source?.line === 'frogDef' || target?.line === 'frogDef';
    const changesProgram = source?.line === 'cards' || target?.line === 'cards';
    // Only edits affecting executed steps invalidate the paused board.
    const rewind = [source, target].some(slot => slot?.line === 'cards' && slot.index < this.takenCount)
      || (changesFrog && this.program.cards.slice(0, this.takenCount).includes('frog'));
    if (rewind) {
      this.state = levelToState(this.rawDef);
      this.history.reset();
      this.program.rewindFrom(0);
      this.takenCount = this.preRunTaken = 0;
      this.needsRewind = false;
      $('btn-bug').classList.remove('attention');
      this.world.syncFromState(this.state);
    }
    if (source?.line === 'cards') this.program.removeAt(source.index);
    else if (source) this.program.frogDef.splice(source.index, 1);
    if (target) this.program[target.line].splice(target.index, 0, target.card);
    startMusic();
    sfx.cardPlace();
    if (changesProgram || rewind) {
      this.renderProgram(popLast && changesProgram);
      $('btn-run').classList.toggle('attention', !this.needsRewind && this.program.length > 0);
    }
    if (changesFrog) this.renderFrogLine(popLast);
  }

  private renderProgram(popLast = false): void {
    const isBasic = this.state?.mode === 'basic';
    this.programLine.render(this.program.cards, {
      popLast,
      taken: (i) => i < this.takenCount,
      onRemove: index => isBasic ? void this.onBug() : this.editTiles({ line: 'cards', index }, null),
      removable: (i) => !isBasic || i === this.program.length - 1,
    });
    this.refreshPreview();
  }

  private renderFrogLine(popLast = false): void {
    this.frogLine.render(this.program.frogDef, {
      popLast,
      onRemove: index => this.editTiles({ line: 'frogDef', index }, null),
    });
    this.refreshPreview();
  }

  // ---------- 💡 help: path preview (coder mode) ----------

  private toggleHelp(): void {
    ensureAudio();
    sfx.cardPlace();
    this.showHelp = !this.showHelp;
    $('btn-help').classList.toggle('on', this.showHelp);
    $('btn-help').setAttribute('aria-pressed', String(this.showHelp));
    this.refreshPreview();
    toast(this.showHelp ? text.helpOn : text.helpOff, 1500);
  }

  private refreshPreview(): void {
    const s = this.state;
    if (!s || !this.showHelp || s.mode !== 'write-program' || this.won) {
      this.world.showPreview(null);
      return;
    }
    // During a run, and after one that missed the jewel, the turtle is away
    // from where the program starts: ▶️ rewinds to the pre-run snapshot
    // first. Preview from there, so the trail shows the whole program.
    const fromRunStart = this.running || this.needsRewind;
    const base = (fromRunStart && this.history.peekRun()) || s;
    const from = fromRunStart ? this.preRunTaken : this.takenCount;
    const p = previewProgram(base, this.program.cards, this.program.frogDef, from);
    // No ghost while the real turtle is walking the trail, or when it would
    // just sit exactly on top of the real turtle.
    const t = s.turtle;
    const moved = p.end.row !== t.row || p.end.col !== t.col || p.end.dir !== t.dir;
    this.world.showPreview(p, !this.running && moved);
  }

  private setFrogEdit(editing: boolean): void {
    if (this.busy || (editing && !this.state?.cards.includes('frog'))) return;
    this.editingFrog = editing;
    $('bottom-bar').classList.toggle('editing-frog', editing);
    $('frog-label').setAttribute('aria-pressed', String(editing));
    $('program-label').setAttribute('aria-pressed', String(!editing));
    this.palette.setEnabled(true, editing);
  }
}
