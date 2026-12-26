import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Board } from '../src/core/board';
import { Run } from '../src/core/level';
import { LEVELS } from '../src/core/levels';
import { findMoves } from '../src/core/matches';
import { GOLD_EVERY, GOLD_FIRST } from '../src/core/portals';
import { seeded } from '../src/core/rng';
import { COLS, cellAt } from '../src/core/types';
import { load, store } from '../src/storage';

const MAP = ['..*.....', ...Array(7).fill('........')];
/** Quiet filler that matches nothing, with a golden portal over column 2. */
function quiet(left: number): Board {
  const board = new Board(seeded(1), undefined, undefined, undefined, MAP);
  board.grid = board.grid.map((_, cell) => ({ id: 1000 + cell, kind: 3 + ((cell % COLS + Math.floor(cell / COLS) * 2 + (Math.floor(cell / COLS) >> 1)) % 3), special: 'none' as const }));
  board.golden[0].left = left;
  return board;
}

describe('golden portals', () => {
  it('drop one special piece when ready, and then start again', () => {
    const b = quiet(0);
    const [step] = b.zap(cellAt(5, 2)).steps;
    expect(step.gifts).toEqual([2]);
    expect(step.spawns.filter((s) => s.piece.special !== 'none')).toHaveLength(1);
    expect(step.spawns[0].to % COLS).toBe(2);
    expect(b.golden[0].left).toBe(GOLD_EVERY);
    b.countMove();
    expect(b.golden[0].left).toBe(GOLD_EVERY);
    b.countMove();
    expect(b.golden[0].left).toBe(GOLD_EVERY - 1);
  });
  it('drop plain items until then, and wait when nothing falls', () => {
    expect(quiet(1).zap(cellAt(5, 2)).steps[0].gifts).toEqual([]);
    const b = quiet(0);
    b.zap(cellAt(5, 6));
    b.countMove();
    expect(b.golden[0].left).toBe(0);
  });
  it('count moves but not power-ups', () => {
    const run = new Run(46, LEVELS[45], seeded(3));
    expect(run.board.golden.map((g) => g.left)).toEqual([GOLD_FIRST]);
    const m = findMoves(run.board.grid)[0];
    const turn = run.board.swap(m.a, m.b);
    run.take(turn, true);
    expect(run.board.golden[0].left).toBe(GOLD_FIRST);
    run.take(turn);
    expect(run.board.golden[0].left).toBe(GOLD_FIRST - 1);
  });
  it('have to be where new items arrive', () => {
    expect(() => new Board(seeded(1), undefined, undefined, undefined, ['........', '..*.....', ...Array(6).fill('........')])).toThrow('golden');
  });
  it('are in every level of chapter 4', () => {
    for (const level of LEVELS.slice(45, 60)) expect(new Board(seeded(1), undefined, level.kinds, level.layout, level.portals).golden.length).toBeGreaterThan(0);
  });
});

describe('a saved game', () => {
  const memory = new Map<string, string>();
  beforeEach(() => {
    memory.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => memory.set(k, v) });
  });
  const saved = (golden?: number[]) => {
    const run = new Run(47, LEVELS[46], seeded(2)).save();
    run.board.golden = golden;
    store({ ...load(), stars: Array(46).fill(1), run });
    return load().run;
  };
  it('keeps the count, and is dropped when the portals no longer match the level', () => {
    expect(new Run(47, LEVELS[46], seeded(1), saved([0, 3])!).board.golden.map((g) => g.left)).toEqual([0, 3]);
    expect([saved([1]), saved([1, 99]), saved(undefined)]).toEqual([null, null, null]);
  });
});
