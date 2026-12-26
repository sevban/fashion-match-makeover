import { cellAt, colOf, rowOf } from './types';

/** Wheels as a map of the board. Each letter fills a square with an even number of cells a side, which turns as one. */
export type WheelMap = string[];

/** A wheel makes a quarter turn after this many moves. */
export const WHEEL_EVERY = 3;

export interface Wheel {
  /** The first cell of its top row. */
  corner: number;
  /** Cells a side. Always even, so its hub sits between items. */
  size: number;
  /** Where the item on each of its cells goes in a turn, clockwise. */
  turn: [from: number, to: number][];
}

export function readWheels(map: WheelMap = []): Wheel[] {
  const marks = [...map.join('')];
  return [...new Set(marks)].filter((mark) => mark !== '.').sort().map((mark) => {
    const cells = marks.flatMap((m, cell) => (m === mark ? [cell] : []));
    const corner = cells[0];
    const size = Math.sqrt(cells.length);
    const [top, left] = [rowOf(corner), colOf(corner)];
    const inside = (cell: number) => rowOf(cell) < top + size && colOf(cell) >= left && colOf(cell) < left + size;
    if (size % 2 || !cells.every(inside)) throw new Error(`Wheel ${mark} is not an even square`);
    return { corner, size, turn: cells.map((from) => [from, cellAt(top + colOf(from) - left, left + size - 1 - (rowOf(from) - top))]) };
  });
}
