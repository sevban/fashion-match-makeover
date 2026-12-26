import { COLS, ROWS, adjacent } from './types';

/** Belts as a map of the board. Each arrow (> < ^ v) carries the item on its square one square that way after every move. */
export type BeltMap = string[];

const AHEAD: Record<string, number> = { '>': 1, '<': -1, '^': -COLS, v: COLS };

/** Each belt as its squares in order. An item at the last one goes back to the first, which is one square on when the belt is a loop. */
export function readBelts(map: BeltMap = []): number[][] {
  const marks = [...map.join('')];
  const next = (cell: number): number | null => {
    const to = cell + AHEAD[marks[cell]];
    return to >= 0 && to < COLS * ROWS && adjacent(cell, to) && marks[to] in AHEAD ? to : null;
  };
  const cells = marks.flatMap((mark, cell) => (mark in AHEAD ? [cell] : []));
  const fed = cells.map(next).filter((to) => to !== null);
  if (new Set(fed).size < fed.length) throw new Error('Two belts run into the same square');
  const left = new Set(cells);
  const belts: number[][] = [];
  // Belts with two ends first. Whatever is left goes round in loops.
  for (const start of [...cells.filter((cell) => !fed.includes(cell)), ...cells]) {
    if (!left.has(start)) continue;
    const belt: number[] = [];
    for (let cell: number | null = start; cell !== null && left.delete(cell); cell = next(cell)) belt.push(cell);
    belts.push(belt);
  }
  return belts;
}

/** Quarter turns from pointing right, clockwise. */
export const beltTurns = (map: BeltMap = []) =>
  new Map([...map.join('')].flatMap((mark, cell) => (mark in AHEAD ? [[cell, '>v<^'.indexOf(mark)] as const] : [])));
