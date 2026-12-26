import { describe, expect, it } from 'vitest';
import { CHAPTER } from '../src/core/shop';
import { albumHtml } from '../src/story/album';
import { GIRLS } from '../src/story/girls';
import { SCENES } from '../src/story/scenes';
import { girlFor, pictureFor, sceneFor, unlockedBy } from '../src/story/story';

describe('the story', () => {
  it('has a different adult for each of the 20 chapters', () => {
    expect(GIRLS).toHaveLength(20);
    expect(new Set(GIRLS.map((g) => g.name)).size).toBe(20);
    for (const girl of GIRLS) expect(girl.age).toBeGreaterThanOrEqual(21);
  });
  it('has a scene for every level of the chapters that are written', () => {
    for (const scenes of SCENES) expect(scenes).toHaveLength(CHAPTER);
  });
  it('keeps captions short enough for a phone', () => {
    for (const { text } of SCENES.flat()) expect(text.length).toBeLessThanOrEqual(90);
  });
  it('gives each level its own picture, and none to a level with no scene yet', () => {
    const pictures = SCENES.flat().map((_, i) => pictureFor(i + 1));
    expect(pictures).not.toContain(null);
    expect(new Set(pictures).size).toBe(pictures.length);
    expect([sceneFor(pictures.length + 1), pictureFor(pictures.length + 1)]).toEqual([undefined, null]);
  });
  it('unlocks the next girl after every 15th level, and nobody after the last', () => {
    expect([girlFor(1), girlFor(15), girlFor(16)]).toEqual([GIRLS[0], GIRLS[0], GIRLS[1]]);
    expect([unlockedBy(14), unlockedBy(15), unlockedBy(30), unlockedBy(300)]).toEqual([undefined, GIRLS[1], GIRLS[2], undefined]);
  });
  it('shows only the pictures and girls reached so far in the album', () => {
    const shown = (beaten: number) => albumHtml(beaten).match(/data-photo/g)?.length ?? 0;
    expect([shown(0), shown(3), shown(15)]).toEqual([0, 3, 15]);
    expect([albumHtml(14).includes(GIRLS[1].name), albumHtml(15).includes(GIRLS[1].name)]).toEqual([false, true]);
  });
});
