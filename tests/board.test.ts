import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { findMatches, findMoves } from '../src/core/matches';
import { seeded } from '../src/core/rng';
import { COLS, ROWS, cellAt, type Special } from '../src/core/types';

const MARKS: Record<string, Special> = { '-': 'row', '|': 'col', '#': 'box', '*': 'ball' };

/** A quiet board (no matches) with some cells replaced: "0" is a kind, "0-" a kind with a special. */
function boardWith(changes: Record<string, string>, seed = 1): Board {
  const cells: [number, Special][] = [];
  // Kinds 3 to 5 as filler, so a test can use 0 to 2 without accidental matches.
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push([3 + ((c + r * 2 + (r >> 1)) % 3), 'none']);
  const board = new Board(seeded(seed));
  for (const [key, value] of Object.entries(changes)) {
    const [r, c] = key.split(',').map(Number);
    cells[cellAt(r, c)] = [value[0] === '*' ? -1 : Number(value[0]), MARKS[value.at(-1)!] ?? 'none'];
  }
  board.grid = cells.map(([kind, special], id) => ({ id: 1000 + id, kind, special }));
  expect(findMatches(board.grid)).toEqual([]);
  return board;
}
const cleared = (b: ReturnType<Board['swap']>) => new Set(b.steps[0].clears.map((c) => c.cell));

describe('new board', () => {
  it('has no matches and at least one move, for many seeds', () => {
    for (let s = 0; s < 200; s++) {
      const b = new Board(seeded(s));
      expect(findMatches(b.grid)).toEqual([]);
      expect(findMoves(b.grid).length).toBeGreaterThan(0);
    }
  });
});

describe('swapping', () => {
  it('refuses a swap that matches nothing and leaves the board alone', () => {
    const b = boardWith({ '3,3': '0', '3,4': '1' });
    const before = b.grid.slice();
    expect(b.swap(cellAt(3, 3), cellAt(3, 4)).valid).toBe(false);
    expect(b.grid).toEqual(before);
  });

  it('refuses pieces that are not neighbours, including across a row edge', () => {
    const b = boardWith({ '0,7': '*', '1,0': '0' });
    expect(b.swap(cellAt(0, 7), cellAt(1, 0)).valid).toBe(false);
  });

  it('clears three and scores them', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0', '3,3': '0' });
    const t = b.swap(cellAt(3, 3), cellAt(4, 3));
    expect(cleared(t)).toEqual(new Set([cellAt(4, 1), cellAt(4, 2), cellAt(4, 3)]));
    expect(t.steps[0].points).toBe(60);
    expect(t.steps[0].created).toEqual([]);
  });
});

describe('earning special pieces', () => {
  const earned = (b: Board, from: [number, number], to: [number, number]) =>
    b.swap(cellAt(...from), cellAt(...to)).steps[0].created.map((c) => [c.cell, c.piece.special, c.piece.kind]);

  it('four across makes a column zipper where the player swapped', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0', '3,3': '0', '4,4': '0' });
    expect(earned(b, [3, 3], [4, 3])).toEqual([[cellAt(4, 3), 'col', 0]]);
  });
  it('four down makes a row zipper', () => {
    const b = boardWith({ '1,4': '0', '2,4': '0', '3,3': '0', '4,4': '0' });
    expect(earned(b, [3, 3], [3, 4])).toEqual([[cellAt(3, 4), 'row', 0]]);
  });
  it('an L makes a gift box', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0', '5,3': '0', '6,3': '0', '4,4': '0' });
    // Swapping 4,4 into 4,3 completes the row 1..3 and the column 4..6.
    expect(earned(b, [4, 4], [4, 3])).toEqual([[cellAt(4, 3), 'box', 0]]);
  });
  it('five in a line makes a disco ball', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0', '3,3': '0', '4,4': '0', '4,5': '0' });
    expect(earned(b, [3, 3], [4, 3])).toEqual([[cellAt(4, 3), 'ball', -1]]);
  });
});

describe('setting off special pieces', () => {
  it('a matched row zipper clears its whole row', () => {
    const b = boardWith({ '4,1': '0-', '4,2': '0', '3,3': '0' });
    const c = cleared(b.swap(cellAt(3, 3), cellAt(4, 3)));
    for (let col = 0; col < COLS; col++) expect(c.has(cellAt(4, col))).toBe(true);
    expect(c.size).toBe(8);
  });
  it('a gift box clears the 3x3 around it and sets off a zipper it hits', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0#', '3,3': '0', '5,1': '1|' });
    const c = cleared(b.swap(cellAt(3, 3), cellAt(4, 3)));
    for (let row = 0; row < ROWS; row++) expect(c.has(cellAt(row, 1))).toBe(true);
    expect(c.size).toBe(9 + 5);
  });
  it('two zippers clear a row and a column', () => {
    const b = boardWith({ '4,3': '0-', '4,4': '1-' });
    expect(cleared(b.swap(cellAt(4, 3), cellAt(4, 4))).size).toBe(15);
  });
  it('a zipper and a gift box clear three rows and three columns', () => {
    const b = boardWith({ '4,3': '0-', '4,4': '1#' });
    expect(cleared(b.swap(cellAt(4, 3), cellAt(4, 4))).size).toBe(24 + 24 - 9);
  });
  it('two gift boxes clear 5x5', () => {
    const b = boardWith({ '4,3': '0#', '4,4': '1#' });
    expect(cleared(b.swap(cellAt(4, 3), cellAt(4, 4))).size).toBe(25);
  });
  it('a disco ball clears every item of the kind it is swapped with', () => {
    const b = boardWith({ '4,3': '*', '4,4': '0', '0,0': '0', '7,7': '0' });
    expect(cleared(b.swap(cellAt(4, 3), cellAt(4, 4)))).toEqual(
      new Set([cellAt(4, 4), cellAt(4, 3), cellAt(0, 0), cellAt(7, 7)]),
    );
  });
  it('a disco ball and a gift box turn that kind into gift boxes and set them off', () => {
    const b = boardWith({ '4,3': '*', '4,4': '0#', '1,1': '0' });
    const t = b.swap(cellAt(4, 3), cellAt(4, 4));
    expect(t.steps[0].transforms).toHaveLength(1);
    expect(cleared(t).has(cellAt(2, 2))).toBe(true);
    expect(cleared(t).has(cellAt(5, 4))).toBe(true);
  });
  it('two disco balls clear the board', () => {
    const b = boardWith({ '4,3': '*', '4,4': '*' });
    expect(cleared(b.swap(cellAt(4, 3), cellAt(4, 4))).size).toBe(64);
  });
});

describe('long play', () => {
  it('always settles to a full board with a move left, and its steps replay to the same board', () => {
    const seen = new Set<string>();
    for (let s = 0; s < 12; s++) {
      const rng = seeded(s);
      const b = new Board(rng);
      const where = new Map(b.grid.map((p, c) => [p!.id, c]));
      for (let i = 0; i < 60; i++) {
        const moves = findMoves(b.grid);
        const { a, b: to } = i % 2 ? b.hint()! : moves[Math.floor(rng() * moves.length)];
        const [ia, ib] = [b.grid[a]!.id, b.grid[to]!.id];
        const before = b.score;
        const t = b.swap(a, to);
        expect(t.valid).toBe(true);
        where.set(ia, to).set(ib, a);
        for (const step of t.steps) {
          for (const c of step.clears) {
            expect(where.get(c.id)).toBe(c.cell);
            where.delete(c.id);
          }
          for (const c of step.created) { where.set(c.piece.id, c.cell); seen.add(c.piece.special); }
          for (const f of step.falls) { expect(where.get(f.id)).toBe(f.from); where.set(f.id, f.to); }
          for (const n of step.spawns) where.set(n.piece.id, n.to);
        }
        for (const m of t.shuffle ?? []) where.set(m.id, m.to);
        expect(where).toEqual(new Map(b.grid.map((p, c) => [p!.id, c])));
        expect(b.score - before).toBe(t.steps.reduce((n, x) => n + x.points, 0));
        expect(findMatches(b.grid)).toEqual([]);
        expect(findMoves(b.grid).length).toBeGreaterThan(0);
      }
    }
    expect([...seen].sort()).toEqual(['ball', 'box', 'col', 'row']);
  });

  it('a saved board comes back the same', () => {
    const b = new Board(seeded(5));
    const m = b.hint()!;
    b.swap(m.a, m.b);
    expect(new Board(seeded(9), b.save()).save()).toEqual(b.save());
  });
});
