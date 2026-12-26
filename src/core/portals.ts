import { COLS, ROWS, rowOf } from './types';

/** Portals as a map of the board. A capital letter is the way in, at the foot of its square, and the same small letter is the way out, at the top of its square. */
export type PortalMap = string[];

export interface Portal {
  from: number;
  to: number;
}

export function readPortals(map: PortalMap = []): Portal[] {
  const marks = map.join('');
  return ['A', 'B', 'C'].filter((letter) => marks.includes(letter)).map((letter) => {
    const portal = { from: marks.indexOf(letter), to: marks.indexOf(letter.toLowerCase()) };
    if (portal.to < 0) throw new Error(`Portal ${letter} has no way out`);
    return portal;
  });
}

/**
 * The routes items fall along, each from the square where new items arrive to the one where they stop. Without portals
 * these are the columns. Every route has to start in the top row, or its squares would never fill up again: so the square
 * under a way in must be a way out, and the one above a way out must be a way in.
 */
export function routesThrough(portals: Portal[]): number[][] {
  const outs = new Map(portals.map((p) => [p.from, p.to]));
  const ways = new Set(portals.map((p) => p.to));
  const next = (cell: number) => outs.get(cell) ?? (cell + COLS < COLS * ROWS && !ways.has(cell + COLS) ? cell + COLS : null);
  const fed = new Set(Array.from({ length: COLS * ROWS }, (_, cell) => next(cell)));
  const routes: number[][] = [];
  for (let start = 0; start < COLS * ROWS; start++) {
    if (fed.has(start)) continue;
    if (rowOf(start) > 0) throw new Error(`Nothing can fall into square ${start}`);
    const route = [];
    for (let cell: number | null = start; cell !== null; cell = next(cell)) route.push(cell);
    routes.push(route);
  }
  if (routes.flat().length !== COLS * ROWS) throw new Error('Portals go round in a circle');
  return routes;
}
