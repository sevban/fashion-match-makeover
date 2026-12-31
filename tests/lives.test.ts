import { afterEach, describe, expect, it, vi } from 'vitest';
import { LIFE_MS, MOST_LIVES, VIDEO_LIVES, addLives, clock, livesAt, loseLife, newLives, nextLifeIn } from '../src/core/lives';
import { load } from '../src/storage';
import { livesHtml } from '../src/ui';

const NOW = 1_800_000_000_000;

describe('lives', () => {
  it('start full, with nothing to wait for', () => {
    expect(newLives().count).toBe(5);
    expect(nextLifeIn(newLives(), NOW)).toBe(0);
  });
  it('come back one every 30 minutes, up to five', () => {
    const lives = { count: 2, since: NOW };
    expect(LIFE_MS).toBe(30 * 60_000);
    expect(livesAt(lives, NOW + LIFE_MS - 1).count).toBe(2);
    expect(livesAt(lives, NOW + LIFE_MS).count).toBe(3);
    expect(livesAt(lives, NOW + LIFE_MS * 2.5).count).toBe(4);
    expect(nextLifeIn(lives, NOW + LIFE_MS * 2.5)).toBe(LIFE_MS / 2);
    expect(livesAt(lives, NOW + LIFE_MS * 100).count).toBe(MOST_LIVES);
  });
  it('keep the wait that has begun when another is lost', () => {
    const one = loseLife(newLives(), NOW);
    expect([one.count, nextLifeIn(one, NOW)]).toEqual([4, LIFE_MS]);
    const two = loseLife(one, NOW + LIFE_MS / 3);
    expect([two.count, nextLifeIn(two, NOW + LIFE_MS / 3)]).toEqual([3, (LIFE_MS * 2) / 3]);
  });
  it('never go below none', () => {
    expect(loseLife({ count: 0, since: NOW }, NOW).count).toBe(0);
  });
  it('come from a video without changing the wait', () => {
    const more = addLives({ count: 0, since: NOW }, VIDEO_LIVES, NOW + 1000);
    expect([more.count, nextLifeIn(more, NOW + 1000)]).toEqual([2, LIFE_MS - 1000]);
    expect(addLives({ count: 4, since: NOW }, VIDEO_LIVES, NOW)).toEqual(newLives());
  });
  it('never wait longer than 30 minutes when the clock is set back', () => {
    expect(nextLifeIn({ count: 1, since: NOW }, NOW - LIFE_MS * 50)).toBe(LIFE_MS);
  });
  it('show the wait in minutes and seconds', () => {
    expect([LIFE_MS, 65_000, 5000, 1].map(clock)).toEqual(['30:00', '1:05', '0:05', '0:01']);
  });
  it('offer the video only when there are none', () => {
    expect(livesHtml({ count: 0, since: NOW }, NOW)).toContain('video');
    expect(livesHtml({ count: 1, since: NOW }, NOW)).not.toContain('video');
  });
});

describe('saved lives', () => {
  afterEach(() => void vi.unstubAllGlobals());
  const saved = (lives?: unknown) => {
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ stars: [3], lives }) });
    return load().lives;
  };
  it('are full for a game saved before there were any', () => expect(saved()).toEqual(newLives()));
  it('are read back', () => expect(saved({ count: 0, since: NOW })).toEqual({ count: 0, since: NOW }));
  it('are full when what was saved makes no sense', () => {
    for (const bad of [{ count: 99, since: NOW }, { count: -1, since: NOW }, { count: 2 }, 'x']) expect(saved(bad)).toEqual(newLives());
  });
});
