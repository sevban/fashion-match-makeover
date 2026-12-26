import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { LEVELS } from '../src/core/levels';
import { JUMP_EVERY } from '../src/core/portals';
import { seeded } from '../src/core/rng';
import { BOUQUET, COLS, cellAt, type Piece, type Turn } from '../src/core/types';

const EMPTY = '........';
/** From the foot of column 1 to the top of column 6, and later the other way. */
const [RIGHT, LEFT] = [['......a.', ...Array(6).fill(EMPTY), '.A......'], ['.a......', ...Array(6).fill(EMPTY), '......A.']];

/** Quiet filler that matches nothing, with a match of three ready in the top left corner. */
function fill(b: Board): Board {
  b.grid = b.grid.map((_, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    return { id: 1000 + cell, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none' };
  });
  for (const c of [cellAt(0, 0), cellAt(0, 1), cellAt(1, 2)]) b.grid[c]!.kind = 0;
  return b;
}
const quiet = (jumps = [LEFT]) => fill(new Board(seeded(1), undefined, undefined, undefined, RIGHT, [], [], [], jumps));
const match = (b: Board) => fill(b).swap(cellAt(0, 2), cellAt(1, 2));
const jumped = (turn: Turn) => turn.steps.some((s) => s.jumped);

describe('moving portals', () => {
  it('change places every few moves, and come back', () => {
    const b = quiet();
    const seen = Array.from({ length: JUMP_EVERY * 2 }, () => [jumped(match(b)), b.stop]);
    expect(seen).toEqual([[false, 0], [false, 0], [true, 1], [false, 1], [false, 1], [true, 0]]);
  });
  it('move the routes with them', () => {
    const b = quiet();
    for (let i = 0; i < JUMP_EVERY; i++) match(b);
    fill(b);
    const [step] = b.zap(cellAt(0, 1)).steps;
    expect(step.falls).toContainEqual({ id: 1000 + cellAt(7, 6), from: cellAt(7, 6), to: cellAt(0, 1) });
  });
  it('stay where they are when a power-up is used, and when the level has one place for them', () => {
    const b = quiet();
    for (let i = 0; i < JUMP_EVERY; i++) b.zap(cellAt(7, 0));
    expect([b.stop, b.jumpIn]).toEqual([0, JUMP_EVERY]);
    const still = quiet([]);
    for (let i = 0; i < JUMP_EVERY; i++) expect(jumped(match(still))).toBe(false);
    expect(still.save().jump).toBeUndefined();
  });
  it('hand over a bouquet that is at the end of a route afterwards', () => {
    const b = quiet();
    b.jumpIn = 1;
    fill(b);
    b.grid[cellAt(7, 1)] = { id: 1, kind: BOUQUET, special: 'none' };
    const { steps } = b.swap(cellAt(0, 2), cellAt(1, 2));
    const at = steps.findIndex((s) => s.jumped);
    expect(steps.slice(0, at).some((s) => s.delivered.length)).toBe(false);
    expect(steps[at + 1].delivered).toEqual([{ id: 1, cell: cellAt(7, 1) }]);
  });
  it('are saved where they are', () => {
    const b = quiet();
    for (let i = 0; i < JUMP_EVERY + 1; i++) match(b);
    const back = new Board(seeded(5), b.save(), undefined, undefined, RIGHT, [], [], [], [LEFT]);
    expect([back.stop, back.jumpIn, back.routes]).toEqual([1, JUMP_EVERY - 1, b.routes]);
  });
});

it('levels 271 to 285 all have portals that move, and count what goes through them', () => {
  for (const { jumps, goals } of LEVELS.slice(270, 285)) {
    expect(jumps!.length).toBeGreaterThan(0);
    expect(goals.some((g) => g.type === 'send')).toBe(true);
  }
});
