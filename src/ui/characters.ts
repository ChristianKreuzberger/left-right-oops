import { speak } from '../audio/voices';
import { characters, DEFAULT_CHARACTER, type Character } from '../render/characters';
import { colors, hats, lastHat, type Outfit } from '../render/outfit';
import { text } from './i18n';
import { earnedItems } from './screens';
import { read, save } from './storage';

const key = 'leftRightOops.character';
export const customizationEnabled = import.meta.env.VITE_CHARACTER_CUSTOMIZATION === 'true';

function savedOutfit(id: Character, unlocked: number): Outfit {
  const [color, item] = (read(`${key}.${id}`) ?? '').split(':');
  const hat = Number(item);
  return {
    color: colors.includes(color) ? color : 'original',
    hat: Number.isInteger(hat) && hat >= 0 && hat <= unlocked ? hat : -1,
  };
}

export function initCharacters(portrait: (id: Character, outfit: Outfit) => string,
  select: (id: Character, outfit: Outfit) => void) {
  const trigger = document.getElementById('btn-character')!;
  const dialog = document.getElementById('characters') as HTMLDialogElement;
  const options = document.getElementById('character-options')!;
  const saved = read(key) as Character;
  const ids = Object.keys(characters) as Character[];
  const portraits = new Map<Character, HTMLImageElement>();
  let current = ids.includes(saved) ? saved : DEFAULT_CHARACTER;
  let unlocked = Math.min(earnedItems(), lastHat);

  function choose(id: Character) {
    current = id;
    select(id, savedOutfit(id, unlocked));
    const image = portraits.get(id)!.cloneNode() as HTMLImageElement;
    trigger.replaceChildren(image);
    for (const demo of document.querySelectorAll<HTMLImageElement>('.demo-track img:first-child, #program-label img')) {
      demo.src = image.src;
    }
    for (const button of options.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.value === id));
    }
  }

  function finish(id: Character) {
    choose(id);
    save(key, id);
    dialog.close();
    speak(id);
  }

  for (const id of ids) {
    const button = document.createElement('button');
    button.value = id;
    const image = new Image();
    image.src = portrait(id, savedOutfit(id, unlocked));
    portraits.set(id, image);
    image.alt = '';
    const label = document.createElement('span');
    label.dataset.text = id;
    button.append(image, label);
    button.addEventListener('click', () => finish(id));
    options.append(button);
  }
  choose(current);
  trigger.addEventListener('click', () => showCharacters());
  if (!customizationEnabled) return;

  const picker = document.getElementById('picker')!;
  const editor = document.getElementById('wardrobe')!;
  const preview = document.getElementById('outfit-preview') as HTMLImageElement;
  const paint = document.getElementById('paint')!;
  const wear = document.getElementById('wear') as HTMLButtonElement;
  let editing = current;
  let draft: Outfit;

  function refresh() {
    preview.src = portrait(editing, draft);
    document.getElementById('outfit-name')!.textContent = text[editing];
    const names = text.paints.split(',');
    paint.querySelectorAll('button').forEach((button, i) => {
      button.title = names[i];
      button.setAttribute('aria-label', names[i]);
      button.setAttribute('aria-pressed', String(draft.color === button.value));
    });
    const { hat } = draft;
    wear.disabled = hat > unlocked;
    const label = hat < 0 ? text.bare : `${text[hats[hat % hats.length]]} ${Math.floor(hat / hats.length) + 1}`;
    document.getElementById('hat-name')!.textContent = (wear.disabled ? '🔒 ' : '') + label;
    document.getElementById('reward-hint')!.textContent =
      `🏆 ${unlocked}/${lastHat} ${unlocked < lastHat ? text.earn : ''}`;
  }

  for (const color of colors) {
    const button = document.createElement('button');
    button.value = color;
    if (color === 'original') button.textContent = '↺';
    else button.style.background = color;
    button.onclick = () => { draft.color = color; refresh(); };
    paint.append(button);
  }

  function toggleEditor(open: boolean) {
    picker.classList.toggle('hidden', open);
    editor.classList.toggle('hidden', !open);
    dialog.querySelector('[data-text=chooseCharacter]')!.classList.toggle('hidden', open);
    dialog.querySelector('[data-text=customize]')!.classList.toggle('hidden', !open);
  }

  function customize(reward: boolean) {
    unlocked = Math.min(earnedItems(), lastHat);
    editing = current;
    draft = savedOutfit(editing, unlocked);
    if (reward) draft.hat = unlocked;
    toggleEditor(true);
    refresh();
    wear.focus();
  }

  for (const [direction, step] of [['previous', -1], ['next', 1]] as const) {
    document.getElementById(`${direction}-character`)!.onclick = () => {
      editing = ids[(ids.indexOf(editing) + step + ids.length) % ids.length];
      draft = savedOutfit(editing, unlocked);
      refresh();
    };
    document.getElementById(`${direction}-hat`)!.onclick = () => {
      // Include the bare head, starter cap and a sneak peek at the next reward.
      const count = Math.min(lastHat, unlocked + 1) + 2;
      draft.hat = (draft.hat + 1 + step + count) % count - 1;
      refresh();
    };
  }
  wear.onclick = () => {
    save(`${key}.${editing}`, `${draft.color}:${draft.hat}`);
    portraits.get(editing)!.src = preview.src;
    finish(editing);
  };
  dialog.addEventListener('close', () => toggleEditor(false));
  const customizeButton = document.getElementById('btn-customize')!;
  customizeButton.classList.remove('hidden');
  customizeButton.onclick = () => customize(false);
  document.getElementById('btn-reward')!.onclick = () => {
    showCharacters();
    customize(true);
  };
}

export function showCharacters(onClose?: () => void) {
  const dialog = document.getElementById('characters') as HTMLDialogElement;
  if (onClose) dialog.addEventListener('close', onClose, { once: true });
  dialog.showModal();
  dialog.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
}
