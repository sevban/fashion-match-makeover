import { COLS, ROWS } from './types';

/** Portals as a map of the board. A capital letter is the way in, at the foot of its square, and the same small letter is the way out, at the top of its square. A * is a golden portal, at the top of a column. */
export type PortalMap = string[];

export interface Portal {
  from: number;
  to: number;
}

/** A golden portal drops a special piece among the new items that arrive through it. */
export interface GoldenPortal {
  cell: number;
  /** Moves until it is ready. At 0, the next item it drops is a special piece. */
  left: number;
}

/** Moves a golden portal takes to get ready again. */
export const GOLD_EVERY = 4;
/** The first one comes sooner, so the player sees it work. */
export const GOLD_FIRST = 2;

/** Moving portals change places after this many moves. */
export const JUMP_EVERY = 3;

export const goldenIn = (map: PortalMap = []) => [...map.join('')].flatMap((mark, cell) => (mark === '*' ? [cell] : []));

export function readPortals(map: PortalMap = []): Portal[] {
  const marks = map.join('');
  return ['A', 'B', 'C'].filter((letter) => marks.includes(letter)).map((letter) => {
    const portal = { from: marks.indexOf(letter), to: marks.indexOf(letter.toLowerCase()) };
    if (portal.to < 0) throw new Error(`Portal ${letter} has no way out`);
    return portal;
  });
}

/**
 * The routes items fall along, past any gaps, each from the square where new items arrive to the one where they stop. Without portals
 * these are the columns. Every route has to start at the top of a column, or its squares would never fill up again: so the square
 * under a way in must be a way out, and the one above a way out must be a way in.
 */
export function routesThrough(portals: Portal[], gaps: ReadonlySet<number> = new Set()): number[][] {
  const outs = new Map(portals.map((p) => [p.from, p.to]));
  const ways = new Set(portals.map((p) => p.to));
  const below = (cell: number): number | null => {
    let under = cell + COLS;
    while (gaps.has(under)) under += COLS;
    return under < COLS * ROWS ? under : null;
  };
  const next = (cell: number) => {
    const under = below(cell);
    return outs.get(cell) ?? (under !== null && !ways.has(under) ? under : null);
  };
  const cells = Array.from({ length: COLS * ROWS }, (_, cell) => cell).filter((cell) => !gaps.has(cell));
  const fed = new Set(cells.map(next));
  const tops = new Set(Array.from({ length: COLS }, (_, col) => (gaps.has(col) ? below(col) : col)));
  const routes: number[][] = [];
  for (const start of cells) {
    if (fed.has(start)) continue;
    if (!tops.has(start)) throw new Error(`Nothing can fall into square ${start}`);
    const route = [];
    for (let cell: number | null = start; cell !== null; cell = next(cell)) route.push(cell);
    routes.push(route);
  }
  if (routes.flat().length !== cells.length) throw new Error('Portals go round in a circle');
  return routes;
}
