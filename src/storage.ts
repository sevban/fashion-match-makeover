import { LEVELS } from './core/levels';
import type { SavedRun } from './core/level';
import { ITEM_IDS, newWallet, type Wallet } from './core/shop';
import { COLS, KINDS, ROWS } from './core/types';

const KEY = 'match-3-dating:v1';

export interface Save {
  /** Best stars for each level beaten so far, in order. The next level is the one to play. */
  stars: number[];
  /** A level left half way. */
  run: SavedRun | null;
  wallet: Wallet;
}

const count = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;

function validRun(run: SavedRun | null | undefined, unlocked: number): run is SavedRun {
  const level = run && LEVELS[run.level - 1];
  if (!level || run.level > unlocked || !count(run.movesLeft) || (run.movesLeft < 1 && run.unlimited !== true)) return false;
  if (!count(run.extra ?? 0) || typeof (run.unlimited ?? false) !== 'boolean') return false;
  if (!Array.isArray(run.done) || run.done.length !== level.goals.length || !run.done.every(count)) return false;
  const cells = run.board?.cells;
  return (
    count(run.board?.score) &&
    Array.isArray(cells) &&
    cells.length === COLS * ROWS &&
    cells.every(([kind, special]) =>
      special === 'ball' ? kind === -1 : ['none', 'row', 'col', 'firework', 'wings'].includes(special) && count(kind) && kind < KINDS.length,
    )
  );
}

function readWallet(raw: Partial<Wallet> | undefined, stars: number[]): Wallet {
  const wallet = newWallet(stars);
  if (!raw || !count(raw.gold)) return wallet;
  wallet.gold = raw.gold;
  for (const id of ITEM_IDS) wallet.items[id] = count(raw.items?.[id]) ? raw.items[id] : 0;
  return wallet;
}

/** Storage can be blocked or hold something old, and the game must still start. */
export function load(): Save {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    const stars = Array.isArray(raw.stars) ? raw.stars.filter((s: unknown) => count(s) && s >= 1 && s <= 3).slice(0, LEVELS.length) : [];
    // The firework used to be a gift box.
    for (const cell of raw.run?.board?.cells ?? []) if (cell[1] === 'box') cell[1] = 'firework';
    return { stars, run: validRun(raw.run, stars.length + 1) ? raw.run : null, wallet: readWallet(raw.wallet, stars) };
  } catch {
    return { stars: [], run: null, wallet: newWallet([]) };
  }
}

export function store(save: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Playing on without saving is fine.
  }
}
