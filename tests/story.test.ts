import { describe, expect, it } from 'vitest';
import { CHAPTER } from '../src/core/shop';
import { albumHtml, endingHtml, photoHtml, swipeHtml } from '../src/story/album';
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
    for (const { text } of SCENES.flat()) expect(text.length).toBeLessThanOrEqual(90);
  });
  it('gives each drawn level its own picture', () => {
    const pictures = SCENES.slice(0, 2).flat().map((_, i) => pictureFor(i + 1));
    expect(pictures).not.toContain(null);
    expect(new Set(pictures).size).toBe(30);
  });
  it('shows the words alone while a scene has no picture, and nothing past the end', () => {
    expect(pictureFor(31)).toBeNull();
    expect(photoHtml(31)).toContain(sceneFor(31)!.text);
    expect(photoHtml(31)).not.toContain('<img');
    expect(albumHtml(31)).not.toContain('null');
    expect(photoHtml(301)).toBe('');
  });
  it("ends Mia's story with an animation after level 15, and no other level", () => {
    expect(endingHtml(15)).toContain('You and Mia');
    expect([1, 14, 16, 30].map(endingHtml)).toEqual(['', '', '', '']);
  });
  it('unlocks the next girl after every 15th level, and nobody after the last', () => {
    expect([girlFor(1), girlFor(15), girlFor(16)]).toEqual([GIRLS[0], GIRLS[0], GIRLS[1]]);
    expect([unlockedBy(14), unlockedBy(15), unlockedBy(30), unlockedBy(300)]).toEqual([undefined, GIRLS[1], GIRLS[2], undefined]);
  });
  it('lets you swipe through every picture reached so far, and no others', () => {
    const swipe = swipeHtml(16);
    expect(swipe.match(/<li /g)).toHaveLength(16);
    // The number counts the photos of one girl.
    expect([swipe.includes('>15/15<'), swipe.match(/>01\/15</g)?.length, swipe.includes('>16/')]).toEqual([true, 2, false]);
    expect(swipe).toContain(sceneFor(16)!.text);
    expect(swipe).not.toContain(sceneFor(17)!.text);
    // The last photo has its button twice, and the pop-up's width decides which one shows.
    expect(swipe.match(/data-do="ending"/g)).toHaveLength(2);
  });

  it('shows only the pictures and girls reached so far in the album', () => {
    const shown = (beaten: number) => albumHtml(beaten).match(/data-photo/g)?.length ?? 0;
    expect([shown(0), shown(3), shown(15)]).toEqual([0, 3, 15]);
    expect([albumHtml(14).includes(GIRLS[1].name), albumHtml(15).includes(GIRLS[1].name)]).toEqual([false, true]);
  });
});
