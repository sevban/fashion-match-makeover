import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { canPlay, findMatches, findMoves } from '../src/core/matches';
import { seeded } from '../src/core/rng';
import { COLS, ROWS, cellAt, type Special } from '../src/core/types';

const MARKS: Record<string, Special> = { '-': 'row', '|': 'col', '#': 'box', '*': 'ball', '~': 'wings' };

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

  it('four across makes a column arrow where the player swapped', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0', '3,3': '0', '4,4': '0' });
    expect(earned(b, [3, 3], [4, 3])).toEqual([[cellAt(4, 3), 'col', 0]]);
  });
  it('four down makes a row arrow', () => {
    const b = boardWith({ '1,4': '0', '2,4': '0', '3,3': '0', '4,4': '0' });
    expect(earned(b, [3, 3], [3, 4])).toEqual([[cellAt(3, 4), 'row', 0]]);
  });
  it('an L makes a gift box', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0', '5,3': '0', '6,3': '0', '4,4': '0' });
    // Swapping 4,4 into 4,3 completes the row 1..3 and the column 4..6.
    expect(earned(b, [4, 4], [4, 3])).toEqual([[cellAt(4, 3), 'box', 0]]);
  });
  it('a 2x2 square makes wings, and an extra item in line goes with it', () => {
    expect(earned(boardWith({ '4,1': '0', '4,2': '0', '5,1': '0', '5,3': '0' }), [5, 3], [5, 2])).toEqual([[cellAt(5, 2), 'wings', 0]]);
    const b = boardWith({ '4,1': '0', '4,2': '0', '5,0': '0', '5,1': '0', '5,3': '0' });
    const t = b.swap(cellAt(5, 3), cellAt(5, 2));
    expect(t.steps[0].created.map((c) => c.piece.special)).toEqual(['wings']);
    expect(cleared(t).size).toBe(5);
  });
  it('five in a line makes a disco ball', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0', '3,3': '0', '4,4': '0', '4,5': '0' });
    expect(earned(b, [3, 3], [4, 3])).toEqual([[cellAt(4, 3), 'ball', -1]]);
  });
});

describe('setting off special pieces', () => {
  it('a matched row arrow clears its whole row', () => {
    const b = boardWith({ '4,1': '0-', '4,2': '0', '3,3': '0' });
    const c = cleared(b.swap(cellAt(3, 3), cellAt(4, 3)));
    for (let col = 0; col < COLS; col++) expect(c.has(cellAt(4, col))).toBe(true);
    expect(c.size).toBe(8);
  });
  it('a gift box clears the 3x3 around it and sets off an arrow it hits', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0#', '3,3': '0', '5,1': '1|' });
    const c = cleared(b.swap(cellAt(3, 3), cellAt(4, 3)));
    for (let row = 0; row < ROWS; row++) expect(c.has(cellAt(row, 1))).toBe(true);
    expect(c.size).toBe(9 + 5);
  });
  it('two arrows clear a row and a column', () => {
    const b = boardWith({ '4,3': '0-', '4,4': '1-' });
    expect(cleared(b.swap(cellAt(4, 3), cellAt(4, 4))).size).toBe(15);
  });
  it('an arrow and a gift box clear three rows and three columns', () => {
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

describe('wings', () => {
  it('fly to one plain item elsewhere when matched', () => {
    const b = boardWith({ '4,1': '0~', '4,2': '0', '3,3': '0', '0,0': '1#' });
    const t = b.swap(cellAt(3, 3), cellAt(4, 3));
    const [target] = t.steps[0].blasts[0].targets;
    expect(t.steps[0].blasts[0].type).toBe('wings');
    expect(cleared(t)).toEqual(new Set([cellAt(4, 1), cellAt(4, 2), cellAt(4, 3), target]));
    expect(cleared(t).size).toBe(4);
    expect(target).not.toBe(cellAt(0, 0));
  });
  it('two wings send three to different items', () => {
    const b = boardWith({ '4,3': '0~', '4,4': '1~' });
    expect(cleared(b.swap(cellAt(4, 3), cellAt(4, 4))).size).toBe(5);
  });
  it('carry a gift box and an arrow to where they land', () => {
    for (const [mark, type] of [['1#', 'box'], ['1-', 'row']]) {
      const b = boardWith({ '4,3': '0~', '4,4': mark });
      const [flight, blast] = b.swap(cellAt(4, 3), cellAt(4, 4)).steps[0].blasts;
      expect([blast.type, blast.cell]).toEqual([type, flight.targets[0]]);
      expect(blast.delay).toBeGreaterThan(0);
    }
  });
  it('with a disco ball, every item of that kind takes off', () => {
    const b = boardWith({ '4,3': '*', '4,4': '0~', '0,0': '0', '7,7': '0' });
    const t = b.swap(cellAt(4, 3), cellAt(4, 4));
    expect(t.steps[0].blasts.filter((x) => x.type === 'wings')).toHaveLength(3);
    expect(cleared(t).size).toBe(4 + 3);
  });
});

describe('tapping', () => {
  const tap = (mark: string) => {
    const b = boardWith({ '4,3': mark });
    return cleared(b.activate(cellAt(4, 3))).size;
  };
  it('sets off each special piece where it is', () => {
    expect([tap('0-'), tap('0|'), tap('0#'), tap('0~')]).toEqual([8, 8, 9, 2]);
  });
  it('a disco ball clears the commonest item', () => {
    const b = boardWith({ '4,3': '*' });
    const most = Math.max(...[3, 4, 5].map((k) => b.grid.filter((p) => p!.kind === k).length));
    expect(cleared(b.activate(cellAt(4, 3))).size).toBe(most + 1);
  });
  it('does nothing to a plain item', () => {
    expect(boardWith({}).activate(0).valid).toBe(false);
  });
  it('counts as a move, so a stuck board with a special piece is not shuffled', () => {
    const b = boardWith({});
    expect(canPlay(b.grid)).toBe(findMoves(b.grid).length > 0);
    b.grid[0]!.special = 'row';
    expect(canPlay(b.grid)).toBe(true);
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
        const special = b.grid.findIndex((p) => p!.special !== 'none');
        const { a, b: to } =
          i % 5 === 4 && special >= 0 ? { a: special, b: special } : i % 2 || !moves.length ? b.hint()! : moves[Math.floor(rng() * moves.length)];
        const [ia, ib] = [b.grid[a]!.id, b.grid[to]!.id];
        const before = b.score;
        const t = a === to ? b.activate(a) : b.swap(a, to);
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
        expect(canPlay(b.grid)).toBe(true);
      }
    }
    expect([...seen].sort()).toEqual(['ball', 'box', 'col', 'row', 'wings']);
  });

  it('a saved board comes back the same', () => {
    const b = new Board(seeded(5));
    const m = b.hint()!;
    b.swap(m.a, m.b);
    expect(new Board(seeded(9), b.save()).save()).toEqual(b.save());
  });
});
