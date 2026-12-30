import { TURKISH } from './tr';
import { TURKISH_CONTENT } from './trContent';
import { TURKISH_STORY } from './trStory';

/** The languages in the settings, each in its own words. */
export const LANGUAGES = { en: 'English', tr: 'Türkçe' };
export type Language = keyof typeof LANGUAGES;

/** The game is written in English, and its English words are what a translation is looked up by. */
export type Words = keyof typeof TURKISH;

const CONTENT: Record<string, string> = { ...TURKISH, ...TURKISH_CONTENT, ...TURKISH_STORY };

let current: Language = 'en';
export const language = () => current;

const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, name) => String(values[name]));

/** Words of the game's own screens in the player's language. `{name}` in them stands for a value. The type check fails for words with no translation. */
export const t = (words: Words, values: Record<string, string | number> = {}): string => fill(current === 'tr' ? TURKISH[words] : words, values);

/** Text from the levels, lessons, story or shop in the player's language. A test checks that all of it is translated. */
export const tr = (text: string): string => (current === 'tr' ? CONTENT[text] ?? text : text);

/** The language of the device, for a player who hasn't picked one. */
export function deviceLanguage(): Language {
  const wanted = typeof navigator === 'undefined' ? [] : navigator.languages ?? [];
  return wanted.map((tag) => tag.slice(0, 2).toLowerCase()).find((tag): tag is Language => Object.hasOwn(LANGUAGES, tag)) ?? 'en';
}

/** From here on, everything that is drawn is in this language. */
export function setLanguage(to: Language) {
  current = to;
}

/** Puts the words that are in the page itself in the player's language: the text of `data-t`, and the label of `data-t-label`. */
export function translatePage() {
  document.documentElement.lang = current;
  for (const element of document.querySelectorAll<HTMLElement>('[data-t]')) {
    element.dataset.t ||= element.textContent;
    element.textContent = tr(element.dataset.t);
  }
  for (const element of document.querySelectorAll<HTMLElement>('[data-t-label]')) {
    element.dataset.tLabel ||= element.ariaLabel!;
    element.ariaLabel = tr(element.dataset.tLabel);
  }
}
