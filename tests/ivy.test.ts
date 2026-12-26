import { describe, expect, it } from 'vitest';
import { Board, MAX_IVY } from '../src/core/board';
import { Run, progress } from '../src/core/level';
import { LEVELS } from '../src/core/levels';
import { findMoves } from '../src/core/matches';
import { seeded } from '../src/core/rng';
import { BOUQUET, COLS, IVY, adjacent, cellAt, heldBy, type Piece, type Turn } from '../src/core/types';

/** Quiet filler that matches nothing, with ivy at some squares. */
function quiet(ivy: number[], belts?: string[]): Board {
  const b = new Board(seeded(1), undefined, undefined, undefined, undefined, belts);
  b.grid = b.grid.map((_, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    const id = 1000 + cell;
    return ivy.includes(cell) ? { id, kind: IVY, special: 'none', layers: 1 } : { id, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none' };
  });
  return b;
}
/** Match three in the top left corner by swapping. */
function move(b: Board): Turn {
  for (const c of [cellAt(0, 0), cellAt(0, 1), cellAt(1, 2)]) b.grid[c]!.kind = 0;
  const turn = b.swap(cellAt(0, 2), cellAt(1, 2));
  expect(turn.valid).toBe(true);
  return turn;
}
const ivyOn = (b: Board) => b.grid.flatMap((p, c) => (p!.kind === IVY ? [c] : []));
const grown = (turn: Turn) => turn.steps.flatMap((s) => s.grown);
const cut = (turn: Turn) => turn.steps.flatMap((s) => s.breaks).filter((x) => x.type === 'ivy');

describe('ivy', () => {
  it('spreads to one square beside it after a move that clears none', () => {
    const at = cellAt(6, 5);
    const b = quiet([at]);
    const turn = move(b);
    expect(cut(turn)).toEqual([]);
    expect(grown(turn)).toHaveLength(1);
    const [{ cell, from }] = grown(turn);
    expect(from).toBe(at);
    expect(adjacent(cell, at)).toBe(true);
    expect(ivyOn(b).sort()).toEqual([at, cell].sort());
  });
  it('is cleared by a match beside it, and then does not spread', () => {
    const b = quiet([cellAt(1, 1), cellAt(6, 5)]);
    const turn = move(b);
    expect(cut(turn)).toMatchObject([{ cell: cellAt(1, 1), left: 0 }]);
    expect(grown(turn)).toEqual([]);
    expect(ivyOn(b)).toEqual([cellAt(6, 5)]);
  });
  it('is cleared by blasts, and cannot be swapped', () => {
    const b = quiet([cellAt(6, 5)]);
    expect(heldBy(b.grid[cellAt(6, 5)]!)).toBe('ivy');
    expect(b.place(cellAt(6, 5), cellAt(6, 4)).valid).toBe(false);
    b.grid[cellAt(6, 0)]!.special = 'row';
    b.activate(cellAt(6, 0));
    expect(ivyOn(b)).toEqual([]);
  });
  it('does not spread after power-ups', () => {
    const b = quiet([cellAt(6, 5)]);
    expect(grown(b.zap(cellAt(0, 0)))).toEqual([]);
    expect(grown(b.shuffle())).toEqual([]);
  });
  it('leaves special pieces, locked items, bouquets and belts alone', () => {
    const at = cellAt(5, 5);
    for (let seed = 0; seed < 5; seed++) {
      const b = quiet([at], ['........', '........', '........', '........', '........', '........', '>>>>>>>>', '........']);
      b.grid[cellAt(4, 5)]!.special = 'col';
      b.grid[cellAt(5, 4)]!.layers = 1;
      b.grid[cellAt(5, 6)]!.kind = BOUQUET;
      expect(grown(move(b))).toEqual([]);
    }
  });
  it('stops at a share of the board', () => {
    const many = Array.from({ length: 64 * MAX_IVY }, (_, i) => 63 - i);
    expect(grown(move(quiet(many)))).toEqual([]);
    expect(grown(move(quiet(many.slice(1))))).toHaveLength(1);
  });
  it('puts its goal back a step when it spreads', () => {
    const goal = { type: 'clear', obstacle: 'ivy', count: 1 } as const;
    const turn = move(quiet([cellAt(6, 5)]));
    expect(turn.steps.reduce((sum, s) => sum + progress(goal, s), 0)).toBe(-1);
  });
});

describe('a stuck board', () => {
  it('gives up on a part that cannot have a move, and still sorts out the others', () => {
    const gap = ['........', '........', '########', ...Array(5).fill('........')];
    const b = new Board(seeded(1), undefined, undefined, gap);
    // The top part is all walls of ivy, so nothing can move there.
    for (let c = 0; c < 16; c++) b.grid[c] = { id: 5000 + c, kind: IVY, special: 'none', layers: 1 };
    b.shuffle();
    expect(findMoves(b.grid).length).toBeGreaterThan(0);
  });
});

describe('levels 91 to 105', () => {
  it('all have ivy, and are won only when none is left', () => {
    for (const [i, level] of LEVELS.slice(90, 105).entries()) {
      const goal = level.goals.findIndex((g) => g.type === 'clear' && g.obstacle === 'ivy');
      expect(goal).toBeGreaterThanOrEqual(0);
      const rng = seeded(i);
      const run = new Run(91 + i, level, rng);
      while (run.status === 'playing') {
        const moves = findMoves(run.board.grid);
        const m = moves[Math.floor(rng() * moves.length)];
        run.take(run.board.swap(m.a, m.b));
        expect(level.goals[goal].count - run.done[goal]).toBe(ivyOn(run.board).length);
      }
    }
  });
});
