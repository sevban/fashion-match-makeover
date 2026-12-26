import { colOf, rowOf } from '../core/types';

/** The board is drawn in its own units, 100 to a cell. */
export const CELL = 100;
export const centerX = (cell: number) => (colOf(cell) + 0.5) * CELL;
export const centerY = (cell: number) => (rowOf(cell) + 0.5) * CELL;
