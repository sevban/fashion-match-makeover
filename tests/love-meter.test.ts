import { describe, expect, it } from 'vitest';
import { LOVE_EACH, LOVE_FULL, LOVE_START, Run, type Level } from '../src/core/level';
import { LEVELS } from '../src/core/levels';
import { seeded } from '../src/core/rng';

const NEVER = { type: 'collect', kind: 0, count: 999 } as const;
const level = (drain: number | undefined, goals: Level['goals'] = [NEVER]): Level => ({ moves: 30, kinds: [0, 1, 2, 3, 4], goals, drain });
/** Plays one move and says how many items it cleared. */
function move(run: Run, free = false): number {
  const m = run.board.moves()[0];
  const turn = run.board.swap(m.a, m.b);
  run.take(turn, free);
  return turn.steps.reduce((sum, s) => sum + s.clears.length, 0);
}

describe('the love meter', () => {
  it('gains for every item cleared, and drains after the move', () => {
    const run = new Run(1, level(10), seeded(3));
    const cleared = move(run);
    expect(run.love).toBe(Math.min(LOVE_FULL, LOVE_START + cleared * LOVE_EACH) - 10);
  });
  it('loses the level when it runs empty, and bought moves bring it back half full', () => {
    const run = new Run(1, level(99), seeded(3));
    move(run);
    expect([run.love, run.heartbroken, run.status]).toEqual([0, true, 'lost']);
    run.addMoves(5);
    expect([run.love, run.status]).toEqual([LOVE_START, 'playing']);
  });
  it('does not drain for a power-up or with unlimited moves', () => {
    const run = new Run(1, level(99), seeded(3));
    move(run, true);
    expect(run.love).toBeGreaterThan(LOVE_START);
    run.unlimited = true;
    const before = run.love;
    move(run);
    expect(run.love).toBeGreaterThanOrEqual(before);
    expect(run.status).toBe('playing');
  });
  it('meets its goal once it has been full, even though it drains again', () => {
    const run = new Run(1, level(10, [{ type: 'love', count: LOVE_FULL }, NEVER]), seeded(3));
    expect(run.done[0]).toBe(LOVE_START);
    run.love = 99;
    move(run);
    expect(run.love).toBe(90);
    expect(run.done[0]).toBe(LOVE_FULL);
    move(run);
    expect(run.done[0]).toBe(LOVE_FULL);
  });
  it('goes up and down with the goal until then', () => {
    const run = new Run(1, level(30, [{ type: 'love', count: LOVE_FULL }]), seeded(3));
    move(run);
    expect(run.done[0]).toBe(run.love);
    expect(run.love).toBeLessThan(LOVE_START);
  });
  it('is saved, and is no part of a level without one', () => {
    const run = new Run(1, level(10), seeded(3));
    move(run);
    expect(new Run(1, level(10), seeded(1), run.save()).love).toBe(run.love);
    const plain = new Run(1, level(undefined), seeded(3));
    for (let i = 0; i < 9; i++) move(plain);
    expect(plain.status).toBe('playing');
    expect(plain.save().love).toBeUndefined();
  });
});

it('levels 286 to 300 all have a love meter, and 300 is the last', () => {
  expect(LEVELS).toHaveLength(300);
  for (const { drain, goals } of LEVELS.slice(285)) {
    expect(drain).toBeGreaterThan(0);
    for (const g of goals) if (g.type === 'love') expect(g.count).toBe(LOVE_FULL);
  }
});
