export const COLS = 8;
export const ROWS = 8;
export const KINDS = ['rose', 'coffee', 'letter', 'chocolates', 'teddy', 'ticket'] as const;
export type KindName = (typeof KINDS)[number];

/**
 * row / col: Cupid's arrow, clears its row or column. firework: explodes over the 3x3 around it, twice.
 * ball: disco ball, clears every item of one kind. wings: clears the four items beside it, then flies off
 * and clears one more elsewhere.
 */
export type Special = 'none' | 'row' | 'col' | 'firework' | 'ball' | 'wings';

export interface Piece {
  id: number;
  /** Index into KINDS, or -1 for a disco ball, which matches nothing by itself. */
  kind: number;
  special: Special;
  /** Set on a firework that has exploded once: how far its second explosion reaches. */
  primed?: number;
}

export type Grid = (Piece | null)[];
export type Rng = () => number;

/** Times are milliseconds from the start of the step. */
export interface Clear {
  id: number;
  kind: number;
  cell: number;
  delay: number;
  /** Set when the piece merges into a new special piece at this cell. */
  into?: number;
}

export interface Blast {
  type: 'row' | 'col' | 'firework' | 'ball' | 'wings' | 'all';
  cell: number;
  delay: number;
  /** Extra rows or columns either side, or the firework radius. */
  reach: number;
  targets: number[];
  /** For wings: the piece that is seen flying. */
  flyer?: Pick<Piece, 'kind' | 'special'>;
}

export interface Step {
  /** 1 for the player's own match, then 2, 3... for each cascade. */
  chain: number;
  points: number;
  transforms: { id: number; piece: Piece }[];
  clears: Clear[];
  blasts: Blast[];
  /** Fireworks that explode in this step but stay for a second explosion in the next. */
  primed: { id: number; delay: number }[];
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
