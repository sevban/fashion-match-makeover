import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Run, type Level } from '../src/core/level';
import { LEVELS } from '../src/core/levels';
import { SHOP, boostCost, buy, newWallet, reward, spend, startWith } from '../src/core/shop';
import { seeded } from '../src/core/rng';
import { load, store } from '../src/storage';

const level = (count: number, moves = 2): Level => ({ moves, kinds: [0, 1, 2, 3, 4], goals: [{ type: 'collect', kind: 0, count }] });

describe('gold', () => {
  it('pays most for a first win, more for stars, and a bonus for the last level of a chapter', () => {
    expect([reward(1, 1, 0), reward(1, 3, 0), reward(15, 1, 0)]).toEqual([60, 80, 210]);
    expect([reward(1, 2, 2), reward(1, 3, 2), reward(15, 1, 3)]).toEqual([15, 25, 15]);
  });
  it('pays for levels beaten before gold existed', () => {
    expect(newWallet([3, 1]).gold).toBe(newWallet([]).gold + 140);
  });
  it('buys only what the player can afford', () => {
    const w = newWallet([]);
    w.gold = SHOP.kiss.price;
    expect([buy(w, 'kiss'), w.gold, w.items.kiss]).toEqual([true, 0, 2]);
    expect([buy(w, 'kiss'), w.items.kiss]).toEqual([false, 2]);
    expect(spend(w, 'unlimited')).toBe(false);
  });
  it('never gives unlimited moves away', () => {
    expect(newWallet(LEVELS.map(() => 3)).items.unlimited).toBe(0);
  });
});

describe('boosts', () => {
  it('uses owned boosts first, and pays for the rest', () => {
    const w = newWallet([]);
    w.gold = 100;
    w.items.ball = 1;
    expect(boostCost(w, ['ball', 'early'])).toBe(70);
    const run = new Run(1, LEVELS[0], seeded(1));
    expect(startWith(run, w, ['ball', 'early'])).toBe(true);
    expect([w.gold, w.items.ball, w.items.early]).toEqual([30, 0, 0]);
    expect([run.movesLeft, run.extra]).toEqual([LEVELS[0].moves + 3, 3]);
    expect(run.board.grid.filter((p) => p!.special !== 'none')).toHaveLength(1);
  });
  it('takes nothing when the total is too high', () => {
    const w = newWallet([]);
    w.gold = 100;
    expect(startWith(new Run(1, LEVELS[0], seeded(1)), w, ['party', 'early'])).toBe(false);
    expect(w.gold).toBe(100);
  });
});

describe('moves', () => {
  const zap = (run: Run, free: boolean) => run.take(run.board.zap(0), free);
  it('makes power-up turns free but still counts what they clear', () => {
    const run = new Run(1, level(999), seeded(3));
    run.board.grid[0]!.kind = 0;
    zap(run, true);
    expect(run.movesLeft).toBe(2);
    expect(run.done[0]).toBeGreaterThan(0);
  });
  it('brings a lost level back with bought moves, which earn no stars', () => {
    const run = new Run(1, level(999), seeded(3));
    zap(run, false);
    zap(run, false);
    expect(run.status).toBe('lost');
    run.addMoves(5);
    expect([run.status, run.movesLeft]).toEqual(['playing', 5]);
    run.done = [999];
    expect([run.status, run.stars]).toEqual(['won', 1]);
  });
  it('never runs out with unlimited moves, and earns one star', () => {
    const run = new Run(1, level(9999), seeded(3));
    run.unlimited = true;
    for (let i = 0; i < 10; i++) zap(run, false);
    expect([run.status, run.movesLeft]).toEqual(['playing', 2]);
    run.done = [9999];
    expect(run.stars).toBe(1);
  });
});

describe('the saved game', () => {
  const data = new Map<string, string>();
  beforeEach(() => {
    data.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) });
  });
  it('gives an old save its gold, and keeps its level', () => {
    const { extra: _e, unlimited: _u, ...run } = new Run(2, LEVELS[1], seeded(2)).save();
    data.set('match-3-dating:v1', JSON.stringify({ stars: [3], run }));
    expect(load()).toMatchObject({ stars: [3], run: { level: 2 }, wallet: { gold: 180 } });
  });
  it('keeps gold, items and an unlimited level with no moves left', () => {
    const save = load();
    const run = new Run(1, LEVELS[0], seeded(2));
    run.movesLeft = 0;
    run.unlimited = true;
    save.wallet.gold = 7;
    save.wallet.items.kiss = 4;
    save.run = run.save();
    store(save);
    expect(load()).toEqual(save);
  });
  it('ignores a damaged purse', () => {
    data.set('match-3-dating:v1', JSON.stringify({ stars: [], wallet: { gold: -5, items: 3 } }));
    expect(load().wallet).toEqual(newWallet([]));
  });
});
