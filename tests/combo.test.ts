import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { BIG_COMBO, comboLevel, comboWord } from '../src/core/combo';
import { seeded } from '../src/core/rng';
import type { Step, Turn } from '../src/core/types';

const turn = (steps: number, clearsEach: number, pair = false) =>
  ({ valid: true, pair, shuffle: null, steps: Array.from({ length: steps }, () => ({ clears: Array(clearsEach).fill({}) }) as unknown as Step) }) as Turn;

describe('combo size', () => {
  it('ignores an ordinary match', () => {
    expect(comboLevel(turn(1, 3))).toBeNull();
    expect(comboLevel(turn(2, 4))).toBeNull();
    expect(comboLevel(turn(0, 0))).toBeNull();
  });

  it('grows with the cascades and stops at 3', () => {
    expect([3, 4, 5, 6, 12].map((steps) => comboLevel(turn(steps, 1)))).toEqual([0, 1, 2, 3, 3]);
  });

  it('counts one huge blast too', () => {
    expect([15, 20, 28, 40].map((clears) => comboLevel(turn(1, clears)))).toEqual([0, 1, 2, 3]);
  });

  it('treats two special pieces swapped together as big', () => {
    expect(comboLevel(turn(1, 8, true))).toBe(BIG_COMBO);
    expect(comboLevel(turn(6, 8, true))).toBe(3);
  });

  it('knows when the player swapped two special pieces', () => {
    const board = new Board(seeded(3));
    board.grid[0]!.special = 'row';
    board.grid[1]!.special = 'col';
    expect(board.swap(0, 1).pair).toBe(true);
    const move = board.hint()!;
    board.grid.forEach((p) => p!.special !== 'none' && (p!.special = 'none'));
    if (move.a !== move.b) expect(board.swap(move.a, move.b).pair).toBeFalsy();
  });
});

it('never shows the same message twice in a row', () => {
  for (let level = 0; level < 4; level++) {
    let last = '';
    for (let i = 0; i < 50; i++) {
      const word = comboWord(level, last);
      expect(word).toBeTruthy();
      expect(word).not.toBe(last);
      last = word;
    }
  }
});
