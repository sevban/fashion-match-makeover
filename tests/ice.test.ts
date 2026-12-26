import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { LEVELS } from '../src/core/levels';
import { findMoves } from '../src/core/matches';
import { seeded } from '../src/core/rng';
import { BOUQUET, COLS, WALL, cellAt, type Piece } from '../src/core/types';

const ROW = ['........', '........', '........', '........', '========'];

/** Filler that matches nothing, with ice across row 4. A rose at 4,0 lines up with the two under and over 4,5 if it gets that far. */
function quiet(ice = ROW, target = 5): Board {
  const b = new Board(seeded(1), undefined, undefined, undefined, undefined, undefined, ice);
  b.grid = b.grid.map((_, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    return { id: 1000 + cell, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none' };
  });
  for (const c of [cellAt(4, 0), cellAt(3, target), cellAt(5, target)]) b.grid[c]!.kind = 0;
  return b;
}
const push = (b: Board) => b.slide(cellAt(4, 0), cellAt(4, 1)).path.map((c) => c % COLS);

describe('ice', () => {
  it('carries an item on until it makes a match, and moves what it passes back by one', () => {
    const b = quiet();
    expect(push(b)).toEqual([0, 1, 2, 3, 4, 5]);
    const passed = [1, 2, 3, 4, 5].map((c) => b.grid[cellAt(4, c)]!.id);
    const { valid, steps } = b.swap(cellAt(4, 0), cellAt(4, 1));
    expect(valid).toBe(true);
    expect(steps[0].clears.map((c) => c.cell)).toEqual([cellAt(3, 5), cellAt(4, 5), cellAt(5, 5)]);
    expect([0, 1, 2, 3, 4].map((c) => b.grid[cellAt(4, c)]!.id)).toEqual(passed);
  });
  it('does not stop for a match behind it, which is cleared at the end', () => {
    const b = quiet();
    // The item that 4,1 holds moves back to 4,0, between two more of its kind.
    for (const c of [cellAt(3, 0), cellAt(5, 0)]) b.grid[c]!.kind = b.grid[cellAt(4, 1)]!.kind;
    expect(push(b)).toEqual([0, 1, 2, 3, 4, 5]);
    const cleared = b.swap(cellAt(4, 0), cellAt(4, 1)).steps[0].clears.map((c) => c.cell);
    expect(cleared).toEqual(expect.arrayContaining([cellAt(3, 0), cellAt(4, 0), cellAt(5, 0), cellAt(4, 5)]));
  });
  it('ends a slide where the ice ends, and the swap is refused if nothing lines up', () => {
    const b = quiet(['........', '........', '........', '........', '====....']);
    expect(push(b)).toEqual([0, 1, 2, 3]);
    const before = b.grid.slice();
    expect(b.swap(cellAt(4, 0), cellAt(4, 1)).valid).toBe(false);
    expect(b.grid).toEqual(before);
  });
  it('is only for the item that is pushed onto it', () => {
    const b = quiet();
    expect(b.slide(cellAt(3, 0), cellAt(4, 0)).path).toHaveLength(2);
    expect(b.slide(cellAt(4, 0), cellAt(3, 0)).path).toHaveLength(2);
  });
  it('is blocked by walls and locked items, but not by a bouquet', () => {
    const b = quiet();
    const at = cellAt(4, 3);
    const item = b.grid[at]!;
    b.grid[at] = { ...item, kind: WALL, layers: 1 };
    expect(push(b)).toEqual([0, 1, 2]);
    b.grid[at] = { ...item, layers: 1 };
    expect(push(b)).toEqual([0, 1, 2]);
    b.grid[at] = { ...item, kind: BOUQUET };
    expect(push(b)).toEqual([0, 1, 2, 3, 4, 5]);
  });
  it('keeps every move there would be without it', () => {
    for (let seed = 0; seed < 30; seed++) {
      const b = new Board(seeded(seed), undefined, undefined, undefined, undefined, undefined, Array(8).fill('========'));
      for (const m of findMoves(b.grid)) {
        const slid = b.moves().filter((s) => (s.a === m.a && s.b === m.b));
        expect(slid).toHaveLength(1);
        expect(slid[0].value).toBeGreaterThanOrEqual(m.value);
      }
      expect(b.moves().length).toBeGreaterThanOrEqual(findMoves(b.grid).length);
    }
  });
  it('sets off a special piece where it stops, and two of them where they meet', () => {
    const b = quiet(ROW, 7);
    b.grid[cellAt(3, 7)]!.kind = 4;
    b.grid[cellAt(5, 7)]!.kind = 4;
    b.grid[cellAt(4, 0)]!.special = 'col';
    expect(b.swap(cellAt(4, 0), cellAt(4, 1)).steps[0].blasts[0]).toMatchObject({ type: 'col', cell: cellAt(4, 7) });
    const pair = quiet();
    pair.grid[cellAt(4, 0)]!.special = pair.grid[cellAt(4, 1)]!.special = 'row';
    expect(push(pair)).toEqual([0, 1]);
  });
  it('is left alone by the Switch power-up', () => {
    const b = quiet();
    const { id } = b.grid[cellAt(4, 0)]!;
    b.place(cellAt(4, 0), cellAt(4, 1));
    expect(b.grid[cellAt(4, 1)]!.id).toBe(id);
  });
});

it('levels 181 to 195 all have ice, and never under a gap or a belt', () => {
  for (const { ice, layout, belts } of LEVELS.slice(180, 195)) {
    expect(ice!.map((row) => row.length)).toEqual(Array(8).fill(8));
    expect(ice!.join('')).toContain('=');
    for (const [cell, mark] of [...ice!.join('')].entries()) {
      if (mark !== '=') continue;
      expect(layout?.join('')[cell]).not.toBe('#');
      expect(belts?.join('')[cell] ?? '.').toBe('.');
    }
  }
});
