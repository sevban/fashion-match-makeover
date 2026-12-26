import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { comboLevel } from '../src/core/combo';
import { LEVELS } from '../src/core/levels';
import { seeded } from '../src/core/rng';
import { COLS, cellAt, type Piece } from '../src/core/types';

/** Quiet filler that matches nothing, with a match of three ready in the top left corner, and potions at some squares: cell to next kind. */
function quiet(potions: Record<number, number>): Board {
  const b = new Board(seeded(1));
  b.grid = b.grid.map((_, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    return { id: 1000 + cell, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none', ...(cell in potions ? { potion: potions[cell] } : {}) };
  });
  for (const c of [cellAt(0, 0), cellAt(0, 1), cellAt(1, 2)]) b.grid[c]!.kind = 0;
  return b;
}
const match = (b: Board) => b.swap(cellAt(0, 2), cellAt(1, 2));
const FAR = cellAt(6, 6);

describe('love potions', () => {
  it('turn their item into the one in the bottle after a move, and show a different one next', () => {
    const b = quiet({ [FAR]: 1 });
    const step = match(b).steps.find((s) => s.brewed)!;
    expect(step.transforms).toMatchObject([{ id: 1000 + FAR, piece: { kind: 1 } }]);
    const { kind, potion } = b.grid[FAR]!;
    expect(kind).toBe(1);
    expect(potion).not.toBe(1);
    expect(step.clears).toEqual([]);
  });
  it('can finish a match by themselves', () => {
    const b = quiet({ [FAR]: 1 });
    b.grid[cellAt(6, 5)]!.kind = b.grid[cellAt(6, 4)]!.kind = 1;
    const { steps } = match(b);
    const after = steps[steps.findIndex((s) => s.brewed) + 1];
    expect(after.clears.map((c) => c.cell)).toContain(FAR);
    expect(after.breaks).toMatchObject([{ type: 'potion', cell: FAR, left: 0 }]);
    expect(b.grid.some((p) => p!.potion !== undefined)).toBe(false);
  });
  it('are cleared with their item, and rest when a power-up is used', () => {
    const b = quiet({ [FAR]: 1, [cellAt(4, 1)]: 2 });
    const { kind } = b.grid[cellAt(4, 1)]!;
    const { steps } = b.zap(FAR);
    expect(steps[0].breaks).toMatchObject([{ type: 'potion', cell: FAR }]);
    expect(steps.some((s) => s.brewed)).toBe(false);
    expect(b.grid[cellAt(4, 1)]).toMatchObject({ kind, potion: 2 });
  });
  it('do not count as a cascade', () => {
    const step = { clears: [], slides: [], grown: [] };
    const turn = (brewed: boolean) => ({ steps: [step, step, brewed ? { ...step, brewed } : step] }) as unknown as Parameters<typeof comboLevel>[0];
    expect(comboLevel(turn(false))).toBe(0);
    expect(comboLevel(turn(true))).toBeNull();
  });
  it('are never replaced by a boost, and stay the same after a shuffle and a save', () => {
    const b = new Board(seeded(4), undefined, undefined, ['tt......', ...Array(6).fill('........'), '......tt']);
    b.plant(['row', 'col', 'firework', 'wings', 'ball']);
    b.shuffle();
    const held = b.grid.filter((p) => p!.potion !== undefined);
    expect(held).toHaveLength(4);
    expect(held.every((p) => p!.special === 'none' && p!.potion !== p!.kind)).toBe(true);
    const back = new Board(seeded(5), b.save());
    expect(back.grid.map((p) => p!.potion)).toEqual(b.grid.map((p) => p!.potion));
  });
});

it('levels 241 to 255 all have potions', () => {
  for (const { goals } of LEVELS.slice(240, 255)) expect(goals.some((g) => g.type === 'clear' && g.obstacle === 'potion')).toBe(true);
});
