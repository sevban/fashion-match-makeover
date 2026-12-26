import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { Run, progress } from '../src/core/level';
import { LEVELS } from '../src/core/levels';
import { readPortals, routesThrough } from '../src/core/portals';
import { seeded } from '../src/core/rng';
import { COLS, ROWS, WALL, cellAt, heldBy } from '../src/core/types';
import { along } from '../src/view/route';

const EMPTY = '........';
/** Column 1 empties into the top of column 6. */
const DOWN_AND_OVER = ['......a.', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '.A......'];
/** Columns 2 and 5 trade places half way down. */
const CROSSED = [EMPTY, EMPTY, EMPTY, '..A..B..', '..b..a..', EMPTY, EMPTY, EMPTY];

/** Quiet filler that matches nothing. */
function quiet(map: string[]): Board {
  const board = new Board(seeded(1), undefined, undefined, undefined, map);
  board.grid = Array.from({ length: COLS * ROWS }, (_, cell) => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    return { id: 1000 + cell, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none' as const };
  });
  return board;
}

describe('routes', () => {
  it('are the columns when there are no portals', () => {
    const routes = routesThrough([]);
    expect(routes).toHaveLength(COLS);
    expect(routes[2]).toEqual([2, 10, 18, 26, 34, 42, 50, 58]);
  });
  it('carry on from the way in to the way out', () => {
    const routes = routesThrough(readPortals(DOWN_AND_OVER));
    expect(routes).toHaveLength(COLS - 1);
    expect(routes[1]).toHaveLength(16);
    expect(routes[1].slice(7, 9)).toEqual([cellAt(7, 1), cellAt(0, 6)]);
  });
  it('refuse a map that would leave squares empty or go round in a circle', () => {
    expect(() => routesThrough(readPortals([EMPTY, EMPTY, EMPTY, '..A.....', '.....a..', EMPTY, EMPTY, EMPTY]))).toThrow('Nothing can fall');
    expect(() => routesThrough(readPortals(['..a.....', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '..A.....']))).toThrow('circle');
  });
});

describe('portals', () => {
  it('pull the item at the way in out of the other end', () => {
    const b = quiet(DOWN_AND_OVER);
    const moved = b.grid[cellAt(7, 1)]!.id;
    const [step] = b.zap(cellAt(0, 6)).steps;
    expect(step.falls).toContainEqual({ id: moved, from: cellAt(7, 1), to: cellAt(0, 6) });
    expect(step.falls).toHaveLength(8);
    expect(step.spawns).toMatchObject([{ to: cellAt(0, 1), drop: 1 }]);
    expect(step.sent).toBe(1);
  });
  it('swap what falls down two columns', () => {
    const b = quiet(CROSSED);
    const moved = b.grid[cellAt(3, 2)]!.id;
    const [step] = b.zap(cellAt(6, 5)).steps;
    expect(step.falls).toContainEqual({ id: moved, from: cellAt(3, 2), to: cellAt(4, 5) });
    expect(step.spawns).toMatchObject([{ to: cellAt(0, 2) }]);
  });
  it('do nothing for squares above them', () => {
    expect(quiet(CROSSED).zap(cellAt(2, 2)).steps[0].sent).toBe(0);
  });
  it('let items drop past a wall on the way through', () => {
    const b = quiet(CROSSED);
    b.grid[cellAt(4, 5)] = { id: 1, kind: WALL, special: 'none', layers: 1 };
    const moved = b.grid[cellAt(3, 2)]!.id;
    const [step] = b.zap(cellAt(5, 5)).steps;
    expect(step.falls).toContainEqual({ id: moved, from: cellAt(3, 2), to: cellAt(5, 5) });
    expect(step.sent).toBe(1);
  });
  it('count towards a goal, and draw wings to the squares that pull items through', () => {
    const b = quiet(DOWN_AND_OVER);
    b.wantsSent = true;
    b.grid[cellAt(4, 3)]!.special = 'wings';
    const [step] = b.activate(cellAt(4, 3)).steps;
    expect(step.blasts[0].targets[0] % COLS).toBe(6);
    expect(progress({ type: 'send', count: 9 }, step)).toBe(step.sent);
    expect(step.sent).toBe(1);
  });
  it('stay with the level when a game is saved', () => {
    const run = new Run(18, LEVELS[17], seeded(4));
    const again = new Run(18, LEVELS[17], seeded(1), JSON.parse(JSON.stringify(run.save())));
    expect(again.board.routes).toEqual(run.board.routes);
    expect(again.board.wantsSent).toBe(true);
  });
  it('never share a square with a wall or gift box', () => {
    for (const level of LEVELS) {
      const board = new Board(seeded(1), undefined, level.kinds, level.layout, level.portals, [], [], [], level.jumps);
      for (const { from, to } of board.stops.flatMap((s) => s.portals)) for (const c of [from, to]) expect([null, 'lock']).toContain(heldBy(board.grid[c]!));
    }
  });
});

describe('an item on its way', () => {
  const route = routesThrough(readPortals(DOWN_AND_OVER))[1];
  it('starts above the board and stops in the middle of its square', () => {
    expect(along(route, -1)).toEqual({ x: 150, y: -50, scale: 1 });
    expect(along(route, 15)).toEqual({ x: 650, y: 750, scale: 1 });
  });
  it('shrinks into one end and grows out of the other', () => {
    const [sinking, rising] = [along(route, 7.4), along(route, 7.6)];
    expect([sinking.x, rising.x]).toEqual([150, 650]);
    expect(sinking.scale).toBeCloseTo(rising.scale);
    expect(sinking.scale).toBeLessThan(0.6);
  });
});
