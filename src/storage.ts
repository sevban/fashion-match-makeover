import type { SavedBoard } from './core/board';
import { COLS, KINDS, ROWS } from './core/types';

const KEY = 'fashion-match:v1';

export interface Save {
  best: number;
  board: SavedBoard | null;
}

const validBoard = (b: SavedBoard | null | undefined): b is SavedBoard =>
  !!b &&
  Number.isFinite(b.score) &&
  Array.isArray(b.cells) &&
  b.cells.length === COLS * ROWS &&
  b.cells.every(([kind, special]) =>
    special === 'ball' ? kind === -1 : ['none', 'row', 'col', 'box', 'wings'].includes(special) && Number.isInteger(kind) && kind >= 0 && kind < KINDS.length,
  );

/** Storage can be blocked or hold something old, and the game must still start. */
export function load(): Save {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return { best: Number.isFinite(raw.best) ? raw.best : 0, board: validBoard(raw.board) ? raw.board : null };
  } catch {
    return { best: 0, board: null };
  }
}

export function store(save: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Playing on without saving is fine.
  }
}
