import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { Run } from '../src/core/level';
import { LEVELS } from '../src/core/levels';
import { seeded } from '../src/core/rng';
import { COLS, cellAt, type Piece } from '../src/core/types';

/** Quiet filler that matches nothing, with a match of three ready in the top left corner and some squares dark. */
function quiet(...dark: number[]): Board {
  const b = new Board(seeded(1));
  b.grid = b.grid.map((_, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    return { id: 1000 + cell, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none' };
  });
  for (const c of [cellAt(0, 0), cellAt(0, 1), cellAt(1, 2)]) b.grid[c]!.kind = 0;
  b.dark = new Set(dark);
  return b;
}
const match = (b: Board) => b.swap(cellAt(0, 2), cellAt(1, 2));
const lit = (b: Board, turn = match(b)) => turn.steps.flatMap((s) => s.breaks).filter((x) => x.type === 'dark').map((x) => x.cell).sort((x, y) => x - y);

describe('dark squares', () => {
  it('light up when a match is made on them or beside them, and only then', () => {
    const b = quiet(cellAt(0, 0), cellAt(0, 3), cellAt(1, 1), cellAt(1, 3), cellAt(6, 6));
    expect(lit(b)).toEqual([cellAt(0, 0), cellAt(0, 3), cellAt(1, 1)]);
    expect([...b.dark]).toEqual([cellAt(1, 3), cellAt(6, 6)]);
  });
  it('light up when a blast or a power-up hits them, with a locked item in them too', () => {
    const b = quiet(cellAt(5, 6), cellAt(4, 6));
    b.grid[cellAt(5, 0)]!.special = 'row';
    b.grid[cellAt(5, 6)]!.layers = 1;
    expect(lit(b, b.activate(cellAt(5, 0)))).toEqual([cellAt(5, 6)]);
    expect(lit(b, b.zap(cellAt(4, 6)))).toEqual([cellAt(4, 6)]);
  });
  it('do not stop the items in them from being swapped', () => {
    const b = quiet(cellAt(1, 2), cellAt(0, 2));
    expect(match(b).valid).toBe(true);
  });
  it('are left out of hints while there is something to see', () => {
    const b = quiet(cellAt(0, 0));
    expect(b.hidden({ a: cellAt(0, 2), b: cellAt(1, 2) })).toBe(true);
    expect(b.hidden(b.hint()!)).toBe(false);
    // With no light anywhere, there is still a hint.
    b.dark = new Set(b.grid.keys());
    expect(b.hint()).not.toBeNull();
  });
  it('are saved', () => {
    const b = quiet(cellAt(3, 3));
    expect([...new Board(seeded(1), b.save()).dark]).toEqual([cellAt(3, 3)]);
    expect(quiet().save()).not.toHaveProperty('dark');
  });
});

describe('levels 106 to 120', () => {
  it('all ask for lights, and start with something the player can see to do', () => {
    for (const [i, level] of LEVELS.slice(105, 120).entries()) {
      expect(level.goals.some((g) => g.type === 'clear' && g.obstacle === 'dark')).toBe(true);
      for (let seed = 0; seed < 20; seed++) {
        const { board } = new Run(106 + i, level, seeded(seed));
        expect(board.hidden(board.hint()!)).toBe(false);
      }
    }
  });
});
