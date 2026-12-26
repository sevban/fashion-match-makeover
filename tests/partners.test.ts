import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { LEVELS } from '../src/core/levels';
import { seeded } from '../src/core/rng';
import { COLS, cellAt, coverOf, isDiary, type Piece } from '../src/core/types';

/** Quiet filler that matches nothing, with a match of three ready in the top left corner, and dancers at some squares. */
function quiet(dancers: Record<number, number>): Board {
  const b = new Board(seeded(1));
  b.grid = b.grid.map((_, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    return { id: 1000 + cell, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none', ...(dancers[cell] ? { partner: dancers[cell] } : {}) };
  });
  for (const c of [cellAt(0, 0), cellAt(0, 1), cellAt(1, 2)]) b.grid[c]!.kind = 0;
  return b;
}
const match = (b: Board) => b.swap(cellAt(0, 2), cellAt(1, 2));
const dancers = (b: Board) => b.grid.flatMap((p) => (p!.partner ? [p!.partner] : []));
const [NEAR, FAR] = [cellAt(0, 0), cellAt(6, 6)];

describe('dance partners', () => {
  it('are both cleared when one is, and leave the other pairs alone', () => {
    const b = quiet({ [NEAR]: 1, [FAR]: 1, [cellAt(5, 1)]: 2, [cellAt(7, 7)]: 2 });
    const [step] = match(b).steps;
    expect(step.clears.map((c) => c.cell)).toContain(FAR);
    expect(step.breaks).toMatchObject([{ type: 'partner', cell: NEAR, left: 0 }, { type: 'partner', cell: FAR, from: NEAR, left: 0 }]);
    expect(step.breaks[0].from).toBeUndefined();
    expect(step.breaks[1].delay).toBeGreaterThan(step.breaks[0].delay);
    expect(dancers(b)).toEqual([2, 2]);
  });
  it('count once each when both are in the same match', () => {
    const b = quiet({ [NEAR]: 1, [cellAt(0, 1)]: 1 });
    expect(match(b).steps[0].breaks).toHaveLength(2);
    expect(dancers(b)).toEqual([]);
  });
  it('go together for a power-up too, and open a diary beside the partner', () => {
    const b = quiet({ [NEAR]: 3, [FAR]: 3 });
    const diary = cellAt(6, 5);
    b.grid[diary] = { id: 1, kind: coverOf(b.grid[FAR]!.kind), special: 'none', layers: 1 };
    b.zap(NEAR);
    expect(dancers(b)).toEqual([]);
    expect(b.grid.some((p) => isDiary(p!.kind))).toBe(false);
  });
  it('are never replaced by a boost, and stay partners after a shuffle and a save', () => {
    const b = new Board(seeded(4), undefined, undefined, ['uv......', ...Array(6).fill('........'), '......vu']);
    b.plant(['row', 'col', 'firework', 'wings', 'ball']);
    b.shuffle();
    expect(b.grid.filter((p) => p!.partner).every((p) => p!.special === 'none')).toBe(true);
    const back = new Board(seeded(5), b.save());
    expect(back.grid.map((p) => p!.partner)).toEqual(b.grid.map((p) => p!.partner));
    expect(dancers(back).sort()).toEqual([1, 1, 2, 2]);
  });
});

it('levels 226 to 240 all have partners, always two of each', () => {
  for (const { layout, goals } of LEVELS.slice(225, 240)) {
    expect(goals.some((g) => g.type === 'clear' && g.obstacle === 'partner')).toBe(true);
    for (const mark of 'uvw') expect([0, 2]).toContain(layout!.join('').split(mark).length - 1);
  }
});
