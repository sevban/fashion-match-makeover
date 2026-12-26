import { describe, expect, it } from 'vitest';
import { readBelts } from '../src/core/belts';
import { Board } from '../src/core/board';
import { LEVELS } from '../src/core/levels';
import { seeded } from '../src/core/rng';
import { BOUQUET, COLS, cellAt, isBouquet, type Piece } from '../src/core/types';

const EMPTY = '........';
const at = (row: number, belt: string) => Array.from({ length: 8 }, (_, r) => (r === row ? belt : EMPTY));

/** Quiet filler that matches nothing. */
function quiet(belts: string[]): Board {
  const b = new Board(seeded(1), undefined, undefined, undefined, undefined, belts);
  b.grid = b.grid.map((_, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    return { id: 1000 + cell, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none' };
  });
  return b;
}

/** Make a match of three in the top row, far from the belt, by swapping. */
function move(b: Board) {
  for (const c of [cellAt(0, 0), cellAt(0, 1), cellAt(1, 2)]) b.grid[c]!.kind = 0;
  const turn = b.swap(cellAt(0, 2), cellAt(1, 2));
  expect(turn.valid).toBe(true);
  return turn;
}
const slides = (steps: { slides: unknown[] }[]) => steps.filter((s) => s.slides.length);

describe('reading belts', () => {
  it('follows the arrows from the start of the belt', () => {
    expect(readBelts(at(4, '.<<<....'))).toEqual([[cellAt(4, 3), cellAt(4, 2), cellAt(4, 1)]]);
    expect(readBelts(['>v......', '.v......'])).toEqual([[0, 1, 9]]);
  });
  it('keeps belts apart, and does not run off the side of the board', () => {
    const belts = readBelts(['......>>', '>>......']);
    expect(belts).toEqual([[6, 7], [8, 9]]);
  });
  it('reads loops', () => {
    expect(readBelts(['>v......', '^<......'])).toEqual([[0, 1, 9, 8]]);
  });
  it('refuses two belts that run into the same square', () => {
    expect(() => readBelts(['>v<.....', '.v......'])).toThrow();
  });
});

describe('belts', () => {
  it('carry every item one square after a swap, and the last one back to the start', () => {
    const b = quiet(at(6, '>>>>>>>>'));
    const row = b.grid.slice(cellAt(6, 0), cellAt(7, 0)).map((p) => p!.id);
    const { steps } = move(b);
    expect(slides(steps)).toHaveLength(1);
    expect(slides(steps)[0].slides).toEqual(row.map((id, c) => ({ id, from: cellAt(6, c), to: cellAt(6, (c + 1) % 8) })));
  });
  it('move after a special piece is tapped', () => {
    const b = quiet(at(6, '>>>>>>>>'));
    b.grid[cellAt(1, 1)]!.special = 'row';
    expect(slides(b.activate(cellAt(1, 1)).steps)).toHaveLength(1);
  });
  it('stay still for power-ups, shuffles and swaps that do nothing', () => {
    const b = quiet(at(6, '>>>>>>>>'));
    expect(slides(b.zap(cellAt(1, 1)).steps)).toHaveLength(0);
    expect(slides(b.shuffle().steps)).toHaveLength(0);
    const still = quiet(at(6, '>>>>>>>>'));
    const ids = still.grid.map((p) => p!.id);
    expect(still.swap(cellAt(4, 3), cellAt(3, 3)).valid).toBe(false);
    expect(still.grid.map((p) => p!.id)).toEqual(ids);
  });
  it('clear a match that they make', () => {
    const b = quiet(at(6, '>>>.....'));
    // Column 2 has two roses under the belt's end, and the belt brings the third.
    for (const c of [cellAt(6, 1), cellAt(5, 2), cellAt(7, 2)]) b.grid[c]!.kind = 1;
    const ids = [cellAt(6, 1), cellAt(5, 2), cellAt(7, 2)].map((c) => b.grid[c]!.id);
    const { steps } = move(b);
    const slid = steps.findIndex((s) => s.slides.length);
    const cleared = steps[slid + 1].clears.map((c) => c.id);
    expect(cleared).toEqual(expect.arrayContaining(ids));
  });
  it('carry locked items and bouquets', () => {
    const b = quiet(at(6, '>>>>>>>>'));
    b.grid[cellAt(6, 3)]!.layers = 1;
    b.grid[cellAt(6, 5)]!.kind = BOUQUET;
    move(b);
    expect(b.grid[cellAt(6, 4)]!.layers).toBe(1);
    expect(isBouquet(b.grid[cellAt(6, 6)]!)).toBe(true);
  });
});

describe('levels 76 to 90', () => {
  it.each(LEVELS.slice(75, 90).map((level, i) => [76 + i, level] as const))('level %i has a belt that touches no wall, gift or gap', (_, level) => {
    const cells = readBelts(level.belts).flat();
    expect(cells.length).toBeGreaterThan(0);
    for (const cell of cells) expect('oOgG#').not.toContain((level.layout ?? []).join('')[cell] ?? '.');
  });
});
