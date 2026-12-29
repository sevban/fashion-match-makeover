import { describe, expect, it } from 'vitest';
import { CHAPTER } from '../src/core/shop';
import { albumHtml, endingHtml, filmHtml, girlsHtml, sceneHtml, swipeHtml } from '../src/story/album';
import { GIRLS } from '../src/story/girls';
import { SCENES } from '../src/story/scenes';
import { girlFor, pictureFor, sceneFor, unlockedBy } from '../src/story/story';

describe('the story', () => {
  it('has a different adult for each of the 20 chapters', () => {
    expect(GIRLS).toHaveLength(20);
    expect(new Set(GIRLS.map((g) => g.name)).size).toBe(20);
    for (const girl of GIRLS) expect(girl.age).toBeGreaterThanOrEqual(21);
  });
  it('has a scene for all 300 levels, and never repeats one', () => {
    expect(SCENES).toHaveLength(GIRLS.length);
    expect(new Set(SCENES.flat().map((s) => s.text)).size).toBe(300);
    for (const scenes of SCENES) expect(scenes).toHaveLength(CHAPTER);
  });
  it('keeps captions short enough for a phone', () => {
    for (const { text } of SCENES.flat()) expect(text.length).toBeLessThanOrEqual(105);
  });
  it('gives each level of the first three girls its own picture', () => {
    const pictures = SCENES.slice(0, 3).flat().map((_, i) => pictureFor(i + 1));
    expect(pictures).not.toContain(null);
    expect(new Set(pictures).size).toBe(45);
  });
  it('shows the words alone while a scene has no picture', () => {
    expect(pictureFor(46)).toBeNull();
    expect(sceneHtml(46, '').split(sceneFor(46)!.text)).toHaveLength(2);
    expect(sceneHtml(46, '')).not.toContain('<img');
    expect(albumHtml(4, 46) + girlsHtml(46)).not.toContain('null');
  });
  it("ends the first three girls' stories with an animation after their last levels, and no other level", () => {
    expect(endingHtml(15)).toContain('You and Mia');
    expect(endingHtml(30)).toContain('You and Leila');
    expect(endingHtml(30)).toContain('<video');
    expect(endingHtml(45)).toContain('You and Ingrid');
    expect([1, 14, 16, 29, 44, 60].map(endingHtml)).toEqual(['', '', '', '', '', '']);
  });
  it('unlocks the next girl after every 15th level, and nobody after the last', () => {
    expect([girlFor(1), girlFor(15), girlFor(16)]).toEqual([GIRLS[0], GIRLS[0], GIRLS[1]]);
    expect([unlockedBy(14), unlockedBy(15), unlockedBy(30), unlockedBy(300)]).toEqual([undefined, GIRLS[1], GIRLS[2], undefined]);
  });
  it("lets you scroll through one girl's pictures reached so far, and no others", () => {
    const mia = swipeHtml(1, 16);
    expect(mia.match(/<li /g)).toHaveLength(CHAPTER);
    expect([mia.includes('>01/15<'), mia.includes('>15/15<'), mia.includes(sceneFor(16)!.text)]).toEqual([true, true, false]);
    const leila = swipeHtml(2, 17);
    expect(leila.match(/<li /g)).toHaveLength(2);
    expect([leila.includes('>02/15<'), leila.includes(sceneFor(17)!.text), leila.includes(sceneFor(18)!.text)]).toEqual([true, true, false]);
    // The last one has nothing to scroll on to.
    expect(leila.match(/data-do="next"/g)).toHaveLength(1);
  });

  it('shows each unlocked girl as an album, and keeps the next one a secret', () => {
    const girls = (beaten: number) => girlsHtml(beaten).match(/data-girl/g)?.length;
    expect([girls(0), girls(14), girls(15), girls(300)]).toEqual([1, 1, 2, 20]);
    expect(girlsHtml(14)).not.toContain(GIRLS[1].name);
    expect(girlsHtml(14)).toContain('Beat level 15');
    expect(girlsHtml(300)).not.toContain('secret');
  });

  it("shows only one girl's pictures reached so far in her album", () => {
    const shown = (chapter: number, beaten: number) => albumHtml(chapter, beaten).match(/data-photo/g)?.length ?? 0;
    expect([shown(1, 0), shown(1, 3), shown(1, 40), shown(2, 15), shown(2, 17)]).toEqual([0, 3, 15, 0, 2]);
  });

  it('plays an ending from the bottom of an album once all its pictures are there', () => {
    const plays = (chapter: number, beaten: number) => albumHtml(chapter, beaten).endsWith('Play ending</button>');
    expect([plays(1, 14), plays(1, 15), plays(2, 29), plays(2, 30), plays(3, 45)]).toEqual([false, true, false, true, true]);
    // The fourth girl has no ending yet.
    expect(plays(4, 60)).toBe(false);
    expect(swipeHtml(3, 45)).not.toContain('Play ending');
    expect([filmHtml(1), filmHtml(2), filmHtml(3)].map((film) => film.includes('<video'))).toEqual([false, true, true]);
    // It can be downloaded after a video, and from then on without one.
    expect([filmHtml(3), filmHtml(3, true)].map((film) => film.includes('Download, after a video'))).toEqual([true, false]);
  });
});
