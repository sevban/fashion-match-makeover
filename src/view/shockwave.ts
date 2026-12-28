import { FLY_MS, LASER_CHARGE_MS, LASER_ROW_MS } from '../core/board';
import { COLS, ROWS, type Blast } from '../core/types';
import { CELL, centerX, centerY } from './grid';

/** How long a piece takes to be pushed out and spring back. */
const PULSE_MS = 420;
/** How long the wave takes to cross one cell. */
const CROSS_MS = 34;
/** Several waves can meet on one piece. Together they never push it further than this. */
const MAX_PUSH = 46;
/** The furthest a piece may lean over the edge of the board. */
const EDGE = 8;
const SWELL = 0.32;
const MIDDLE_X = (COLS * CELL) / 2;

/** A push that spreads out from a point, or sideways from the line of an arrow. */
export interface Wave {
  x: number;
  y: number;
  /** Arrows push only away from their line. */
  along?: 'row' | 'col';
  start: number;
  push: number;
  /** Everything this close gets the full push. */
  core: number;
  /** How far past the core the push fades to nothing. */
  fade: number;
}

export interface Shove {
  dx: number;
  dy: number;
  /** Multiplies the size. */
  swell: number;
}

/** The waves a blast sends through the pieces around it. `now` is when its step starts. */
export function wavesOf({ type, cell, delay, reach, targets, heavy }: Blast, now: number): Wave[] {
  const from = { x: centerX(cell), y: centerY(cell), start: now + delay };
  const core = (reach + 0.5) * CELL;
  if (type === 'row' || type === 'col') return [{ ...from, along: type, push: 24 + (heavy ? 8 : reach * 8), core, fade: 170 }];
  if (type === 'firework') return [{ ...from, push: 28 + reach * 10, core, fade: 340 }];
  if (type === 'all') return [{ ...from, push: 40, core: COLS * CELL, fade: CELL }];
  // Each row jumps as the laser burns through the one above.
  if (type === 'laser') {
    return Array.from({ length: ROWS }, (_, row) => ({ x: MIDDLE_X, y: (row + 0.5) * CELL, along: 'row', start: from.start + LASER_CHARGE_MS + row * LASER_ROW_MS, push: 15, core, fade: 120 }));
  }
  const small = { push: 16, core: CELL / 2, fade: 170 };
  if (type === 'wings') {
    const landings = targets.map((t) => ({ ...small, x: centerX(t), y: centerY(t), start: from.start + FLY_MS }));
    return [{ ...from, ...small }, ...landings];
  }
  // A disco ball's own pulse. Its targets pop one by one, each too small to push anything.
  return [{ ...from, ...small, push: 26, fade: 260 }];
}

export const isOver = (wave: Wave, now: number) => now > wave.start + PULSE_MS + CROSS_MS * (COLS + ROWS);

/** Out fast, back slower, with a slight dip past the start. 0 at both ends and about 1 at its highest. */
function pulse(t: number) {
  return t <= 0 || t >= 1 ? 0 : 1.9 * Math.sin(t * Math.PI * 1.6) * (1 - t) ** 2;
}

/** Where the waves have moved whatever rests at x, y, and how much they swell it. */
export function shove(waves: Iterable<Wave>, x: number, y: number, now: number): Shove {
  let [dx, dy, swell] = [0, 0, 0];
  for (const w of waves) {
    const [ox, oy] = [x - w.x, y - w.y];
    const away = w.along === 'row' ? Math.abs(oy) : w.along === 'col' ? Math.abs(ox) : Math.hypot(ox, oy);
    const near = Math.min(1, 1 - (away - w.core) / w.fade);
    if (near <= 0) continue;
    const far = Math.hypot(ox, oy);
    const p = pulse((now - w.start - (far / CELL) * CROSS_MS) / PULSE_MS) * near;
    swell += p;
    if (!away) continue;
    if (w.along !== 'row') dx += (ox / away) * w.push * p;
    if (w.along !== 'col') dy += (oy / away) * w.push * p;
  }
  const size = Math.hypot(dx, dy);
  const limit = size > MAX_PUSH ? MAX_PUSH / size : 1;
  return {
    dx: keepIn(dx * limit, x, COLS * CELL),
    dy: keepIn(dy * limit, y, ROWS * CELL),
    swell: 1 + SWELL * Math.max(-0.3, Math.min(1, swell)),
  };
}

/** Pieces beside the wall squash up against it rather than leaving the board. */
function keepIn(d: number, at: number, size: number) {
  const least = Math.min(0, CELL / 2 - at - EDGE);
  const most = Math.max(0, size - CELL / 2 - at + EDGE);
  return Math.max(least, Math.min(most, d));
}
