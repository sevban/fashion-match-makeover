import { COLS, ROWS } from '../core/types';
import { CELL } from './grid';

/** The rounding of corners that point out, as on a whole board, and of those that point in. */
const OUTER_RADIUS = 34;
const INNER_RADIUS = 24;

/** How far an outline runs outside its squares: along the edge of the board, and along a gap. */
export interface Margin {
  edge: number;
  gap: number;
}

/** Whether two squares meet only at a corner, with gaps on both sides. Panels need a smaller margin there, or they would touch. */
export function pinched(gaps: Set<number>): boolean {
  for (let row = 1; row < ROWS; row++)
    for (let col = 1; col < COLS; col++) {
      const cell = row * COLS + col;
      const [a, b, c, d] = [cell - COLS - 1, cell - COLS, cell - 1, cell].map((at) => gaps.has(at));
      if (a === d && b === c && a !== b) return true;
    }
  return false;
}

/** The outline of a section with rounded corners, as SVG paths in board units. The first goes round it, and any others go round gaps inside it. */
export function outline(section: Iterable<number>, margin: Margin): string[] {
  const cells = new Set(section);
  const has = (col: number, row: number) => col >= 0 && col < COLS && row >= 0 && row < ROWS && cells.has(row * COLS + col);
  // The sides of the squares, clockwise, by the corner that each starts from.
  const sides = new Map<string, { x: number; y: number; dx: number; dy: number }[]>();
  const add = (x: number, y: number, dx: number, dy: number) => {
    const key = `${x},${y}`;
    sides.set(key, [...(sides.get(key) ?? []), { x, y, dx, dy }]);
  };
  for (const cell of [...cells].sort((a, b) => a - b)) {
    const [x, y] = [cell % COLS, Math.floor(cell / COLS)];
    if (!has(x, y - 1)) add(x, y, 1, 0);
    if (!has(x + 1, y)) add(x + 1, y, 0, 1);
    if (!has(x, y + 1)) add(x + 1, y + 1, -1, 0);
    if (!has(x - 1, y)) add(x, y + 1, 0, -1);
  }
  const loops: string[] = [];
  for (const starts of sides.values()) while (starts.length) {
    const loop = [starts.shift()!];
    for (;;) {
      const { x, y, dx, dy } = loop.at(-1)!;
      const next = sides.get(`${x + dx},${y + dy}`)!;
      if (!next.length) break;
      // Where two squares meet only at a corner, stay with the same square.
      const turn = next.findIndex((s) => dx * s.dy - dy * s.dx > 0);
      loop.push(...next.splice(Math.max(0, turn), 1));
    }
    loops.push(rounded(loop, margin));
  }
  return loops;
}

function rounded(loop: { x: number; y: number; dx: number; dy: number }[], margin: Margin): string {
  const corners = loop.flatMap((side, i) => {
    const before = loop.at(i - 1)!;
    const turn = before.dx * side.dy - before.dy * side.dx;
    if (!turn) return [];
    // Out from a side is to the left of the way it runs.
    const out = ({ x, y, dx, dy }: typeof side) => ((dx ? y === 0 || y === ROWS : x === 0 || x === COLS) ? margin.edge : margin.gap) * (dx ? -dx : dy);
    const [level, upright] = side.dx ? [side, before] : [before, side];
    return [{ x: side.x * CELL + out(upright), y: side.y * CELL + out(level), before, side, turn }];
  });
  const path = corners.map(({ x, y, before, side, turn }) => {
    const r = turn > 0 ? OUTER_RADIUS : INNER_RADIUS;
    return `${x - before.dx * r} ${y - before.dy * r}A${r} ${r} 0 0 ${turn > 0 ? 1 : 0} ${x + side.dx * r} ${y + side.dy * r}`;
  });
  return `M${path.join('L')}Z`;
}
