import { describe, expect, it } from 'vitest';
import { Run } from '../src/core/level';
import { CHAPTERS, LEVELS } from '../src/core/levels';
import { findMoves } from '../src/core/matches';
import { CHAPTER } from '../src/core/shop';
import { seeded } from '../src/core/rng';
import { winRate } from '../tools/player';

const playOne = (run: Run) => {
  const m = findMoves(run.board.grid)[0] ?? run.board.hint()!;
  const turn = m.a === m.b ? run.board.activate(m.a) : run.board.swap(m.a, m.b);
  run.take(turn);
  return turn;
};

describe('a run', () => {
  it('spends one move a turn and counts what was collected', () => {
    const run = new Run(1, { moves: 9, kinds: [0, 1, 2, 3, 4], goals: [{ type: 'collect', kind: 0, count: 999 }] }, seeded(3));
    let roses = 0;
    for (let i = 0; i < 5; i++) roses += playOne(run).steps.flatMap((s) => s.clears).filter((c) => c.kind === 0).length;
    expect(run.movesLeft).toBe(4);
    expect(run.done).toEqual([roses]);
  });
  it('is lost when the moves run out', () => {
    const run = new Run(1, { moves: 2, kinds: [0, 1, 2, 3, 4], goals: [{ type: 'collect', kind: 0, count: 999 }] }, seeded(3));
    playOne(run);
    expect(run.status).toBe('playing');
    playOne(run);
    expect(run.status).toBe('lost');
    expect(run.stars).toBe(0);
  });
  it('is won on the very last move, with one star', () => {
    const run = new Run(1, { moves: 1, kinds: [0, 1, 2, 3, 4], goals: [{ type: 'collect', kind: 0, count: 0 }] }, seeded(3));
    playOne(run);
    expect([run.status, run.stars]).toEqual(['won', 1]);
  });
  it('comes back from a save as it was', () => {
    const run = new Run(6, LEVELS[5], seeded(8));
    playOne(run);
    expect(new Run(6, LEVELS[5], seeded(1), run.save()).save()).toEqual(run.save());
  });
  it('only drops the items the level uses', () => {
    const run = new Run(1, LEVELS[0], seeded(4));
    for (let i = 0; i < 10; i++) playOne(run);
    expect(run.board.grid.every((p) => p!.kind === -1 || LEVELS[0].kinds.includes(p!.kind))).toBe(true);
  });
  it('sends wings to something the level needs', () => {
    const run = new Run(1, LEVELS[0], seeded(5));
    run.board.grid[0] = { ...run.board.grid[0]!, special: 'wings' };
    const target = run.board.grid.map((p) => p!.kind);
    const [blast] = run.board.activate(0).steps[0].blasts;
    expect(target[blast.targets[0]]).toBe(0);
  });
});

describe('every chapter', () => {
  it('has 15 levels whose goals can be met', () => {
    for (const { levels } of CHAPTERS) expect(levels).toHaveLength(CHAPTER);
    for (const l of LEVELS) {
      for (const g of l.goals) {
        if (g.type === 'collect') expect(l.kinds).toContain(g.kind);
        if (g.type === 'send') expect(l.portals).toBeDefined();
      }
    }
  });
  it.each(CHAPTERS.map((c, i) => [i + 1, c.levels] as const))('starts easy and is hardest at its last level: chapter %i', (_, levels) => {
    const rates = levels.map((l) => winRate(l, 40));
    for (const early of rates.slice(0, 3)) expect(early).toBeGreaterThanOrEqual(0.85);
    expect(rates[14]).toBeLessThan(0.55);
    expect(rates[14]).toBeGreaterThan(0.1);
    expect(Math.min(...rates.slice(0, 14))).toBeGreaterThan(rates[14]);
  }, 60000);
});
