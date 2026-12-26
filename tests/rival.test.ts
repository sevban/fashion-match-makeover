import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { LEVELS } from '../src/core/levels';
import { seeded } from '../src/core/rng';
import { COLS, RIVAL, adjacent, cellAt, heldBy, type Piece } from '../src/core/types';

/** Quiet filler that matches nothing, with a match of three ready in the top left corner, and one rival. */
function quiet(rival: number, layers = 3): Board {
  const b = new Board(seeded(1));
  b.grid = b.grid.map((_, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    const id = 1000 + cell;
    return cell === rival ? { id, kind: RIVAL, special: 'none', layers } : { id, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none' };
  });
  for (const c of [cellAt(0, 0), cellAt(0, 1), cellAt(1, 2)]) b.grid[c]!.kind = 0;
  return b;
}
const match = (b: Board) => b.swap(cellAt(0, 2), cellAt(1, 2));
const at = (b: Board) => b.grid.findIndex((p) => p!.kind === RIVAL);
const [NEAR, FAR] = [cellAt(1, 1), cellAt(5, 5)];

describe('the rival', () => {
  it('steps onto an item beside them after a move and takes it, and their old square fills up', () => {
    const b = quiet(FAR);
    const step = match(b).steps.find((s) => s.walks.length)!;
    const [{ from, to, taken }] = step.walks;
    expect(from).toBe(FAR);
    expect(adjacent(from, to)).toBe(true);
    expect(taken).toBe(1000 + to);
    expect(step.clears).toEqual([]);
    expect(step.points).toBe(0);
    expect(at(b)).toBe(to);
    expect(b.grid.every(Boolean)).toBe(true);
    expect(b.grid.some((p) => p!.id === taken)).toBe(false);
  });
  it('is hit by a match beside them, and stays put for that move', () => {
    const b = quiet(NEAR);
    const { steps } = match(b);
    expect(steps[0].breaks).toMatchObject([{ type: 'rival', cell: NEAR, left: 2 }]);
    expect(steps.some((s) => s.walks.length)).toBe(false);
    expect(at(b)).toBe(NEAR);
  });
  it('goes home after the third hit', () => {
    const b = quiet(NEAR, 1);
    expect(match(b).steps[0].breaks).toMatchObject([{ type: 'rival', left: 0 }]);
    expect(at(b)).toBe(-1);
  });
  it('cannot be swapped, and does not walk when a power-up is used', () => {
    const b = quiet(FAR);
    expect(heldBy(b.grid[FAR]!)).toBe('rival');
    expect(b.swap(FAR, FAR + 1).valid).toBe(false);
    expect(b.zap(cellAt(7, 0)).steps.some((s) => s.walks.length)).toBe(false);
  });
  it('leaves special pieces and items that carry something alone', () => {
    const b = quiet(FAR);
    b.grid[FAR - 1]!.special = 'row';
    b.grid[FAR + 1]!.potion = 1;
    b.grid[FAR - COLS]!.key = true;
    b.grid[FAR + COLS]!.layers = 1;
    expect(match(b).steps.some((s) => s.walks.length)).toBe(false);
    expect(at(b)).toBe(FAR);
  });
  it('is saved with the hits left', () => {
    const b = quiet(FAR, 2);
    expect(new Board(seeded(5), b.save()).grid[FAR]).toMatchObject({ kind: RIVAL, layers: 2 });
  });
});

it('levels 256 to 270 all have a rival', () => {
  for (const { goals } of LEVELS.slice(255, 270)) expect(goals.some((g) => g.type === 'clear' && g.obstacle === 'rival')).toBe(true);
});
