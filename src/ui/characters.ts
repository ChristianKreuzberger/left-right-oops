import type { Character } from '../render/characters';
import { read, save } from './storage';

const key = 'leftRightOops.character';

export function initCharacters(portraits: Map<Character, string>, select: (id: Character) => void) {
  const trigger = document.getElementById('btn-character')!;
  const dialog = document.getElementById('characters') as HTMLDialogElement;
  const options = document.getElementById('character-options')!;
  const saved = read(key) as Character;

  function choose(id: Character) {
    select(id);
    const image = new Image();
    image.src = portraits.get(id)!;
    image.alt = '';
    trigger.replaceChildren(image);
    for (const button of options.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.value === id));
    }
  }

  for (const [id, src] of portraits) {
    const button = document.createElement('button');
    button.value = id;
    const image = new Image();
    image.src = src;
    image.alt = '';
    const label = document.createElement('span');
    label.dataset.text = id;
    button.append(image, label);
    button.addEventListener('click', () => {
      choose(id);
      save(key, id);
      dialog.close();
    });
    options.append(button);
  }
  choose(portraits.has(saved) ? saved : 'turtle');
  trigger.addEventListener('click', () => {
    dialog.showModal();
    options.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
  });
}
