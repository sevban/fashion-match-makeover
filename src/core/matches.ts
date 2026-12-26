import { COLS, ROWS, adjacent, cellAt, colOf, rowOf, type Grid, type Special } from './types';

export interface Match {
  kind: number;
  cells: number[];
  /** The special piece this shape earns. */
  earns: Special;
  /** Where the special piece appears unless the player's swap decides it. */
  center: number;
}

interface Run {
  kind: number;
  cells: number[];
  shape: 'across' | 'down' | 'square';
}

/** The kind a cell can match as. An item in a gift box matches nothing. */
const kindAt = (grid: Grid, cell: number) => (grid[cell]?.gift ? -1 : grid[cell]?.kind ?? -1);

function findRuns(grid: Grid): Run[] {
  const runs: Run[] = [];
  const scan = (line: number[], shape: Run['shape']) => {
    let start = 0;
    for (let i = 1; i <= line.length; i++) {
      const kind = kindAt(grid, line[start]);
      if (i < line.length && kind >= 0 && kindAt(grid, line[i]) === kind) continue;
      if (kind >= 0 && i - start >= 3) runs.push({ kind, cells: line.slice(start, i), shape });
      start = i;
    }
  };
  for (let r = 0; r < ROWS; r++) scan(Array.from({ length: COLS }, (_, c) => cellAt(r, c)), 'across');
  for (let c = 0; c < COLS; c++) scan(Array.from({ length: ROWS }, (_, r) => cellAt(r, c)), 'down');
  for (let r = 0; r < ROWS - 1; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      const cells = [cellAt(r, c), cellAt(r, c + 1), cellAt(r + 1, c), cellAt(r + 1, c + 1)];
      const kind = kindAt(grid, cells[0]);
      if (kind >= 0 && cells.every((cell) => kindAt(grid, cell) === kind)) runs.push({ kind, cells, shape: 'square' });
    }
  }
  return runs;
}

/** Lines of three or more and 2x2 squares, with any that share a cell joined into a single match. */
export function findMatches(grid: Grid): Match[] {
  const groups: Run[][] = [];
  for (const run of findRuns(grid)) {
    const touching = groups.filter((g) => g.some((o) => o.cells.some((c) => run.cells.includes(c))));
    for (const g of touching) groups.splice(groups.indexOf(g), 1);
    groups.push([...touching.flat(), run]);
  }
  return groups.map((runs) => {
    const across = runs.filter((r) => r.shape === 'across');
    const down = runs.filter((r) => r.shape === 'down');
    const square = runs.find((r) => r.shape === 'square');
    const lines = [...across, ...down];
    const longest = lines.length ? lines.reduce((a, b) => (b.cells.length > a.cells.length ? b : a)) : square!;
    const cross = across.flatMap((h) => h.cells).find((c) => down.some((v) => v.cells.includes(c)));
    let earns: Special = 'none';
    if (longest.cells.length >= 5) earns = 'ball';
    else if (cross !== undefined) earns = 'firework';
    // Four across earns an arrow that runs down the column, and the other way round.
    else if (longest !== square && longest.cells.length === 4) earns = longest.shape === 'across' ? 'col' : 'row';
    else if (square) earns = 'wings';
    return {
      kind: longest.kind,
      cells: [...new Set(runs.flatMap((r) => r.cells))],
      earns,
      center: cross ?? longest.cells[Math.floor(longest.cells.length / 2)],
    };
  });
}

export interface Move {
  a: number;
  b: number;
  value: number;
}

const isCombo = (grid: Grid, a: number, b: number) => {
  const p = grid[a];
  const q = grid[b];
  if (!p || !q || p.layers || q.layers) return false;
  return p.special === 'ball' || q.special === 'ball' || (p.special !== 'none' && q.special !== 'none');
};

/** Whether the piece at this cell is part of a line of three or a 2x2. Much cheaper than findMatches. */
function matchesAt(grid: Grid, cell: number): boolean {
  const kind = grid[cell]!.kind;
  if (kind < 0) return false;
  const [row, col] = [rowOf(cell), colOf(cell)];
  const same = (r: number, c: number) => r >= 0 && r < ROWS && c >= 0 && c < COLS && kindAt(grid, cellAt(r, c)) === kind;
  const reach = (dr: number, dc: number) => {
    let n = 0;
    while (n < 2 && same(row + dr * (n + 1), col + dc * (n + 1))) n++;
    return n;
  };
  if (reach(0, 1) + reach(0, -1) >= 2 || reach(1, 0) + reach(-1, 0) >= 2) return true;
  return [-1, 1].some((dr) => [-1, 1].some((dc) => same(row + dr, col) && same(row, col + dc) && same(row + dr, col + dc)));
}

/** Ice as a map of the board. An item swapped onto a square marked = slides on across the ice. */
export type IceMap = string[];
export const iceIn = (map: IceMap = []): ReadonlySet<number> => new Set([...map.join('')].flatMap((mark, cell) => (mark === '=' ? [cell] : [])));
const NO_ICE: ReadonlySet<number> = new Set();

export interface Slide {
  /** The squares the item at the first one crosses, up to where it stops. The items it passes move back by one. Two squares when there is no ice. */
  path: number[];
  /** The board afterwards. */
  grid: Grid;
}

/** Swap the item at `a` onto `b`. On ice it goes on until it is in a match, or the ice ends, or something that can't be swapped is in the way. */
export function slide(grid: Grid, a: number, b: number, ice = NO_ICE): Slide {
  const path = [a, b];
  const next = grid.slice();
  [next[a], next[b]] = [next[b], next[a]];
  if (!ice.has(b) || isCombo(grid, a, b)) return { path, grid: next };
  for (let at = b, to = b + b - a; !matchesAt(next, at) && ice.has(to) && adjacent(at, to) && !next[to]!.layers; at = to, to += b - a) {
    [next[at], next[to]] = [next[to], next[at]];
    path.push(to);
  }
  return { path, grid: next };
}

/** What a swap is worth: 0 when it does nothing. */
export function swapValue(grid: Grid, a: number, b: number, ice = NO_ICE): number {
  if (!adjacent(a, b) || !grid[a] || !grid[b] || grid[a].layers || grid[b].layers) return 0;
  if (isCombo(grid, a, b)) return 20;
  // A special piece goes off when it is swapped and nothing matches.
  const special = grid[a].special !== 'none' || grid[b].special !== 'none' ? 2 : 0;
  if (grid[a].kind === grid[b].kind && !ice.has(b)) return special;
  const { path, grid: next } = slide(grid, a, b, ice);
  if (!path.some((cell) => matchesAt(next, cell))) return special;
  const bonus = { none: 0, wings: 2, row: 3, col: 3, firework: 5, ball: 10 };
  return findMatches(next).reduce((sum, m) => sum + m.cells.length + bonus[m.earns], special);
}

/** Every swap that does something. `a` is the item to push, which matters on ice. */
export function findMoves(grid: Grid, ice = NO_ICE): Move[] {
  const moves: Move[] = [];
  for (let a = 0; a < grid.length; a++) {
    const near = [];
    if (colOf(a) < COLS - 1) near.push(a + 1);
    if (rowOf(a) < ROWS - 1) near.push(a + COLS);
    for (const b of near) {
      const value = swapValue(grid, a, b, ice);
      if (value > 0) moves.push({ a, b, value });
      // Pushing the other one is a different move only when it slides further.
      if (!ice.has(a) || slide(grid, b, a, ice).path.length < 3) continue;
      const back = swapValue(grid, b, a, ice);
      if (back > 0) moves.push({ a: b, b: a, value: back });
    }
  }
  return moves;
}

export { isCombo };
