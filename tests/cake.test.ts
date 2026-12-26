import { describe, expect, it } from 'vitest';
import { Board, CAKE_SLICES, setsOf } from '../src/core/board';
import { Run, progress } from '../src/core/level';
import { LEVELS } from '../src/core/levels';
import { seeded } from '../src/core/rng';
import { CAKE, COLS, DOOR, WALL, cellAt, heldBy, type Piece } from '../src/core/types';

const square = (row: number, col: number) => [cellAt(row, col), cellAt(row, col + 1), cellAt(row + 1, col), cellAt(row + 1, col + 1)];

/** Quiet filler that matches nothing, with a match of three ready in row 0 and a cake. */
function quiet(cake: number[], layers = CAKE_SLICES): Board {
  const b = new Board(seeded(1));
  b.grid = b.grid.map((_, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    const id = 1000 + cell;
    return cake.includes(cell) ? { id, kind: CAKE, special: 'none', layers } : { id, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none' };
  });
  for (const c of [cellAt(0, 0), cellAt(0, 1), cellAt(1, 2)]) b.grid[c]!.kind = 0;
  return b;
}
const match = (b: Board) => b.swap(cellAt(0, 2), cellAt(1, 2));
const slices = (b: Board, cake: number[]) => cake.map((c) => b.grid[c]!.layers);

describe('party cakes', () => {
  it('lose a slice for each quarter a match is beside', () => {
    const [one, two] = [square(0, 3), square(1, 0)];
    const b = quiet(one);
    expect(match(b).steps[0].breaks).toMatchObject([{ type: 'cake', left: CAKE_SLICES - 1 }]);
    expect(slices(b, one)).toEqual(Array(4).fill(CAKE_SLICES - 1));
    const c = quiet(two);
    match(c);
    expect(slices(c, two)).toEqual(Array(4).fill(CAKE_SLICES - 2));
  });
  it('cannot be swapped, and lose only a slice to a kiss', () => {
    const cake = square(4, 4);
    const b = quiet(cake);
    expect(heldBy(b.grid[cake[0]]!)).toBe('cake');
    expect(b.place(cake[0], cellAt(4, 3)).valid).toBe(false);
    b.zap(cake[0]);
    expect(slices(b, cake)).toEqual(Array(4).fill(CAKE_SLICES - 1));
  });
  it('blast the whole board with the last slice, and count once', () => {
    const cake = square(4, 4);
    const b = quiet(cake, 1);
    b.grid[cellAt(7, 0)] = { id: 1, kind: WALL, special: 'none', layers: 2 };
    b.grid[cellAt(7, 7)] = { id: 2, kind: DOOR, special: 'none', layers: 1 };
    b.dark.add(cellAt(2, 7));
    const [step] = b.zap(cake[0]).steps;
    expect(step.blasts.map((x) => x.type)).toEqual(['all']);
    expect(step.clears).toHaveLength(64 - 4 - 2);
    expect(step.breaks.find((x) => x.type === 'cake')!.ids).toEqual(cake.map((c) => 1000 + c));
    expect(progress({ type: 'clear', obstacle: 'cake', count: 1 }, step)).toBe(1);
    // Walls take one hit, doors none, and the lights come on.
    expect(b.grid[cellAt(7, 0)]).toMatchObject({ kind: WALL, layers: 1 });
    expect(b.grid[cellAt(7, 7)]!.kind).toBe(DOOR);
    expect(b.dark.size).toBe(0);
    expect(b.grid.some((p) => p!.kind === CAKE)).toBe(false);
  });
  it('take a slice from each other', () => {
    const other = square(1, 5);
    const b = quiet(square(5, 1), 1);
    for (const c of other) b.grid[c] = { id: 2000 + c, kind: CAKE, special: 'none', layers: CAKE_SLICES };
    const [step] = b.zap(cellAt(5, 1)).steps;
    expect(step.breaks.filter((x) => x.type === 'cake' && !x.left)).toHaveLength(1);
    expect(b.grid[other[0]]!.layers).toBeLessThanOrEqual(CAKE_SLICES - 4);
  });
});

describe('levels 136 to 150', () => {
  it('have cakes, each on four squares and not touching another', () => {
    for (const [i, level] of LEVELS.slice(135, 150).entries()) {
      const { grid } = new Run(136 + i, level, seeded(1)).board;
      const cakes = setsOf(CAKE, grid.map((p) => p!.kind));
      expect(cakes.length).toBeGreaterThan(0);
      for (const cake of cakes) expect(cake).toEqual(square(Math.floor(cake[0] / COLS), cake[0] % COLS));
    }
  });
});
