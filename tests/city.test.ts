import { describe, expect, it } from 'vitest';
import { placeUrl } from '../src/city/buildings';
import { mapHtml } from '../src/city/map';
import { SPOTS } from '../src/city/places';
import { signArt } from '../src/city/signs';
import { LEVELS } from '../src/core/levels';
import { CHAPTER } from '../src/core/shop';

describe('the city', () => {
  it('has a place for every level, and no name twice in a district', () => {
    expect(SPOTS).toHaveLength(LEVELS.length);
    for (let i = 0; i < SPOTS.length; i += CHAPTER) expect(new Set(SPOTS.slice(i, i + CHAPTER).map((s) => s.name)).size).toBe(CHAPTER);
  });
  it('keeps names short enough to stand beside the route', () => {
    for (const { name } of SPOTS) expect(name.length).toBeLessThanOrEqual(18);
  });
  it('draws every place, with and without colour', () => {
    for (const [i, { kind, sign }] of SPOTS.entries()) {
      if (sign) expect(signArt(sign)).toBeTruthy();
      const [there, locked] = [true, false].map((visited) => decodeURIComponent(placeUrl(kind, sign, i + 1, visited)));
      expect(there).not.toBe(locked);
      expect(there + locked).not.toMatch(/undefined|NaN/);
    }
  });
  it('opens only the levels reached so far, and keeps the next girl a surprise', () => {
    const html = mapHtml([3, 2]);
    expect(html.match(/data-level/g)).toHaveLength(15);
    expect(html.match(/disabled/g)).toHaveLength(12);
    expect(html).toContain('Level 3, Terrace, play now');
    expect([html.includes('Chapter 1: Mia'), html.includes('Leila')]).toEqual([true, false]);
  });
  it('shows a chapter once the one before it is beaten', () => {
    const chapters = (beaten: number) => mapHtml(Array(beaten).fill(3)).match(/<section/g)!.length;
    expect([0, 14, 15, 29, 30, 285, 300].map(chapters)).toEqual([1, 1, 2, 2, 3, 20, 20]);
  });
});
