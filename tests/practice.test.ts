import { describe, expect, it } from 'vitest';
import { findMatches } from '../src/core/matches';
import { PRACTICES, practice } from '../src/core/practice';
import { seeded } from '../src/core/rng';
import { cellAt, type Special } from '../src/core/types';

const board = (name: string) => PRACTICES.find((p) => p.name === name)!;

describe('the level for testing', () => {
  it.each(PRACTICES.map((p) => [p.name, p] as const))('goes on for ever: %s', (_, p) => {
    for (let seed = 0; seed < 5; seed++) {
      const run = practice(p, seeded(seed));
      expect(findMatches(run.board.grid)).toEqual([]);
      for (let move = 0; move < 40; move++) {
        expect(run.status).toBe('playing');
        const { a, b } = run.board.hint()!;
        const turn = run.board.swap(a, b);
        expect(turn.valid).toBe(true);
        run.take(turn);
      }
      expect(run.status).toBe('playing');
    }
  });
  it('starts with a disco ball beside each other special piece', () => {
    const { grid } = practice(board('Pairs'), seeded(1)).board;
    const at = (row: number, col: number) => grid[cellAt(row, col)]!.special;
    expect([[1, 1], [1, 5], [4, 1], [4, 5]].map(([r, c]) => [at(r, c), at(r, c + 1)])).toEqual([['ball', 'row'], ['ball', 'firework'], ['ball', 'wings'], ['ball', 'ball']]);
  });
  it('turns any free item into any special piece, and back from a disco ball', () => {
    const { board: b } = practice(board('Plain board'), seeded(2));
    for (const special of ['ball', 'wings', 'row', 'ball', 'col', 'ball', 'firework'] satisfies Special[]) {
      expect(b.put(20, special)).toBe(true);
      expect(b.grid[20]).toMatchObject({ special });
      expect(b.grid[20]!.kind === -1).toBe(special === 'ball');
      expect(findMatches(b.grid)).toEqual([]);
    }
  });
  it('leaves obstacles and what they hold as they are', () => {
    const { board: b } = practice(board('Obstacles'), seeded(3));
    for (const [row, col] of [[4, 1], [4, 3], [6, 2], [6, 3]]) {
      const before = { ...b.grid[cellAt(row, col)]! };
      expect(b.put(cellAt(row, col), 'row')).toBe(false);
      expect(b.grid[cellAt(row, col)]).toEqual(before);
    }
  });
});
