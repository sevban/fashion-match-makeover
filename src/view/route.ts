import { COLS } from '../core/types';
import { CELL, centerX, centerY } from './grid';

/** How small an item gets half way through a portal. */
const SQUEEZE = 0.3;

/**
 * Where an item is when it has fallen `at` squares along a route, as in `Board.routes`. Below 0 it is still above the
 * board. Between the two ends of a portal it sinks out of one square and drops into the other.
 */
export function along(route: number[], at: number): { x: number; y: number; scale: number } {
  if (at < 0) return { x: centerX(route[0]), y: centerY(route[0]) + at * CELL, scale: 1 };
  const [i, part] = [Math.floor(at), at % 1];
  const [here, next] = [route[i], route[i + 1]];
  if (!part) return { x: centerX(here), y: centerY(here), scale: 1 };
  // Straight down, past a gap if there is one.
  if (next > here && (next - here) % COLS === 0) return { x: centerX(here), y: centerY(here) + part * (centerY(next) - centerY(here)), scale: 1 };
  const scale = SQUEEZE + (1 - SQUEEZE) * Math.abs(1 - 2 * part);
  return part < 0.5 ? { x: centerX(here), y: centerY(here) + part * CELL, scale } : { x: centerX(next), y: centerY(next) - (1 - part) * CELL, scale };
}
