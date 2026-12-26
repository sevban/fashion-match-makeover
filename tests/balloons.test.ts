import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { LEVELS } from '../src/core/levels';
import { seeded } from '../src/core/rng';
import { BALLOON, BOUQUET, COLS, WALL, cellAt, heldBy, type Piece } from '../src/core/types';

/** Quiet filler that matches nothing, with a match of three ready in the top left corner and balloons at some squares. */
function quiet(balloons: number[], layout?: string[]): Board {
  const b = new Board(seeded(1), undefined, undefined, layout);
  b.grid = b.grid.map((p, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    const id = 1000 + cell;
    if (layout?.[r][c] === '#') return { ...p!, id };
    return balloons.includes(cell) ? { id, kind: BALLOON, special: 'none', layers: 1 } : { id, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none' };
  });
  for (const c of [cellAt(0, 0), cellAt(0, 1), cellAt(1, 2)]) b.grid[c]!.kind = 0;
  return b;
}
const match = (b: Board) => b.swap(cellAt(0, 2), cellAt(1, 2));
const balloonsOn = (b: Board) => b.grid.flatMap((p, c) => (p!.kind === BALLOON ? [c] : []));

describe('balloons', () => {
  it('go up a square after a move, and change places with what was there', () => {
    const at = cellAt(6, 5);
    const b = quiet([at]);
    const above = b.grid[cellAt(5, 5)]!.id;
    const { steps } = match(b);
    expect(steps.flatMap((s) => s.slides)).toEqual([
      { id: 1000 + at, from: at, to: cellAt(5, 5) },
      { id: above, from: cellAt(5, 5), to: at },
    ]);
    expect(balloonsOn(b)).toEqual([cellAt(5, 5)]);
  });
  it('go up together when one is under another', () => {
    const b = quiet([cellAt(5, 5), cellAt(6, 5)]);
    match(b);
    expect(balloonsOn(b)).toEqual([cellAt(4, 5), cellAt(5, 5)]);
  });
  it('stay where they are after a power-up', () => {
    const b = quiet([cellAt(6, 5)]);
    b.zap(cellAt(7, 0));
    b.shuffle();
    expect(balloonsOn(b)).toEqual([cellAt(6, 5)]);
  });
  it('are held down by a wall, and bring a bouquet down', () => {
    const b = quiet([cellAt(6, 5), cellAt(6, 7)]);
    b.grid[cellAt(5, 5)] = { id: 1, kind: WALL, special: 'none', layers: 2 };
    b.grid[cellAt(5, 7)] = { id: 2, kind: BOUQUET, special: 'none' };
    match(b);
    expect(balloonsOn(b)).toEqual([cellAt(5, 7), cellAt(6, 5)]);
    expect(b.grid[cellAt(6, 7)]!.kind).toBe(BOUQUET);
  });
  it('come back in at the bottom when they get away at the top or under a gap', () => {
    const b = quiet([cellAt(0, 6)]);
    match(b);
    expect(balloonsOn(b)).toHaveLength(1);
    expect(balloonsOn(b)[0]).toBeGreaterThanOrEqual(cellAt(7, 0));
    const split = quiet([cellAt(4, 6)], ['........', '........', '........', '########', ...Array(4).fill('........')]);
    match(split);
    expect(balloonsOn(split)[0]).toBeGreaterThanOrEqual(cellAt(7, 0));
  });
  it('pop when a match is made beside them or a blast hits them', () => {
    const b = quiet([cellAt(1, 1), cellAt(6, 5)]);
    expect(heldBy(b.grid[cellAt(1, 1)]!)).toBe('balloon');
    expect(match(b).steps[0].breaks).toMatchObject([{ type: 'balloon', cell: cellAt(1, 1), left: 0 }]);
    expect(balloonsOn(b)).toEqual([cellAt(5, 5)]);
    b.grid[cellAt(5, 0)]!.special = 'row';
    b.activate(cellAt(5, 0));
    expect(balloonsOn(b)).toEqual([]);
  });
});

it('levels 151 to 165 all ask for balloons', () => {
  for (const level of LEVELS.slice(150, 165)) expect(level.goals.some((g) => g.type === 'clear' && g.obstacle === 'balloon')).toBe(true);
});
