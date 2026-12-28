import { describe, expect, it } from 'vitest';
import { BEAM_MS, Board, LASER_CHARGE_MS, LASER_END_MS, LASER_STEP_MS } from '../src/core/board';
import { findMatches, findMoves } from '../src/core/matches';
import { seeded } from '../src/core/rng';
import { COLS, ROWS, cellAt, type Special } from '../src/core/types';

const MARKS: Record<string, Special> = { '-': 'row', '|': 'col', '#': 'firework', '*': 'ball', '~': 'wings' };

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
    expect(t.steps[0].matches).toBe(1);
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
  it('an L makes a firework', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0', '5,3': '0', '6,3': '0', '4,4': '0' });
    // Swapping 4,4 into 4,3 completes the row 1..3 and the column 4..6.
    expect(earned(b, [4, 4], [4, 3])).toEqual([[cellAt(4, 3), 'firework', 0]]);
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
  it('a firework clears the 3x3 around it and sets off an arrow it hits', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0#', '3,3': '0', '5,1': '1|' });
    const c = cleared(b.swap(cellAt(3, 3), cellAt(4, 3)));
    for (let row = 0; row < ROWS; row++) expect(c.has(cellAt(row, 1))).toBe(true);
    expect(c.size).toBe(8 + 5);
    expect(c.has(cellAt(4, 2))).toBe(false);
  });
  it('two arrows clear a row and a column', () => {
    const b = boardWith({ '4,3': '0-', '4,4': '1-' });
    expect(cleared(b.swap(cellAt(4, 3), cellAt(4, 4))).size).toBe(15);
  });
  it('an arrow and a firework fire three rows together, then three columns once new items have fallen', () => {
    const b = boardWith({ '3,3': '0-', '3,4': '1#' });
    const [rows, cols] = b.swap(cellAt(3, 3), cellAt(3, 4)).steps;
    expect(rows.blasts.map((x) => [x.type, x.cell])).toEqual([['row', cellAt(2, 4)], ['row', cellAt(3, 4)], ['row', cellAt(4, 4)]]);
    expect(rows.clears).toHaveLength(24);
    expect(rows.spawns).toHaveLength(24);
    expect(cols.blasts.map((x) => [x.type, x.cell])).toEqual([['col', cellAt(3, 3)], ['col', cellAt(3, 4)], ['col', cellAt(3, 5)]]);
    expect(cols.clears).toHaveLength(24);
    // Items that fell in after the rows are cleared too.
    expect(cols.clears.filter((c) => rows.spawns.some((s) => s.piece.id === c.id))).toHaveLength(9);
  });
  it('the columns of an arrow and a firework go with the second explosion of a firework their rows set off', () => {
    const b = boardWith({ '3,3': '0-', '3,4': '1#', '3,0': '2#' });
    const [rows, next] = b.swap(cellAt(3, 3), cellAt(3, 4)).steps;
    expect(rows.primed).toHaveLength(1);
    expect(next.blasts.map((x) => x.type)).toEqual(['firework', 'col', 'col', 'col']);
    expect(b.grid.some((p) => p!.primed)).toBe(false);
  });
  it('a disco ball sends its beams one by one, faster when there are many', () => {
    const beams = (kind: string) => {
      const b = boardWith({ '3,3': '*', '3,4': kind, '0,0': '0', '7,7': '0', '6,1': '0' });
      const { blasts: [ball], clears } = b.swap(cellAt(3, 3), cellAt(3, 4)).steps[0];
      const delays = ball.targets.map((c) => clears.find((x) => x.cell === c)!.delay);
      // Each item goes as its own beam arrives.
      expect(delays).toEqual(ball.beams!.map((at) => at + BEAM_MS));
      const gaps = new Set(ball.beams!.slice(1).map((at, i) => at - ball.beams![i]));
      expect(gaps.size).toBe(1);
      return { targets: ball.targets, gap: [...gaps][0] };
    };
    const [few, many] = [beams('0'), beams('5')];
    expect(few.targets).toHaveLength(4);
    expect(many.targets.length).toBeGreaterThan(15);
    expect(many.gap).toBeLessThan(few.gap);
    // Clockwise from the top.
    expect(few.targets.slice(-1)).toEqual([cellAt(0, 0)]);
  });

  it.each(['-', '#', '~'])('a disco ball and %s turn items into special pieces one by one, then set them all off', (mark) => {
    const b = boardWith({ '3,3': '*', '3,4': `0${mark}`, '0,0': '0', '0,7': '0', '7,0': '0', '7,7': '0', '5,2': '0' });
    const { blasts, clears, primed, transforms } = b.swap(cellAt(3, 3), cellAt(3, 4)).steps[0];
    const [ball, ...others] = blasts;
    // Every item gets a beam, and turns as it lands. The piece that was swapped is special already.
    expect(ball.targets).toHaveLength(6);
    const landed = ball.beams!.map((at) => at + BEAM_MS);
    expect(transforms.map((t) => [t.cell, t.delay])).toEqual(ball.targets.map((cell, i) => [cell, landed[i]]).filter(([cell]) => cell !== cellAt(3, 3)));
    expect(new Set(landed).size).toBe(6);
    // Nothing but the ball itself goes before the last one has turned.
    const last = Math.max(...landed);
    for (const { delay } of [...others, ...primed, ...clears.filter((c) => c.cell !== ball.cell)]) expect(delay).toBeGreaterThan(last);
    expect(new Set(others.map((x) => x.delay)).size).toBeGreaterThan(1);
  });

  it('an arrow and a firework in a corner fire the lines that fit', () => {
    const b = boardWith({ '0,1': '0-', '0,0': '1#' });
    const turn = b.swap(cellAt(0, 1), cellAt(0, 0));
    expect(turn.steps.slice(0, 2).map((s) => s.blasts.map((x) => x.type))).toEqual([['row', 'row'], ['col', 'col']]);
    expect(turn.steps.slice(0, 2).map((s) => s.clears.length)).toEqual([16, 16]);
  });

  it('a firework explodes again after everything falls, and is gone after that', () => {
    const b = boardWith({ '4,3': '0#' });
    const t = b.activate(cellAt(4, 3));
    const id = t.steps[0].primed[0].id;
    // The item under it went, so it fell one row.
    expect(t.steps[0].falls.find((f) => f.id === id)!.to).toBe(cellAt(5, 3));
    expect(t.steps[1].blasts[0]).toMatchObject({ type: 'firework', cell: cellAt(5, 3), reach: 1 });
    expect(t.steps[1].clears).toHaveLength(9);
    expect(b.grid.some((p) => p!.id === id || p!.primed)).toBe(false);
  });
  it('two fireworks clear 5x5, twice', () => {
    const b = boardWith({ '4,3': '0#', '4,4': '1#' });
    const t = b.swap(cellAt(4, 3), cellAt(4, 4));
    expect(cleared(t).size).toBe(24);
    expect(t.steps[1].blasts[0].reach).toBe(2);
  });
  it('a firework matched into a new special piece still gets its second explosion', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0', '3,3': '0#', '4,4': '0' });
    const t = b.swap(cellAt(3, 3), cellAt(4, 3));
    expect(t.steps[0].created.map((c) => [c.piece.special, c.cell === cellAt(4, 3)])).toEqual([['col', false]]);
    expect(t.steps[1].blasts[0].type).toBe('firework');
  });
  it('a disco ball clears every item of the kind it is swapped with', () => {
    const b = boardWith({ '4,3': '*', '4,4': '0', '0,0': '0', '7,7': '0' });
    expect(cleared(b.swap(cellAt(4, 3), cellAt(4, 4)))).toEqual(
      new Set([cellAt(4, 4), cellAt(4, 3), cellAt(0, 0), cellAt(7, 7)]),
    );
  });
  it('a disco ball and a firework turn that kind into fireworks and set them off', () => {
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
  it('two disco balls charge up, then burn their halves of the board item by item, row by row from the top', () => {
    const pair = [cellAt(4, 3), cellAt(4, 4)];
    const { blasts, clears } = boardWith({ '4,3': '*', '4,4': '*' }).swap(pair[1], pair[0]).steps[0];
    expect(blasts.map((x) => [x.type, x.balls])).toEqual([['laser', pair]]);
    const at = (row: number, col: number) => (clears.find((c) => c.cell === cellAt(row, col))!.delay - LASER_CHARGE_MS) / LASER_STEP_MS;
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((col) => at(0, col))).toEqual([0, 1, 2, 3, 3, 2, 1, 0]);
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((col) => at(1, col))).toEqual([7, 6, 5, 4, 4, 5, 6, 7]);
    expect(at(7, 0)).toBe(31);
    for (const cell of pair) expect(clears.find((c) => c.cell === cell)!.delay).toBe(LASER_END_MS);
  });
  it('the lasers set off special pieces as they get to them, and the balls stay to the end', () => {
    const { blasts, clears } = boardWith({ '4,3': '*', '4,4': '*', '2,3': '0|' }).swap(cellAt(4, 3), cellAt(4, 4)).steps[0];
    expect(blasts.map((x) => [x.type, x.delay])).toEqual([['laser', 0], ['col', LASER_CHARGE_MS + 11 * LASER_STEP_MS]]);
    expect(clears.find((c) => c.cell === cellAt(4, 3))!.delay).toBe(LASER_END_MS);
  });
});

describe('wings', () => {
  it('clear a plus shape, then fly to one plain item elsewhere', () => {
    const b = boardWith({ '4,1': '0~', '4,2': '0', '3,3': '0', '0,0': '1#' });
    const t = b.swap(cellAt(3, 3), cellAt(4, 3));
    const [target] = t.steps[0].blasts[0].targets;
    expect(t.steps[0].blasts[0].type).toBe('wings');
    expect(cleared(t)).toEqual(new Set([cellAt(4, 1), cellAt(4, 2), cellAt(4, 3), cellAt(3, 1), cellAt(5, 1), cellAt(4, 0), target]));
    expect(cleared(t).size).toBe(7);
    expect(target).not.toBe(cellAt(0, 0));
  });
  it('two wings send three to different items', () => {
    const b = boardWith({ '4,3': '0~', '4,4': '1~' });
    expect(cleared(b.swap(cellAt(4, 3), cellAt(4, 4))).size).toBe(2 + 3 + 3);
  });
  it('carry a firework and an arrow to where they land', () => {
    for (const [mark, type] of [['1#', 'firework'], ['1-', 'row']]) {
      const b = boardWith({ '4,3': '0~', '4,4': mark });
      const [flight, blast] = b.swap(cellAt(4, 3), cellAt(4, 4)).steps[0].blasts;
      expect(flight.type).toBe('wings');
      expect([blast.type, blast.cell]).toEqual([type, flight.targets[0]]);
      expect(blast.delay).toBeGreaterThan(0);
    }
  });
  it('with a disco ball, every item of that kind takes off', () => {
    const b = boardWith({ '4,3': '*', '4,4': '0~', '0,0': '0', '7,7': '0' });
    const t = b.swap(cellAt(4, 3), cellAt(4, 4));
    expect(t.steps[0].blasts.filter((x) => x.type === 'wings')).toHaveLength(3);
    expect(cleared(t).size).toBe(4 + 3 + (2 + 3 + 2));
  });
});

describe('tapping', () => {
  const tap = (mark: string) => {
    const b = boardWith({ '4,3': mark });
    return cleared(b.activate(cellAt(4, 3))).size;
  };
  it('sets off each special piece where it is', () => {
    expect([tap('0-'), tap('0|'), tap('0#'), tap('0~')]).toEqual([8, 8, 8, 6]);
    expect(boardWith({ '4,3': '0-' }).activate(cellAt(4, 3)).steps[0].matches).toBe(0);
  });
  it('a disco ball clears the commonest item', () => {
    const b = boardWith({ '4,3': '*' });
    const most = Math.max(...[3, 4, 5].map((k) => b.grid.filter((p) => p!.kind === k).length));
    expect(cleared(b.activate(cellAt(4, 3))).size).toBe(most + 1);
  });
  it('does nothing to a plain item', () => {
    expect(boardWith({}).activate(0).valid).toBe(false);
  });
});

describe('swapping a special piece with a plain item', () => {
  it('sets it off where it lands, even with no match', () => {
    const b = boardWith({ '4,3': '0-' });
    const t = b.swap(cellAt(4, 3), cellAt(3, 3));
    expect(t.valid).toBe(true);
    for (let col = 0; col < COLS; col++) expect(cleared(t).has(cellAt(3, col))).toBe(true);
  });
  it('stays on the board when the plain item makes a match without it', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0', '3,3': '0', '4,3': '1-' });
    const arrow = b.grid[cellAt(4, 3)]!.id;
    const t = b.swap(cellAt(3, 3), cellAt(4, 3));
    expect(cleared(t)).toEqual(new Set([cellAt(4, 1), cellAt(4, 2), cellAt(4, 3)]));
    expect(t.steps[0].blasts).toEqual([]);
    expect(t.steps[0].falls.find((f) => f.id === arrow)?.from).toBe(cellAt(3, 3));
  });
  it('goes off when it is part of the match itself', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0', '3,3': '0-' });
    expect(cleared(b.swap(cellAt(3, 3), cellAt(4, 3))).size).toBe(8);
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
        expect(findMoves(b.grid).length).toBeGreaterThan(0);
      }
    }
    expect([...seen].sort()).toEqual(['ball', 'col', 'firework', 'row', 'wings']);
  });

  it('a saved board comes back the same', () => {
    const b = new Board(seeded(5));
    const m = b.hint()!;
    b.swap(m.a, m.b);
    expect(new Board(seeded(9), b.save()).save()).toEqual(b.save());
  });
});

describe('power-ups on the board', () => {
  it('clears one item, and sets off a special piece', () => {
    expect([...cleared(boardWith({ '3,3': '0' }).zap(cellAt(3, 3)))]).toEqual([cellAt(3, 3)]);
    expect(cleared(boardWith({ '3,3': '0-' }).zap(cellAt(3, 3))).size).toBe(COLS);
  });
  it('swaps neighbours that make no match, and leaves special pieces unspent', () => {
    const b = boardWith({ '3,3': '0-', '3,4': '1' });
    const [arrow, other] = [b.grid[cellAt(3, 3)], b.grid[cellAt(3, 4)]];
    const turn = b.place(cellAt(3, 3), cellAt(3, 4));
    expect([turn.valid, turn.steps]).toEqual([true, []]);
    expect([b.grid[cellAt(3, 4)], b.grid[cellAt(3, 3)]]).toEqual([arrow, other]);
    expect(b.place(cellAt(3, 3), cellAt(5, 5)).valid).toBe(false);
  });
  it('still matches when a placed item lines up', () => {
    const b = boardWith({ '3,2': '0', '3,3': '0', '3,4': '1', '3,5': '0' });
    expect(cleared(b.place(cellAt(3, 4), cellAt(3, 5)))).toEqual(new Set([cellAt(3, 2), cellAt(3, 3), cellAt(3, 4)]));
  });
  it('shuffles the same pieces into a playable board', () => {
    const b = new Board(seeded(4));
    const ids = b.grid.map((p) => p!.id).sort();
    const turn = b.shuffle();
    expect(b.grid.map((p) => p!.id).sort()).toEqual(ids);
    expect(turn.shuffle!.every(({ id, to }) => b.grid[to]!.id === id)).toBe(true);
    expect(findMatches(b.grid)).toEqual([]);
    expect(findMoves(b.grid).length).toBeGreaterThan(0);
  });
  it('plants special pieces without making a match', () => {
    for (let s = 0; s < 50; s++) {
      const b = new Board(seeded(s));
      b.plant(['wings', 'row', 'firework', 'ball']);
      expect(b.grid.map((p) => p!.special).filter((x) => x !== 'none').sort()).toEqual(['ball', 'firework', 'row', 'wings']);
      expect(findMatches(b.grid)).toEqual([]);
    }
  });
});
