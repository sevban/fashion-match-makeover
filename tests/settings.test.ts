import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LEVELS } from '../src/core/levels';
import { load, store } from '../src/storage';
import { albumHtml, girlsHtml } from '../src/story/album';
import { GIRLS } from '../src/story/girls';
import { anyLevelHtml, settingsHtml } from '../src/ui';

describe('the settings for testing', () => {
  const kept = new Map<string, string>();
  beforeEach(() => vi.stubGlobal('localStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value) }));
  afterEach(() => {
    kept.clear();
    vi.unstubAllGlobals();
  });

  it('start with the albums as they were earned', () => {
    expect(load().allAlbums).toBe(false);
  });
  it('are kept with the saved game, and leave the levels beaten alone', () => {
    const save = load();
    save.stars = [3, 2];
    save.allAlbums = true;
    save.wallet.gold = 5000;
    store(save);
    expect(load()).toMatchObject({ stars: [3, 2], allAlbums: true, wallet: { gold: 5000 } });
  });
  it('show the albums switch and the gold as they are now', () => {
    const { wallet } = load();
    wallet.gold = 1234;
    expect(settingsHtml({ muted: false, voices: true, look: 'glass', buttons: 'glossy', allAlbums: true, wallet })).toMatch(/id="all-albums"[^>]*aria-checked="true"/);
    expect(settingsHtml({ muted: false, voices: true, look: 'glass', buttons: 'glossy', allAlbums: false, wallet })).toMatch(/id="all-albums"[^>]*aria-checked="false"/);
    expect(settingsHtml({ muted: false, voices: true, look: 'glass', buttons: 'glossy', allAlbums: false, wallet })).toContain('value="1234"');
  });
  it('list every level once, with the one reached marked', () => {
    const html = anyLevelHtml(7);
    expect([...html.matchAll(/data-any="(\d+)"/g)].map((m) => Number(m[1]))).toEqual(LEVELS.map((_, i) => i + 1));
    expect(html.match(/data-any="\d+"[^>]*aria-current/g)).toEqual(['data-any="7" aria-label="Level 7" aria-current']);
  });
  it('open every photo of every girl', () => {
    expect(girlsHtml(LEVELS.length).match(/data-girl=/g)).toHaveLength(GIRLS.length);
    expect(girlsHtml(LEVELS.length)).not.toContain('secret');
    for (let chapter = 1; chapter <= GIRLS.length; chapter++) expect(albumHtml(chapter, LEVELS.length)).not.toContain('empty');
  });
});

describe('the look', () => {
  const saved = (look?: string) => {
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ look }) });
    const save = load();
    vi.unstubAllGlobals();
    return save;
  };

  it('is glass until the player picks another', () => {
    expect(saved().look).toBe('glass');
    expect(saved('velvet').look).toBe('glass');
    expect(saved('metal').look).toBe('metal');
  });
  it('that is picked is marked in the settings', () => {
    expect(settingsHtml(saved('metal')).match(/data-look="\w+" aria-pressed="true"/g)).toEqual(['data-look="metal" aria-pressed="true"']);
  });
  it('of the buttons is a choice of its own', () => {
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ look: 'plain', buttons: 'metallic' }) });
    const save = load();
    vi.unstubAllGlobals();
    expect(save).toMatchObject({ look: 'plain', buttons: 'metallic' });
    expect(settingsHtml(save)).toContain('data-style="metallic" aria-pressed="true"');
    expect(saved().buttons).toBe('glossy');
  });
});

describe('the combo voiceovers', () => {
  const saved = (game: object) => {
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(game) });
    const save = load();
    vi.unstubAllGlobals();
    return save;
  };

  it('are on until the player turns them off, also in a game saved before the setting', () => {
    expect(saved({}).voices).toBe(true);
    expect(saved({ voices: false }).voices).toBe(false);
  });
  it('have a switch, which waits while all sound is off', () => {
    const switchOf = (game: object) => settingsHtml(saved(game)).match(/<button id="voices"[^>]*>/)![0];
    expect(switchOf({})).toContain('aria-checked="true"');
    expect(switchOf({})).not.toContain('disabled');
    expect(switchOf({ voices: false })).toContain('aria-checked="false"');
    expect(switchOf({ muted: true })).toContain('disabled');
  });
});
