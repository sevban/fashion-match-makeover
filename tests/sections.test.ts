import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Board, gapsIn, sectionsAround } from '../src/core/board';
import { Run } from '../src/core/level';
import { CHAPTERS, LEVELS } from '../src/core/levels';
import { findMatches, findMoves } from '../src/core/matches';
import { readPortals, routesThrough } from '../src/core/portals';
import { seeded } from '../src/core/rng';
import { COLS, GAP, ROWS, WALL, cellAt, isGap } from '../src/core/types';
import { load, store } from '../src/storage';
import { along } from '../src/view/route';

const SIDES = Array(ROWS).fill('....#...');
const FLOORS = ['........', '........', '........', '########', '........', '........', '........', '........'];

/** Quiet filler that matches nothing, round the gaps of a layout. */
function quiet(layout: string[]): Board {
  const board = new Board(seeded(1), undefined, undefined, layout);
  board.grid = board.grid.map((p, cell) => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    return isGap(p!) ? p : { id: 1000 + cell, kind: 3 + ((c + r * 2 + (r >> 1)) % 3), special: 'none' as const };
  });
  return board;
}
const third = CHAPTERS[2].levels.map((level, i) => [31 + i, level] as const);

describe('sections', () => {
  it('are the whole board without gaps, and its parts with them', () => {
    expect(sectionsAround(new Set()).map((s) => s.length)).toEqual([64]);
    expect(sectionsAround(gapsIn(SIDES)).map((s) => s.length)).toEqual([32, 24]);
    // The end of one row is not beside the start of the next.
    expect(sectionsAround(gapsIn(Array(ROWS).fill('.######.'))).map((s) => s.length)).toEqual([8, 8]);
  });
  it('are in every level of chapter 3', () => {
    for (const [, level] of third) expect(sectionsAround(gapsIn(level.layout)).length).toBeGreaterThan(1);
  });
});

describe('gaps', () => {
  it('let items drop past them', () => {
    const b = quiet(FLOORS);
    const above = b.grid[cellAt(2, 0)]!.id;
    const [step] = b.zap(cellAt(4, 0)).steps;
    expect(step.falls).toContainEqual({ id: above, from: cellAt(2, 0), to: cellAt(4, 0) });
    expect(step.spawns).toMatchObject([{ to: cellAt(0, 0), drop: 1 }]);
  });
  it('fill the squares below a gap at the top', () => {
    const routes = routesThrough([], gapsIn(['#.......', ...Array(7).fill('........')]));
    expect(routes.map((r) => r.length).sort()).toEqual([7, 8, 8, 8, 8, 8, 8, 8]);
  });
  it('work with a portal on each side', () => {
    const portals = readPortals(['........', '........', '.A....B.', '........', '.b....a.', '........', '........', '........']);
    const route = routesThrough(portals, gapsIn(FLOORS))[1];
    expect(route.slice(2, 4)).toEqual([cellAt(2, 1), cellAt(4, 6)]);
  });
  it('cannot be swapped, cleared or hit', () => {
    const b = quiet(SIDES);
    const gap = cellAt(4, 4);
    expect([b.swap(gap, gap - 1).valid, b.place(gap, gap + 1).valid, b.zap(gap).valid]).toEqual([false, false, false]);
    b.grid[cellAt(4, 2)]!.special = 'row';
    const [step] = b.activate(cellAt(4, 2)).steps;
    expect(step.breaks).toEqual([]);
    expect(step.clears.some((c) => c.cell === cellAt(4, 7))).toBe(true);
    expect(step.blasts[0].targets).not.toContain(gap);
    expect(b.grid.filter((p) => p!.kind === GAP)).toHaveLength(8);
  });
  it('stay out of the way of wings', () => {
    for (let seed = 0; seed < 40; seed++) {
      const b = new Board(seeded(seed), undefined, undefined, SIDES);
      b.grid[cellAt(4, 3)]!.special = 'wings';
      for (const cell of b.activate(cellAt(4, 3)).steps[0].blasts[0].targets) expect(cell % COLS).not.toBe(4);
    }
  });
});

describe('a section with no moves', () => {
  it('is shuffled without touching the others', () => {
    const b = quiet(SIDES);
    // A move on the left that leaves the right as it was, with nothing to swap there.
    Object.assign(b.grid[cellAt(4, 0)]!, { kind: 0 });
    Object.assign(b.grid[cellAt(4, 1)]!, { kind: 0 });
    Object.assign(b.grid[cellAt(3, 2)]!, { kind: 0 });
    const right = b.sections[1];
    for (const c of right) b.grid[c]!.kind = [1, 2, 3, 4, 5, 0][(c % COLS + Math.floor(c / COLS) * 2) % 6];
    expect(findMoves(b.grid).some((m) => right.includes(m.a))).toBe(false);
    const turn = b.swap(cellAt(3, 2), cellAt(4, 2));
    expect([turn.valid, turn.part]).toEqual([true, true]);
    expect(findMoves(b.grid).some((m) => right.includes(m.a))).toBe(true);
    expect(findMatches(b.grid)).toEqual([]);
  });
  it('hardly ever stays that way in a level', () => {
    let stuck = 0;
    let seen = 0;
    for (const [number, level] of third) {
      const rng = seeded(number);
      const { board } = new Run(number, level, rng);
      for (let i = 0; i < 25; i++) {
        const moves = findMoves(board.grid);
        const m = moves[Math.floor(rng() * moves.length)];
        board.swap(m.a, m.b);
        const now = findMoves(board.grid);
        for (const section of board.sections) {
          seen++;
          if (!now.some((n) => section.includes(n.a))) stuck++;
        }
      }
    }
    expect(stuck / seen).toBeLessThan(0.01);
  });
});

describe('new items', () => {
  it('seldom leave the section they land in with no moves', () => {
    let shuffled = 0;
    let turns = 0;
    for (const number of [45, 60, 75]) {
      for (let seed = 0; seed < 8; seed++) {
        const rng = seeded(number * 100 + seed);
        const { board } = new Run(number, LEVELS[number - 1], rng);
        for (let i = 0; i < 25; i++) {
          const moves = board.moves();
          const m = moves[Math.floor(rng() * moves.length)];
          turns++;
          if (board.swap(m.a, m.b).shuffle) shuffled++;
        }
      }
    }
    // It was one in three before new items were picked with care.
    expect(shuffled / turns).toBeLessThan(0.15);
  });
});

describe('a saved game', () => {
  const memory = new Map<string, string>();
  beforeEach(() => {
    memory.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => memory.set(k, v) });
  });
  const saved = (change = (_: [number, ...unknown[]][]) => {}) => {
    const run = new Run(45, LEVELS[44], seeded(2)).save();
    change(run.board.cells);
    store({ ...load(), stars: Array(44).fill(1), run });
    return load().run;
  };
  it('comes back with its gaps', () => {
    expect(saved()?.level).toBe(45);
  });
  it('is dropped when its gaps no longer match the level', () => {
    expect(saved((cells) => (cells[cells.findIndex(([kind]) => kind === GAP)] = [0, 'none']))).toBe(null);
    expect(saved((cells) => (cells[cells.findIndex(([kind]) => kind !== GAP && kind !== WALL)] = [GAP, 'none', 1]))).toBe(null);
  });
});

it('an item drops straight past a gap', () => {
  const route = routesThrough([], gapsIn(FLOORS))[0];
  expect(along(route, 2.5)).toEqual({ x: 50, y: 350, scale: 1 });
});
