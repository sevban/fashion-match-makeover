import { afterEach, describe, expect, it, vi } from 'vitest';
import { SPOTS } from '../src/city/places';
import { WORDS } from '../src/core/combo';
import { LESSONS } from '../src/core/lessons';
import { CHAPTERS, LEVELS } from '../src/core/levels';
import { PRACTICES, practice } from '../src/core/practice';
import { SHOP } from '../src/core/shop';
import { deviceLanguage, setLanguage, t, tr } from '../src/lang';
import { TURKISH } from '../src/lang/tr';
import { TURKISH_CONTENT } from '../src/lang/trContent';
import { TURKISH_STORY } from '../src/lang/trStory';
import { load } from '../src/storage';
import { sceneHtml } from '../src/story/album';
import { GIRLS } from '../src/story/girls';
import { SCENES } from '../src/story/scenes';
import { goalText, goalsText, settingsHtml } from '../src/ui';

const all: Record<string, string> = { ...TURKISH, ...TURKISH_CONTENT, ...TURKISH_STORY };
const texts = [
  ...LEVELS.flatMap(({ tip }) => tip ?? []),
  practice(PRACTICES[0]).level.tip!,
  ...LESSONS.flatMap(({ name, steps }) => [name, ...steps.map(({ say }) => say)]),
  ...CHAPTERS.map(({ brings }) => brings),
  ...PRACTICES.map(({ name }) => name),
  ...SPOTS.map(({ name }) => name),
  ...Object.values(SHOP).flatMap(({ name, about }) => [name, about]),
  ...WORDS.flat(),
  'Shuffle!',
  ...GIRLS.flatMap(({ job, about }) => [job, about]),
  ...SCENES.flat().map(({ text }) => text),
];

afterEach(() => {
  setLanguage('en');
  vi.unstubAllGlobals();
});

describe('Turkish', () => {
  // Text that changes in English needs its Turkish changed too, in src/lang.
  it('has every text of the levels, lessons, city, shop and story', () => {
    expect(texts.filter((text) => !Object.hasOwn(all, text))).toEqual([]);
  });
  it('has nothing left over from text that has changed', () => {
    const used = new Set(texts);
    expect(Object.keys({ ...TURKISH_CONTENT, ...TURKISH_STORY }).filter((text) => !used.has(text))).toEqual([]);
  });
  it('fills in the same values as the English', () => {
    const values = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const [english, turkish] of Object.entries(all)) expect(values(turkish), english).toEqual(values(english));
  });
  it('has every word in the page itself', async () => {
    const { default: page } = await import('../index.html?raw');
    const tags = [...page.matchAll(/<\w+[^>]*>[^<]*/g)].map((m) => m[0]);
    const words = tags.flatMap((tag) => [
      ...(/ data-t[ >]/.test(tag) ? [tag.slice(tag.indexOf('>') + 1)] : []),
      ...(tag.includes(' data-t-label') ? [/aria-label="([^"]*)"/.exec(tag)![1]] : []),
    ]);
    expect(words.length).toBeGreaterThan(15);
    expect(words.filter((word) => !Object.hasOwn(all, word))).toEqual([]);
  });
  it('keeps captions short enough for a phone', () => {
    for (const { text } of SCENES.flat()) expect(TURKISH_STORY[text].length, TURKISH_STORY[text]).toBeLessThanOrEqual(105);
  });
  it('says the goals with the verb last', () => {
    setLanguage('tr');
    const level = LEVELS[0];
    expect(goalsText(level)).toBe('10 gül topla');
    expect(goalsText({ ...level, goals: [{ type: 'collect', kind: 0, count: 5 }, { type: 'clear', obstacle: 'door', count: 2 }] })).toBe('5 gül topla ve 2 kapı temizle');
    expect(goalsText({ ...level, goals: [{ type: 'send', count: 9 }] })).toBe('Portallardan 9 parça geçir');
    expect(goalText({ type: 'collect', kind: 0, count: 5 }, 1)).toBe('1 gül');
  });
  it('shows on the screens once it is picked', () => {
    setLanguage('tr');
    expect(t('Level {n}', { n: 7 })).toBe('Seviye 7');
    expect(sceneHtml(1, '')).toContain(tr(SCENES[0][0].text));
    const html = settingsHtml(load());
    expect(html).toContain('Ayarlar');
    expect(html).toMatch(/data-language="tr" aria-pressed="true"/);
    // The voiceovers are in English only, so there is nothing to switch.
    expect(html).not.toContain('id="voices"');
    setLanguage('en');
    expect(settingsHtml(load())).toContain('id="voices"');
  });
});

describe('the language', () => {
  const device = (...languages: string[]) => vi.stubGlobal('navigator', { languages });
  it('is the one of the device until the player picks another', () => {
    device('tr-TR', 'en-US');
    expect([deviceLanguage(), load().language]).toEqual(['tr', 'tr']);
    device('de-DE', 'fr');
    expect(deviceLanguage()).toBe('en');
    device('tr-TR');
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ language: 'en' }) });
    expect(load().language).toBe('en');
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ language: 'xx' }) });
    expect(load().language).toBe('tr');
  });
});
