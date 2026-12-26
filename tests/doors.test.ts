import { describe, expect, it } from 'vitest';
import { Board, doorsAmong } from '../src/core/board';
import { Run } from '../src/core/level';
import { LEVELS } from '../src/core/levels';
import { seeded } from '../src/core/rng';
import { COLS, DOOR, cellAt, heldBy, type Piece, type Turn } from '../src/core/types';

/** Quiet filler that matches nothing, with a match of three ready in the top left corner, doors at some squares and a key at others. */
function quiet(doors: number[], keys: number[]): Board {
  const b = new Board(seeded(1));
  b.grid = b.grid.map((_, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    const id = 1000 + cell;
    if (doors.includes(cell)) return { id, kind: DOOR, special: 'none', layers: 1 };
    return { id, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none', ...(keys.includes(cell) ? { key: true } : {}) };
  });
  for (const c of [cellAt(0, 0), cellAt(0, 1), cellAt(1, 2)]) b.grid[c]!.kind = 0;
  return b;
}
const match = (b: Board) => b.swap(cellAt(0, 2), cellAt(1, 2));
const opened = (turn: Turn) => turn.steps.flatMap((s) => s.breaks).filter((x) => x.type === 'door').map((x) => x.cell).sort((x, y) => x - y);
const doorsOn = (b: Board) => b.grid.flatMap((p, c) => (p!.kind === DOOR ? [c] : []));

const NEAR = [cellAt(3, 0), cellAt(3, 1), cellAt(4, 1)];
const FAR = [cellAt(7, 6), cellAt(7, 7)];

describe('keys', () => {
  it('open the nearest doors, all that join up, and leave the others', () => {
    const b = quiet([...NEAR, ...FAR], [cellAt(0, 1)]);
    const turn = match(b);
    expect(opened(turn)).toEqual(NEAR);
    expect(doorsOn(b)).toEqual(FAR);
    expect(b.grid.every(Boolean)).toBe(true);
  });
  it('open a set each when two go at once', () => {
    const b = quiet([...NEAR, ...FAR], [cellAt(0, 0), cellAt(0, 1)]);
    expect(opened(match(b))).toEqual([...NEAR, ...FAR]);
  });
  it('work when a blast or a power-up clears the item', () => {
    const b = quiet(FAR, [cellAt(5, 4)]);
    b.grid[cellAt(5, 0)]!.special = 'row';
    expect(opened(b.activate(cellAt(5, 0)))).toEqual(FAR);
    const c = quiet(FAR, [cellAt(5, 4)]);
    expect(opened(c.zap(cellAt(5, 4)))).toEqual(FAR);
  });
  it('are saved', () => {
    const b = quiet(FAR, [cellAt(5, 4)]);
    const again = new Board(seeded(1), b.save());
    expect(again.grid[cellAt(5, 4)]!.key).toBe(true);
    expect(again.save()).toEqual(b.save());
  });
});

describe('doors', () => {
  it('cannot be swapped, matched open, blasted or kissed', () => {
    const at = cellAt(1, 1);
    const b = quiet([at, cellAt(5, 7)], []);
    expect(heldBy(b.grid[at]!)).toBe('door');
    expect(b.place(at, cellAt(1, 0)).valid).toBe(false);
    expect(b.zap(at).valid).toBe(false);
    match(b);
    b.grid[cellAt(5, 0)]!.special = 'row';
    b.activate(cellAt(5, 0));
    expect(doorsOn(b)).toEqual([at, cellAt(5, 7)]);
  });
  it('are never where wings fly to', () => {
    for (let seed = 0; seed < 30; seed++) {
      const b = new Board(seeded(seed), undefined, undefined, ['...k....', ...Array(4).fill('........'), ...Array(3).fill('DDDDDDDD')]);
      b.wantedObstacles = ['door'];
      b.grid[cellAt(2, 2)]!.special = 'wings';
      const [step] = b.activate(cellAt(2, 2)).steps;
      // The key is all the level needs, so they go for that.
      expect(step.blasts[0].targets).toEqual([cellAt(0, 3)]);
    }
  });
});

describe('levels 121 to 135', () => {
  it('have doors, and a key for every set', () => {
    for (const [i, level] of LEVELS.slice(120, 135).entries()) {
      const { grid } = new Run(121 + i, level, seeded(1)).board;
      const sets = doorsAmong(grid.map((p) => p!.kind));
      expect(sets.length).toBeGreaterThan(0);
      expect(grid.filter((p) => p!.key)).toHaveLength(sets.length);
    }
  });
});
