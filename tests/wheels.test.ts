import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { LEVELS } from '../src/core/levels';
import { seeded } from '../src/core/rng';
import { COLS, cellAt, type Piece } from '../src/core/types';
import { WHEEL_EVERY, readWheels } from '../src/core/wheels';

const E = '........';
const MAP = [E, E, E, E, '....AAAA', '....AAAA', '....AAAA', '....AAAA'];

/** Quiet filler that matches nothing, with a match of three ready in the top left corner. The item at 4,4 is the only coffee. */
function quiet(wheelIn: number, wheels = MAP): Board {
  const b = new Board(seeded(1), undefined, undefined, undefined, undefined, undefined, undefined, wheels);
  b.wheelIn = wheelIn;
  b.grid = b.grid.map((_, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    return { id: 1000 + cell, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none' };
  });
  for (const c of [cellAt(0, 0), cellAt(0, 1), cellAt(1, 2)]) b.grid[c]!.kind = 0;
  return b;
}
const match = (b: Board) => b.swap(cellAt(0, 2), cellAt(1, 2));

describe('reading wheels', () => {
  it('turns the corners into each other, clockwise', () => {
    const [{ corner, size, turn }] = readWheels(MAP);
    expect([corner, size]).toEqual([cellAt(4, 4), 4]);
    const to = new Map(turn);
    expect([to.get(cellAt(4, 4)), to.get(cellAt(4, 7)), to.get(cellAt(7, 7)), to.get(cellAt(7, 4))]).toEqual([cellAt(4, 7), cellAt(7, 7), cellAt(7, 4), cellAt(4, 4)]);
    expect([...to.values()].sort()).toEqual([...to.keys()].sort());
  });
  it('refuses anything that is not an even square', () => {
    for (const map of [['AAA.....', 'AAA.....', 'AAA.....'], ['AAAA....'], ['AA......', '.AA.....'], ['AA....AA']]) expect(() => readWheels(map)).toThrow();
  });
});

describe('wheels', () => {
  it('turn after every third move, and carry what is on them', () => {
    const b = quiet(1);
    const { steps } = match(b);
    const step = steps.find((s) => s.turned)!;
    expect(step.slides).toHaveLength(16);
    expect(step.slides).toContainEqual({ id: 1000 + cellAt(4, 4), from: cellAt(4, 4), to: cellAt(4, 7) });
    expect(b.wheelIn).toBe(WHEEL_EVERY);
  });
  it('count down on the other moves, and not for a power-up', () => {
    const b = quiet(3);
    b.zap(cellAt(7, 6));
    expect(b.wheelIn).toBe(3);
    expect(match(b).steps.some((s) => s.turned)).toBe(false);
    expect(b.wheelIn).toBe(2);
  });
  it('leave the puddles where they are', () => {
    const b = quiet(1);
    b.puddles.add(cellAt(7, 7));
    const { steps } = match(b);
    if (!steps.some((s) => s.breaks.length)) expect([...b.puddles]).toEqual([cellAt(7, 7)]);
    else expect(b.puddles.size).toBe(0);
  });
  it('keep their count in a save', () => {
    const b = quiet(3);
    match(b);
    const back = new Board(seeded(2), b.save(), undefined, undefined, undefined, undefined, undefined, MAP);
    expect(back.wheelIn).toBe(2);
    expect(new Board(seeded(2)).save()).not.toHaveProperty('wheel');
  });
});

it('levels 211 to 225 all have wheels, with nothing on them that has to stay put', () => {
  for (const { wheels, layout } of LEVELS.slice(210, 225)) {
    expect(readWheels(wheels).length).toBeGreaterThan(0);
    for (const [cell, mark] of [...wheels!.join('')].entries()) if (mark !== '.') expect(layout?.join('')[cell] ?? '.').toMatch(/[^#oOgiDCmnpqrs]/);
  }
});
