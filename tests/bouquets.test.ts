import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { Run, progress } from '../src/core/level';
import { LEVELS } from '../src/core/levels';
import { seeded } from '../src/core/rng';
import { BOUQUET, COLS, cellAt, isBouquet, type Piece } from '../src/core/types';

/** Quiet filler that matches nothing, with a bouquet at one square. */
function quiet(at: number, portals?: string[]): Board {
  const b = new Board(seeded(1), undefined, undefined, undefined, portals);
  b.grid = b.grid.map((_, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    return { id: 1000 + cell, kind: cell === at ? BOUQUET : 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none' };
  });
  return b;
}
const bouquets = (b: Board) => b.grid.flatMap((p, c) => (isBouquet(p!) ? [c] : []));

describe('bouquets', () => {
  it('fall when something under them goes, and leave at the bottom', () => {
    const b = quiet(cellAt(6, 2));
    const id = b.grid[cellAt(6, 2)]!.id;
    const { steps } = b.zap(cellAt(7, 2));
    expect(steps[0].falls).toContainEqual({ id, from: cellAt(6, 2), to: cellAt(7, 2) });
    expect(steps[1].delivered).toEqual([{ id, cell: cellAt(7, 2) }]);
    expect(progress({ type: 'deliver', count: 1 }, steps[1])).toBe(1);
    expect(bouquets(b)).toEqual([]);
    expect(b.grid.every(Boolean)).toBe(true);
  });
  it('go on through a portal at the bottom instead of leaving', () => {
    const b = quiet(cellAt(7, 1), ['......a.', ...Array(6).fill('........'), '.A......']);
    b.zap(cellAt(3, 6));
    expect(bouquets(b)).toEqual([cellAt(0, 6)]);
  });
  it('are not cleared by blasts, power-ups or wings', () => {
    const at = cellAt(4, 5);
    const b = quiet(at);
    b.grid[cellAt(4, 1)]!.special = 'row';
    const [step] = b.activate(cellAt(4, 1)).steps;
    expect(step.clears).toHaveLength(7);
    expect(bouquets(b)).toEqual([at]);
    expect(b.zap(at).valid).toBe(false);
    for (let seed = 0; seed < 40; seed++) {
      const w = new Board(seeded(seed), undefined, undefined, ['...@....', ...Array(7).fill('........')]);
      w.grid[cellAt(1, 3)]!.special = 'wings';
      w.activate(cellAt(1, 3));
      expect(bouquets(w)).toHaveLength(1);
    }
  });
  it('can be swapped when that makes a match', () => {
    const b = quiet(cellAt(4, 3));
    for (const c of [cellAt(4, 1), cellAt(4, 2), cellAt(3, 3)]) b.grid[c]!.kind = 0;
    expect(b.swap(cellAt(4, 3), cellAt(3, 3)).valid).toBe(true);
    expect(quiet(cellAt(4, 3)).swap(cellAt(4, 3), cellAt(3, 3)).valid).toBe(false);
  });
  it('stay where they are in a shuffle', () => {
    const b = quiet(cellAt(2, 2));
    b.shuffle();
    expect(bouquets(b)).toEqual([cellAt(2, 2)]);
  });
  it('draw wings to the squares under them', () => {
    const b = quiet(cellAt(1, 6));
    b.wantsDelivered = true;
    b.grid[cellAt(4, 2)]!.special = 'wings';
    const [target] = b.activate(cellAt(4, 2)).steps[0].blasts[0].targets;
    expect([target % COLS, target > cellAt(1, 6)]).toEqual([6, true]);
  });
  it('are in every level of chapter 5, as many as it asks for and none already at the end', () => {
    for (const [i, level] of LEVELS.slice(60, 75).entries()) {
      const { board } = new Run(61 + i, level, seeded(1));
      expect(level.goals).toContainEqual({ type: 'deliver', count: bouquets(board).length });
      for (const route of board.routes) expect(isBouquet(board.grid[route.at(-1)!]!)).toBe(false);
    }
  });
});
