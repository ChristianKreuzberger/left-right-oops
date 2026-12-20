import { read, save } from './storage';

const key = 'leftRightOops.playbackSpeed';
const speeds = [0.5, 1, 2, 3, 4];
const holdMs = 500;

export function setupPlayback(run: HTMLElement, play: () => void, canOpen: () => boolean) {
  const picker = document.getElementById('speed-picker') as HTMLDialogElement;
  const options = document.getElementById('speed-options')!;
  const saved = Number(read(key));
  let speed = speeds.includes(saved) ? saved : 1;

  function refresh() {
    run.dataset.speed = `${speed}×`;
    for (const button of options.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(Number(button.value) === speed));
    }
  }

  for (const value of speeds) {
    const button = document.createElement('button');
    button.value = String(value);
    button.textContent = `${value}×`;
    button.addEventListener('click', () => {
      speed = value;
      save(key, button.value);
      refresh();
      picker.close();
    });
    options.append(button);
  }
  refresh();

  function open() {
    if (!canOpen() || !run.offsetWidth) return;
    picker.showModal();
    options.querySelector<HTMLButtonElement>('[aria-pressed=true]')!.focus();
  }

  let timer: number;
  let started: number | undefined;
  function cancel() {
    clearTimeout(timer);
    started = undefined;
  }
  run.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    started = event.timeStamp;
    timer = window.setTimeout(open, holdMs);
  });
  run.addEventListener('pointerup', event => {
    // A slow render frame can delay the timer until after release.
    if (started !== undefined && event.timeStamp - started >= holdMs && !picker.open) open();
    cancel();
  });
  run.addEventListener('pointerleave', cancel);
  run.addEventListener('pointercancel', cancel);
  window.addEventListener('blur', cancel);
  run.addEventListener('contextmenu', event => event.preventDefault());
  run.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      open();
    }
  });
  run.addEventListener('click', () => {
    if (!picker.open) play();
  });
  return () => speed;
}
