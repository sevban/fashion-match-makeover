import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { LEVELS } from '../src/core/levels';
import { seeded } from '../src/core/rng';
import { COLS, cellAt, coverOf, heldBy, isDiary, type Piece } from '../src/core/types';

const [ROSE, COFFEE] = [0, 1];

/** Quiet filler that matches nothing, with three roses ready to line up in the top left corner, and diaries with these covers at some squares. */
function quiet(diaries: Record<number, number>): Board {
  const b = new Board(seeded(1));
  b.grid = b.grid.map((_, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    const id = 1000 + cell;
    return cell in diaries ? { id, kind: coverOf(diaries[cell]), special: 'none', layers: 1 } : { id, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none' };
  });
  for (const c of [cellAt(0, 0), cellAt(0, 1), cellAt(1, 2)]) b.grid[c]!.kind = ROSE;
  return b;
}
const match = (b: Board) => b.swap(cellAt(0, 2), cellAt(1, 2));
const shut = (b: Board) => b.grid.flatMap((p, c) => (isDiary(p!.kind) ? [c] : []));
const [UNDER, NEXT] = [cellAt(1, 1), cellAt(0, 3)];

describe('secret diaries', () => {
  it('show the item in the layout, one mark for each', () => {
    const b = new Board(seeded(1), undefined, undefined, ['mnpqrs..', ...Array(7).fill('........')]);
    expect(b.grid.slice(0, 6).map((p) => coverOf(p!.kind))).toEqual([0, 1, 2, 3, 4, 5]);
    expect(b.grid.slice(0, 6).every((p) => heldBy(p!) === 'diary')).toBe(true);
  });
  it('open to a match of the item on the cover beside them, and to no other', () => {
    const b = quiet({ [UNDER]: ROSE, [NEXT]: COFFEE });
    expect(match(b).steps[0].breaks).toEqual([{ type: 'diary', id: 1000 + UNDER, cell: UNDER, delay: 0, left: 0 }]);
    expect(shut(b)).toEqual([NEXT]);
  });
  it('all open when one match is beside several', () => {
    const b = quiet({ [UNDER]: ROSE, [NEXT]: ROSE });
    match(b);
    expect(shut(b)).toEqual([]);
  });
  it('stay shut when a blast hits them, but open when it clears the right item beside them', () => {
    const at = cellAt(5, 4);
    const b = quiet({ [at]: ROSE });
    b.grid[cellAt(5, 0)]!.special = 'row';
    b.activate(cellAt(5, 0));
    expect(shut(b)).toEqual([at]);
    b.grid[cellAt(5, 5)]!.kind = ROSE;
    b.grid[cellAt(5, 0)]!.special = 'row';
    b.activate(cellAt(5, 0));
    expect(shut(b)).toEqual([]);
  });
  it('are opened by the hammer', () => {
    const b = quiet({ [cellAt(5, 4)]: COFFEE });
    expect(b.zap(cellAt(5, 4)).steps[0].breaks).toMatchObject([{ type: 'diary', left: 0 }]);
    expect(shut(b)).toEqual([]);
  });
  it('are never where wings fly', () => {
    for (let seed = 0; seed < 20; seed++) {
      const b = new Board(seeded(seed), undefined, undefined, ['........', ...Array(5).fill('mm.mm.mm'), '........', '........']);
      b.wantedObstacles = ['diary'];
      b.grid[63]!.special = 'wings';
      for (const { targets } of b.activate(63).steps[0].blasts) for (const c of targets) expect(c % COLS === 2 || c % COLS === 5 || c < 8 || c >= 48).toBe(true);
    }
  });
});

it('levels 196 to 210 all have diaries, with covers that are in play', () => {
  for (const { goals, kinds, layout } of LEVELS.slice(195, 210)) {
    expect(goals.some((g) => g.type === 'clear' && g.obstacle === 'diary')).toBe(true);
    for (const mark of layout!.join('').match(/[mnpqrs]/g)!) expect(kinds).toContain('mnpqrs'.indexOf(mark));
  }
});
