export const COLS = 8;
export const ROWS = 8;
export const KINDS = ['hat', 'skirt', 'shoe', 'bag', 'glasses', 'dress'] as const;
export type KindName = (typeof KINDS)[number];

/**
 * row / col: zipper, clears its row or column. box: gift box, clears the 3x3 around it.
 * ball: disco ball, clears every item of one kind.
 */
export type Special = 'none' | 'row' | 'col' | 'box' | 'ball';

export interface Piece {
  id: number;
  /** Index into KINDS, or -1 for a disco ball, which matches nothing by itself. */
  kind: number;
  special: Special;
}

export type Grid = (Piece | null)[];
export type Rng = () => number;

/** Times are milliseconds from the start of the step. */
export interface Clear {
  id: number;
  cell: number;
  delay: number;
  /** Set when the piece merges into a new special piece at this cell. */
  into?: number;
}

export interface Blast {
  type: 'row' | 'col' | 'box' | 'ball' | 'all';
  cell: number;
  delay: number;
  /** Extra rows or columns either side, or the box radius. */
  reach: number;
  targets: number[];
}

export interface Step {
  /** 1 for the player's own match, then 2, 3... for each cascade. */
  chain: number;
  points: number;
  transforms: { id: number; piece: Piece }[];
  clears: Clear[];
  blasts: Blast[];
  created: { piece: Piece; cell: number }[];
  falls: { id: number; from: number; to: number }[];
  spawns: { piece: Piece; to: number; drop: number }[];
}

export interface Turn {
  valid: boolean;
  steps: Step[];
  /** Present when the board ran out of moves and was rearranged. */
  shuffle: { id: number; to: number }[] | null;
}

export const cellAt = (row: number, col: number) => row * COLS + col;
export const rowOf = (cell: number) => Math.floor(cell / COLS);
export const colOf = (cell: number) => cell % COLS;
export const adjacent = (a: number, b: number) =>
  Math.abs(rowOf(a) - rowOf(b)) + Math.abs(colOf(a) - colOf(b)) === 1;
