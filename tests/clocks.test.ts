import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { Run, type Level } from '../src/core/level';
import { LEVELS } from '../src/core/levels';
import { seeded } from '../src/core/rng';
import { COLS, cellAt, type Piece } from '../src/core/types';

const LEVEL: Level = { moves: 20, kinds: [0, 1, 2, 3, 4, 5], goals: [{ type: 'clear', obstacle: 'clock', count: 2 }], layout: [...Array(7).fill('........'), '9......9'] };

/** A run whose board is quiet, with a match of three ready in the top left corner, and clocks at some squares. */
function quiet(clocks: Record<number, number>): Run {
  const run = new Run(166, LEVEL, seeded(1));
  run.board.grid = run.board.grid.map((_, cell): Piece => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    return { id: 1000 + cell, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none', ...(cell in clocks ? { clock: clocks[cell] } : {}) };
  });
  for (const c of [cellAt(0, 0), cellAt(0, 1), cellAt(1, 2)]) run.board.grid[c]!.kind = 0;
  return run;
}
const match = (run: Run) => {
  const turn = run.board.swap(cellAt(0, 2), cellAt(1, 2));
  run.take(turn);
  return turn;
};
const clocks = (run: Run) => run.board.grid.flatMap((p) => (p!.clock === undefined ? [] : [p!.clock]));
const [FAR, NEAR] = [cellAt(7, 7), cellAt(0, 0)];

describe('alarm clocks', () => {
  it('start at twice the number in the layout', () => {
    expect(clocks(new Run(166, LEVEL, seeded(1)))).toEqual([18, 18]);
  });
  it('count down with every move, but not with a power-up', () => {
    const run = quiet({ [FAR]: 5 });
    run.take(run.board.zap(cellAt(5, 3)), true);
    expect(clocks(run)).toEqual([5]);
    match(run);
    expect(clocks(run)).toEqual([4]);
  });
  it('turn off when their item is cleared, even on the last move before they ring', () => {
    const run = quiet({ [NEAR]: 1, [FAR]: 5 });
    expect(match(run).steps[0].breaks).toEqual([{ type: 'clock', id: 1000 + NEAR, cell: NEAR, delay: 0, left: 0 }]);
    expect([clocks(run), run.done, run.status]).toEqual([[4], [1], 'playing']);
  });
  it('lose the level when one rings, with moves still left', () => {
    const run = quiet({ [FAR]: 1 });
    match(run);
    expect([run.status, run.movesLeft, run.stars]).toEqual(['lost', 19, 0]);
  });
  it('get bought moves too, which bring the level back', () => {
    const run = quiet({ [FAR]: 1, [cellAt(5, 5)]: 4 });
    match(run);
    run.addMoves(5);
    expect([run.status, clocks(run)]).toEqual(['playing', [8, 5]]);
  });
  it('stop when moves are unlimited', () => {
    const run = quiet({ [FAR]: 1 });
    run.unlimited = true;
    match(run);
    expect([run.status, clocks(run)]).toEqual(['playing', [1]]);
  });
  it('fall and are shuffled with their item, and come back from a save', () => {
    const run = quiet({ [cellAt(3, 3)]: 7 });
    const { id } = run.board.grid[cellAt(3, 3)]!;
    run.board.zap(cellAt(4, 3));
    expect(run.board.grid[cellAt(4, 3)]).toMatchObject({ id, clock: 7 });
    run.board.shuffle();
    expect(run.board.grid.find((p) => p!.id === id)!.clock).toBe(7);
    const back = new Run(166, LEVEL, seeded(2), run.save());
    expect(back.save()).toEqual(run.save());
    expect(clocks(back)).toEqual([7]);
  });
  it('are never covered by a boost, and wings go for them', () => {
    const board = new Board(seeded(3), undefined, undefined, Array(8).fill('99999999').map((r, i) => (i ? r : '........')));
    board.plant(['row', 'firework', 'ball']);
    expect(board.grid.filter((p) => p!.clock !== undefined && p!.special !== 'none')).toEqual([]);
    const run = quiet({ [FAR]: 5 });
    run.board.wantedObstacles = ['clock'];
    run.board.grid[cellAt(3, 3)]!.special = 'wings';
    expect(run.board.activate(cellAt(3, 3)).steps[0].blasts[0].targets).toEqual([FAR]);
  });
});

it('levels 166 to 180 all ask for alarm clocks', () => {
  for (const level of LEVELS.slice(165, 180)) expect(level.goals.some((g) => g.type === 'clear' && g.obstacle === 'clock')).toBe(true);
});
