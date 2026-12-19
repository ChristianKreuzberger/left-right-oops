import { messages } from './messages';
import { levelText } from './levelText';
import type { LevelEntry } from './screens';
import { read, save } from './storage';

export type Language = keyof typeof messages;
const languages: Record<Language, string> = { en: 'English', de: 'Deutsch', it: 'Italiano' };
const key = 'leftRightOops.language';

function supported(value: string | null): value is Language {
  return value !== null && Object.prototype.hasOwnProperty.call(languages, value);
}

export function chooseLanguage(saved: string | null, preferred: readonly string[]): Language {
  if (supported(saved)) return saved;
  for (const tag of preferred) {
    const language = tag.toLowerCase().split('-')[0];
    if (supported(language)) return language;
  }
  return 'en';
}

let language: Language = 'en';
export let text = messages.en;

export function translatedLevel(level: LevelEntry) {
  return language === 'en' ? undefined : levelText[language][level.file];
}

function applyLanguage(next: Language): void {
  language = next;
  text = messages[next];
  document.documentElement.lang = next;
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a.boards')) {
    link.href = `./left-right-oops-${next}.pdf`;
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-text]')) {
    el.textContent = text[el.dataset.text as keyof typeof text];
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-title]')) {
    el.title = text[el.dataset.title as keyof typeof text];
    el.setAttribute('aria-label', el.title);
  }
  for (const picker of document.querySelectorAll<HTMLSelectElement>('.language')) {
    picker.value = next;
  }
}

export function initLanguage(onChange: () => void): void {
  for (const picker of document.querySelectorAll<HTMLSelectElement>('.language')) {
    for (const [code, name] of Object.entries(languages)) {
      const option = new Option(picker.id === 'hud-language' ? code.toUpperCase() : name, code);
      option.lang = code;
      picker.add(option);
    }
    picker.addEventListener('change', () => {
      if (!supported(picker.value)) return;
      save(key, picker.value);
      applyLanguage(picker.value);
      onChange();
    });
  }
  applyLanguage(chooseLanguage(read(key), navigator.languages.length ? navigator.languages : [navigator.language]));
}
