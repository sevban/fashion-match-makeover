import { BUTTONS, LOOKS, type ButtonStyle, type Look } from './city/looks';
import { LEVELS } from './core/levels';
import { MOST_LIVES, newLives, type Lives } from './core/lives';
import { LOVE_FULL, LOVE_START, type SavedRun } from './core/level';
import { ITEM_IDS, newWallet, type Wallet } from './core/shop';
import { CAKE_SLICES, gapsIn, setsOf } from './core/board';
import { GOLD_EVERY, JUMP_EVERY, goldenIn } from './core/portals';
import { WHEEL_EVERY } from './core/wheels';
import { BALLOON, BOUQUET, CAKE, DOOR, GAP, IVY, RIVAL, WALL, COLS, KINDS, ROWS, isDiary } from './core/types';

// The game's first name. Changing it would lose everyone's saved progress.
const KEY = 'match-3-dating:v1';

export interface Save {
  /** Best stars for each level beaten so far, in order. The next level is the one to play. */
  stars: number[];
  /** A level left half way. */
  run: SavedRun | null;
  wallet: Wallet;
  /** As they were when the last one was lost or won. `livesAt` adds the ones that came back since. */
  lives: Lives;
  /** The player turned the sound off. */
  muted: boolean;
  /** The combo messages are spoken as well as shown. */
  voices: boolean;
  look: Look;
  buttons: ButtonStyle;
  /** The levels whose picture can be downloaded, because the player watched the video for it. */
  downloads: number[];
  /** The chapters whose ending can be downloaded, for the same reason. */
  endings: number[];
  /** The player got gold for a video, and has to play a level before the next one. */
  paid: boolean;
  /** For testing: every photo shows in the albums, whatever has been beaten. */
  allAlbums: boolean;
  /** The levels whose lesson the player has finished or skipped. */
  taught: number[];
}

const count = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;

function validCell([kind, special, layers = 0, gift = false, key = false, clock]: SavedRun['board']['cells'][number]): boolean {
  if (kind === CAKE) return special === 'none' && count(layers) && layers > 0 && layers <= CAKE_SLICES && !gift && !key;
  if (!count(layers) || layers > 3 || typeof gift !== 'boolean' || typeof key !== 'boolean') return false;
  if (clock !== undefined && (!count(clock) || kind < 0 || special !== 'none' || layers || gift || key)) return false;
  if (key && (kind < 0 || special !== 'none' || layers || gift)) return false;
  if (gift && (layers < 1 || special !== 'none')) return false;
  if (kind === BOUQUET) return special === 'none' && !layers && !gift;
  if (kind === GAP) return special === 'none' && layers === 1 && !gift;
  if (kind === IVY || kind === DOOR || kind === BALLOON || isDiary(kind)) return special === 'none' && layers === 1 && !gift;
  if (kind === RIVAL) return special === 'none' && layers > 0 && !gift;
  if (kind === WALL) return special === 'none' && layers > 0 && layers < 3 && !gift;
  if (special === 'ball') return kind === -1;
  return ['none', 'row', 'col', 'firework', 'wings'].includes(special) && count(kind) && kind < KINDS.length;
}

function validRun(run: SavedRun | null | undefined, unlocked: number): run is SavedRun {
  const level = run && LEVELS[run.level - 1];
  if (!level || run.level > unlocked || !count(run.movesLeft) || (run.movesLeft < 1 && run.unlimited !== true)) return false;
  if (!count(run.extra ?? 0) || typeof (run.unlimited ?? false) !== 'boolean') return false;
  if (!Array.isArray(run.done) || run.done.length !== level.goals.length || !run.done.every(Number.isInteger)) return false;
  // Only ivy can leave a level further from its goal than it started.
  if (!level.goals.every((g, i) => run.done[i] >= 0 || (g.type === 'clear' && g.obstacle === 'ivy'))) return false;
  const { score, cells, puddles: bubbles = [], dark = [] } = run.board ?? {};
  if (!count(score) || !Array.isArray(cells) || cells.length !== COLS * ROWS || !cells.every(validCell)) return false;
  for (const squares of [bubbles, dark]) if (!Array.isArray(squares) || !squares.every((c) => count(c) && c < COLS * ROWS)) return false;
  // Items fall round the gaps in the level, so the saved board has to have the same ones.
  const gaps = gapsIn(level.layout);
  if (!cells.every(([kind], cell) => (kind === GAP) === gaps.has(cell))) return false;
  // A level whose love meter ran empty is over, and so is one whose alarm has rung.
  const { love = LOVE_START } = run;
  if (level.drain && (!count(love) || love > LOVE_FULL || (!love && run.unlimited !== true))) return false;
  if (run.unlimited !== true && cells.some(([, , , , , clock]) => clock === 0)) return false;
  const { golden = [] } = run.board;
  if (!Array.isArray(golden) || golden.length !== goldenIn(level.portals).length || !golden.every((n) => count(n) && n <= GOLD_EVERY)) return false;
  const { partners = [] } = run.board;
  // Partners only ever leave together, and dance on plain items.
  if (!Array.isArray(partners) || !partners.every(([cell, pair]) => count(cell) && cell < COLS * ROWS && cells[cell][0] >= 0 && cells[cell][1] === 'none' && partners.filter(([, p]) => p === pair).length === 2)) return false;
  const { potions = [] } = run.board;
  if (!Array.isArray(potions) || !potions.every(([cell, next]) => count(cell) && cell < COLS * ROWS && cells[cell][0] >= 0 && cells[cell][1] === 'none' && level.kinds.includes(next))) return false;
  const { jump = [0, JUMP_EVERY] } = run.board;
  if (!Array.isArray(jump) || !jump.every(count) || jump[0] > (level.jumps?.length ?? 0) || jump[1] < 1 || jump[1] > JUMP_EVERY) return false;
  const { wheel = WHEEL_EVERY } = run.board;
  if (!count(wheel) || wheel < 1 || wheel > WHEEL_EVERY) return false;
  const kinds = cells.map(([kind]) => kind);
  // A cake is always whole squares of four that agree on the slices left, where the level put it.
  const cakes = setsOf(CAKE, kinds);
  const laid = level.layout?.join('') ?? '';
  if (!cakes.every((cake) => cake.length === 4 && cake.every((c) => laid[c] === 'C' && cells[c][2] === cells[cake[0]][2]))) return false;
  const left = {
    cake: cakes.length,
    balloon: kinds.filter((kind) => kind === BALLOON).length,
    bubble: bubbles.length,
    dark: dark.length,
    diary: kinds.filter(isDiary).length,
    partner: partners.length,
    potion: potions.length,
    rival: kinds.filter((kind) => kind === RIVAL).length,
    lock: cells.filter(([kind, , layers, gift]) => kind >= 0 && layers && !gift).length,
    wall: cells.filter(([kind]) => kind === WALL).length,
    door: cells.filter(([kind]) => kind === DOOR).length,
    ivy: cells.filter(([kind]) => kind === IVY).length,
    gift: cells.filter(([, , , gift]) => gift).length,
    clock: cells.filter(([, , , , , clock]) => clock !== undefined).length,
  };
  // A level that has changed since it was saved could ask for obstacles its old board doesn't have.
  // Every set of doors needs a key.
  if (setsOf(DOOR, kinds).length > cells.filter(([, , , , key]) => key).length) return false;
  const bouquets = cells.filter(([kind]) => kind === BOUQUET).length;
  return level.goals.every((g, i) => run.done[i] + (g.type === 'clear' ? left[g.obstacle] : g.type === 'deliver' ? bouquets : Infinity) >= g.count);
}

function readWallet(raw: Partial<Wallet> | undefined, stars: number[]): Wallet {
  const wallet = newWallet(stars);
  if (!raw || !count(raw.gold)) return wallet;
  wallet.gold = raw.gold;
  for (const id of ITEM_IDS) wallet.items[id] = count(raw.items?.[id]) ? raw.items[id] : 0;
  // Two boosts that are gone: the pair is now sold as two pieces, and the three extra moves are paid back at their old price.
  const { party, early } = (raw.items ?? {}) as Record<string, unknown>;
  if (count(party)) {
    wallet.items.arrow += party;
    wallet.items.firework += party;
  }
  if (count(early)) wallet.gold += early * 70;
  return wallet;
}

function readLives(raw: Partial<Lives> | undefined): Lives {
  return raw && count(raw.count) && raw.count < MOST_LIVES && count(raw.since) ? { count: raw.count, since: raw.since } : newLives();
}

/** Storage can be blocked or hold something old, and the game must still start. */
export function load(): Save {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    const stars = Array.isArray(raw.stars) ? raw.stars.filter((s: unknown) => count(s) && s >= 1 && s <= 3).slice(0, LEVELS.length) : [];
    // The firework used to be a gift box.
    for (const cell of raw.run?.board?.cells ?? []) if (cell[1] === 'box') cell[1] = 'firework';
    return { stars, run: validRun(raw.run, stars.length + 1) ? raw.run : null, wallet: readWallet(raw.wallet, stars), lives: readLives(raw.lives), muted: raw.muted === true, voices: raw.voices !== false, look: Object.hasOwn(LOOKS, raw.look) ? raw.look : 'glass', buttons: Object.hasOwn(BUTTONS, raw.buttons) ? raw.buttons : 'glossy', downloads: Array.isArray(raw.downloads) ? raw.downloads.filter(count) : [], endings: Array.isArray(raw.endings) ? raw.endings.filter(count) : [], paid: raw.paid === true, allAlbums: raw.allAlbums === true, taught: Array.isArray(raw.taught) ? raw.taught.filter(count) : [] };
  } catch {
    return { stars: [], run: null, wallet: newWallet([]), lives: newLives(), muted: false, voices: true, look: 'glass', buttons: 'glossy', downloads: [], endings: [], paid: false, allAlbums: false, taught: [] };
  }
}

export function store(save: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Playing on without saving is fine.
  }
}
