import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { Run } from '../src/core/level';
import { LEVELS } from '../src/core/levels';
import { findMatches } from '../src/core/matches';
import { seeded } from '../src/core/rng';
import { BALLOON, CAKE, DOOR, IVY, RIVAL, WALL, COLS, ROWS, cellAt, isDiary, isFixed, type Special } from '../src/core/types';

const SPECIAL: Record<string, Special> = { '-': 'row', '#': 'firework', '*': 'ball', w: 'wings' };

/** Quiet filler with changes: "0" a kind, "0-" a kind with a special, "0x" a locked item, "o" and "O" walls, "0g" a gift box, "0~" on a bubble. */
function boardWith(changes: Record<string, string>): Board {
  const board = new Board(seeded(1));
  board.grid = Array.from({ length: COLS * ROWS }, (_, cell) => {
    const [r, c] = [Math.floor(cell / COLS), cell % COLS];
    const text = changes[`${r},${c}`] ?? String(3 + ((c + r * 2 + (r >> 1)) % 3));
    if (text.includes('~')) board.bubbles.add(cell);
    if (text === 'o' || text === 'O') return { id: 1000 + cell, kind: WALL, special: 'none', layers: text === 'O' ? 2 : 1 };
    const piece = { id: 1000 + cell, kind: text[0] === '*' ? -1 : Number(text[0]), special: SPECIAL[text.at(-1)!] ?? 'none' };
    if (text.includes('g')) return { ...piece, layers: 3, gift: true };
    return text.includes('x') ? { ...piece, layers: 1 } : piece;
  });
  expect(findMatches(board.grid)).toEqual([]);
  return board;
}
/** Three in row 4, columns 1 to 3, made by moving 3,3 down. */
const match = (b: Board) => b.swap(cellAt(3, 3), cellAt(4, 3));
const ROW = { '4,1': '0', '4,2': '0', '3,3': '0' };

describe('bubbles', () => {
  it('dry up when the item on top is cleared, and only then', () => {
    const b = boardWith({ ...ROW, '4,1': '0~', '7,7': '3~' });
    const { breaks } = match(b).steps[0];
    expect(breaks).toEqual([{ type: 'bubble', cell: cellAt(4, 1), delay: 0, left: 0 }]);
    expect(b.bubbles.has(cellAt(4, 1))).toBe(false);
  });
});

describe('love locks', () => {
  it('stop an item from being swapped', () => {
    expect(match(boardWith({ ...ROW, '3,3': '0x' })).valid).toBe(false);
    expect(boardWith({ '4,3': '*', '4,4': '0x' }).swap(cellAt(4, 3), cellAt(4, 4)).valid).toBe(false);
  });
  it('open in a match and leave the item on the board', () => {
    const b = boardWith({ ...ROW, '4,1': '0x' });
    const id = b.grid[cellAt(4, 1)]!.id;
    const [step] = match(b).steps;
    expect(step.breaks).toMatchObject([{ type: 'lock', id, left: 0 }]);
    expect(step.clears.map((c) => c.cell).sort()).toEqual([cellAt(4, 2), cellAt(4, 3)]);
    expect(step.falls.some((f) => f.id === id)).toBe(false);
  });
  it('do not cost the special piece a longer match earns', () => {
    const b = boardWith({ ...ROW, '4,4': '0x' });
    expect(match(b).steps[0].created.map((c) => c.piece.special)).toEqual(['col']);
  });
});

describe('stone walls', () => {
  it('cannot be swapped, and clear when a match is made beside them', () => {
    const b = boardWith({ ...ROW, '5,2': 'o', '0,0': 'o' });
    expect(b.swap(cellAt(0, 0), cellAt(0, 1)).valid).toBe(false);
    expect(match(b).steps[0].breaks).toMatchObject([{ type: 'wall', cell: cellAt(5, 2), left: 0 }]);
    expect(b.grid[cellAt(5, 2)]!.kind).not.toBe(WALL);
    expect(b.grid[cellAt(0, 0)]!.kind).toBe(WALL);
  });
  it('take two hits when solid, and one hit a step however wide the match', () => {
    const b = boardWith({ ...ROW, '5,2': 'O' });
    expect(match(b).steps[0].breaks).toMatchObject([{ type: 'wall', left: 1 }]);
  });
  it('are hit by blasts', () => {
    const b = boardWith({ '4,3': '0-', '4,7': 'o' });
    expect(b.activate(cellAt(4, 3)).steps[0].breaks).toMatchObject([{ cell: cellAt(4, 7), left: 0 }]);
  });
  it('stay put while items drop past them', () => {
    const b = boardWith({ ...ROW, '2,1': 'O' });
    const above = b.grid[cellAt(1, 1)]!.id;
    const { falls, spawns } = match(b).steps[0];
    expect(falls).toContainEqual({ id: above, from: cellAt(1, 1), to: cellAt(3, 1) });
    expect(b.grid[cellAt(2, 1)]!.kind).toBe(WALL);
    expect(spawns.filter((s) => s.to % COLS === 1)).toMatchObject([{ to: cellAt(0, 1), drop: 1 }]);
  });
});

describe('obstacles beside items a disco ball clears', () => {
  const ball = { '4,3': '*', '4,4': '0' };
  const swap = (b: Board) => b.swap(cellAt(4, 3), cellAt(4, 4)).steps[0];
  it('are hit as the beam lands, and only beside those items', () => {
    const b = boardWith({ ...ball, '1,1': '0', '1,2': 'o', '0,1': '1g', '2,2': 'o', '6,6': 'o' });
    const { breaks, clears } = swap(b);
    const { delay } = clears.find((c) => c.cell === cellAt(1, 1))!;
    expect(breaks).toHaveLength(2);
    expect(breaks).toContainEqual({ type: 'wall', id: 1000 + cellAt(1, 2), cell: cellAt(1, 2), delay, left: 0 });
    expect(breaks).toContainEqual({ type: 'gift', id: 1000 + cellAt(0, 1), cell: cellAt(0, 1), delay, left: 2 });
  });
  it('are hit when the ball is tapped too', () => {
    const b = boardWith({ '4,3': '*', '1,1': 'o' });
    // Every item beside the wall is of the commonest kind.
    for (const c of [cellAt(0, 1), cellAt(1, 0)]) b.grid[c]!.kind = 5;
    for (const c of [cellAt(7, 0), cellAt(7, 2), cellAt(7, 4), cellAt(7, 6)]) b.grid[c]!.kind = 5;
    expect(b.activate(cellAt(4, 3)).steps[0].breaks).toMatchObject([{ type: 'wall', cell: cellAt(1, 1), left: 0 }]);
  });
  it('take one hit however many items go beside them', () => {
    const b = boardWith({ ...ball, '1,1': '0', '1,2': 'O', '1,3': '0' });
    expect(swap(b).breaks).toMatchObject([{ type: 'wall', left: 1 }]);
  });
  it('do not break beside a locked item, which stays', () => {
    expect(swap(boardWith({ ...ball, '1,1': '0x', '1,2': 'o' })).breaks.map((x) => x.type)).toEqual(['lock']);
  });
  it('light up when dark, and an item in the dark still gets its own beam', () => {
    const b = boardWith({ ...ball, '1,5': '0', '1,6': '0' });
    b.dark.add(cellAt(1, 6)).add(cellAt(0, 5)).add(cellAt(7, 0));
    const { breaks, blasts } = swap(b);
    expect(breaks.map((x) => [x.type, x.cell]).sort()).toEqual([['dark', cellAt(1, 6)], ['dark', cellAt(0, 5)]].sort());
    expect(blasts[0].targets).toContain(cellAt(1, 6));
    expect([...b.dark]).toEqual([cellAt(7, 0)]);
  });
  it('are left to the beams by the wings the ball sets off', () => {
    for (let seed = 0; seed < 20; seed++) {
      const b = boardWith({ '4,3': '*', '4,4': '0w', '0,6': '0', '1,1': '0', '1,2': 'o', '6,1': '0', '7,1': 'o' });
      b.wantedObstacles = ['wall'];
      const flights = swap(b).blasts.filter((x) => x.type === 'wings').flatMap((x) => x.targets);
      expect(flights.length).toBeGreaterThan(0);
      for (const wall of [cellAt(1, 2), cellAt(7, 1)]) expect(flights).not.toContain(wall);
    }
  });
});

describe('gift boxes', () => {
  it('lose a layer to each match beside them, and leave the item after the third', () => {
    const b = boardWith({ ...ROW, '5,2': '1g' });
    const box = b.grid[cellAt(5, 2)]!;
    expect(match(b).steps[0].breaks).toEqual([{ type: 'gift', id: box.id, cell: cellAt(5, 2), delay: 0, left: 2 }]);
    box.layers = 1;
    const cell = b.grid.indexOf(box);
    const { breaks, clears } = b.zap(cell).steps[0];
    expect(breaks).toMatchObject([{ type: 'gift', left: 0 }]);
    expect(clears).toEqual([]);
    expect([box.kind, box.layers, box.gift]).toEqual([1, 0, undefined]);
  });
  it('keep the item inside out of matches and swaps', () => {
    expect(findMatches(boardWith({ '4,1': '0', '4,2': '0', '4,3': '0g' }).grid)).toEqual([]);
    expect(boardWith({ '4,3': '*', '4,4': '0g' }).swap(cellAt(4, 3), cellAt(4, 4)).valid).toBe(false);
  });
  it('let the item match as soon as it is free', () => {
    const b = boardWith({ '4,1': '0', '4,2': '0', '4,3': '0g' });
    const turn = b.zap(cellAt(4, 3));
    expect(turn.steps[1].clears.map((c) => c.cell).sort()).toEqual([cellAt(4, 1), cellAt(4, 2), cellAt(4, 3)]);
  });
  it('stay put while items drop past them', () => {
    const b = boardWith({ ...ROW, '2,1': '1g' });
    const above = b.grid[cellAt(1, 1)]!.id;
    expect(match(b).steps[0].falls).toContainEqual({ id: above, from: cellAt(1, 1), to: cellAt(3, 1) });
    expect(b.grid[cellAt(2, 1)]!.gift).toBe(true);
  });
});

describe('wings', () => {
  it('fly to the obstacles a level asks for', () => {
    for (const [mark, type] of [['o', 'wall'], ['0x', 'lock'], ['4~', 'bubble']] as const) {
      const b = boardWith({ '4,3': '0w', '0,7': mark });
      b.wantedObstacles = [type];
      const { blasts, breaks } = b.activate(cellAt(4, 3)).steps[0];
      expect(blasts[0].targets).toEqual([cellAt(0, 7)]);
      expect(breaks).toMatchObject([{ type, left: 0 }]);
    }
  });
  it('land a firework on an item, never in place of an obstacle', () => {
    const b = boardWith({ '4,3': '0w', '4,4': '1#', '0,7': 'O' });
    b.wantedObstacles = ['wall'];
    const { blasts } = b.swap(cellAt(4, 3), cellAt(4, 4)).steps[0];
    expect(blasts[0].targets).not.toEqual([cellAt(0, 7)]);
    expect(b.grid.filter((p) => p!.kind === WALL).length).toBe(1);
  });
});

describe('levels with obstacles', () => {
  const withLayout = LEVELS.flatMap((l, i) => (l.layout ? [[i + 1, l] as const] : []));

  it('start after the first three levels, and ask for exactly what is on the board', () => {
    expect(withLayout[0][0]).toBe(4);
    for (const [, level] of withLayout) {
      expect(level.layout!.map((row) => row.length)).toEqual(Array(ROWS).fill(COLS));
      const marks = { bubble: /~/g, lock: /x/g, wall: /o/gi, gift: /g/g, ivy: /i/g, dark: /d/g, door: /D/g, cake: /CC/g, balloon: /b/g, clock: /[1-9]/g, diary: /[mnpqrs]/g, partner: /[uvw]/g, potion: /t/g, rival: /R/g };
      for (const g of level.goals) if (g.type === 'clear') expect(level.layout!.join('').match(marks[g.obstacle])).toHaveLength(g.count * (g.obstacle === 'cake' ? 2 : 1));
    }
  });

  it.each(withLayout)('settle to a full board with a move left, never move a wall or gift box, and count every obstacle once: level %i', (number, level) => {
    for (let seed = 0; seed < 3; seed++) {
      const rng = seeded(seed);
      const run = new Run(number, level, rng);
      const { board } = run;
      const walls = () => new Map(board.grid.flatMap((p, c) => (isFixed(p!) && p!.kind !== BALLOON && p!.kind !== RIVAL ? [[p!.id, c] as const] : [])));
      const start = walls();
      const where = new Map(board.grid.map((p, c) => [p!.id, c]));
      while (run.movesLeft > 0) {
        const moves = board.moves();
        const m = moves[Math.floor(rng() * moves.length)];
        const { path } = board.slide(m.a, m.b);
        const ids = path.map((cell) => board.grid[cell]!.id);
        const turn = board.swap(m.a, m.b);
        run.take(turn);
        for (const [i, id] of ids.entries()) where.set(id, i ? path[i - 1] : path.at(-1)!);
        for (const step of turn.steps) {
          for (const c of [...step.clears, ...step.delivered]) where.delete(c.id);
          for (const b of step.breaks) if (['wall', 'ivy', 'door', 'balloon', 'diary', 'rival'].includes(b.type) && !b.left) where.delete(b.id!);
          for (const b of step.breaks) for (const id of b.ids ?? []) where.delete(id);
          for (const c of step.created) where.set(c.piece.id, c.cell);
          for (const w of step.walks) {
            where.delete(w.taken);
            where.set(w.id, w.to);
          }
          for (const f of [...step.slides, ...step.falls]) where.set(f.id, f.to);
          for (const g of step.grown) {
            where.delete(g.id);
            where.set(g.piece.id, g.cell);
            start.set(g.piece.id, g.cell);
          }
          for (const s of step.spawns) where.set(s.piece.id, s.to);
        }
        for (const s of turn.shuffle ?? []) where.set(s.id, s.to);
        expect(where).toEqual(new Map(board.grid.map((p, c) => [p!.id, c])));
        expect(new Set(where.values()).size).toBe(COLS * ROWS);
        for (const [id, cell] of walls()) expect(start.get(id)).toBe(cell);
        expect(findMatches(board.grid)).toEqual([]);
        expect(board.moves().length).toBeGreaterThan(0);
      }
      const left = {
        bubble: board.bubbles.size,
        dark: board.dark.size,
        balloon: board.grid.filter((p) => p!.kind === BALLOON).length,
        cake: board.grid.filter((p) => p!.kind === CAKE).length / 4,
        door: board.grid.filter((p) => p!.kind === DOOR).length,
        lock: board.grid.filter((p) => !isFixed(p!) && p!.layers).length,
        wall: board.grid.filter((p) => p!.kind === WALL).length,
        ivy: board.grid.filter((p) => p!.kind === IVY).length,
        gift: board.grid.filter((p) => p!.gift).length,
        diary: board.grid.filter((p) => isDiary(p!.kind)).length,
        partner: board.grid.filter((p) => p!.partner).length,
        rival: board.grid.filter((p) => p!.kind === RIVAL).length,
        potion: board.grid.filter((p) => p!.potion !== undefined).length,
        clock: board.grid.filter((p) => p!.clock !== undefined).length,
      };
      level.goals.forEach((g, i) => g.type === 'clear' && expect(run.done[i] + left[g.obstacle]).toBe(g.count));
      expect(new Run(number, level, seeded(99), run.save()).save()).toEqual(run.save());
    }
  });
});

describe('power-ups', () => {
  it('Kiss clears any obstacle, even a solid wall, in one', () => {
    for (const [mark, type] of [['0g', 'gift'], ['O', 'wall'], ['0x', 'lock'], ['0~', 'bubble']] as const) {
      const b = boardWith({ '4,3': mark });
      expect(b.zap(cellAt(4, 3)).steps[0].breaks).toMatchObject([{ type, left: 0 }]);
    }
  });
  it('Switch refuses locked items and walls', () => {
    const b = boardWith({ '4,3': '0x', '6,3': 'o' });
    expect(b.place(cellAt(4, 3), cellAt(4, 4)).valid).toBe(false);
    expect(b.place(cellAt(6, 4), cellAt(6, 3)).valid).toBe(false);
  });
  it('Mixtape leaves walls where they are and keeps the locks', () => {
    const b = new Board(seeded(2), undefined, undefined, LEVELS[14].layout);
    const walls = () => b.grid.flatMap((p, c) => (isFixed(p!) ? [`${c} ${p!.id} ${p!.layers}`] : []));
    const locks = () => b.grid.filter((p) => !isFixed(p!) && p!.layers).length;
    const before = [walls(), locks()];
    b.shuffle();
    expect([walls(), locks()]).toEqual(before);
  });
  it('boosts never land on an obstacle', () => {
    for (let seed = 0; seed < 30; seed++) {
      const b = new Board(seeded(seed), undefined, undefined, LEVELS[14].layout);
      b.plant(['row', 'firework', 'ball']);
      expect(b.grid.filter((p) => p!.special !== 'none')).toHaveLength(3);
      expect(b.grid.some((p) => p!.special !== 'none' && p!.layers)).toBe(false);
      expect(b.grid.filter((p) => p!.kind === WALL)).toHaveLength(8);
    }
  });
});
