import type { Run } from './level';
import type { Special } from './types';

/** Power-ups are used during a level, and none of them costs a move. */
export const POWERUPS = ['kiss', 'switch', 'mixtape', 'moves', 'unlimited'] as const;
/** Boosts are picked before a level, and work from its start. */
export const BOOSTS = ['wings', 'arrow', 'firework', 'ball'] as const;
export type PowerUp = (typeof POWERUPS)[number];
export type Boost = (typeof BOOSTS)[number];
export type ItemId = PowerUp | Boost;
export const ITEM_IDS: ItemId[] = [...POWERUPS, ...BOOSTS];

interface ShopItem {
  name: string;
  about: string;
  price: number;
}

export const SHOP: Record<ItemId, ShopItem> = {
  // Saved games know the hammer by its first name, kiss.
  kiss: { name: 'Hammer', about: 'Clears one item or obstacle you tap.', price: 60 },
  switch: { name: 'Switch', about: 'Swaps any two neighbours, even without a match.', price: 80 },
  mixtape: { name: 'Mixtape', about: 'Shuffles the whole board.', price: 50 },
  moves: { name: 'Five moves', about: 'Adds 5 moves to this level.', price: 120 },
  // Only ever sold for gold: never give it away as a gift, a reward or for money.
  unlimited: { name: 'Unlimited moves', about: 'No move limit until the level ends. It then earns one star.', price: 500 },
  wings: { name: 'Wings', about: 'Start with a pair of wings.', price: 40 },
  arrow: { name: 'Arrow', about: 'Start with an arrow.', price: 50 },
  firework: { name: 'Firework', about: 'Start with a firework.', price: 70 },
  ball: { name: 'Disco ball', about: 'Start with a disco ball.', price: 150 },
};

export const EXTRA_MOVES = 5;

const PIECES: Record<Boost, Special> = { wings: 'wings', arrow: 'row', firework: 'firework', ball: 'ball' };

export interface Wallet {
  gold: number;
  items: Record<ItemId, number>;
}

/** Gold for watching a video, when there isn't enough for a boost. */
export const VIDEO_GOLD = 100;
const FIRST_WIN = 50;
const PER_STAR = 10;
const REPLAY = 15;
const CHAPTER_BONUS = 150;
export const CHAPTER = 15;

/** Gold for beating a level. `before` is the best stars so far, or 0 the first time. */
export function reward(level: number, stars: number, before: number): number {
  const better = Math.max(0, stars - before) * PER_STAR;
  if (before > 0) return REPLAY + better;
  return FIRST_WIN + better + (level % CHAPTER === 0 ? CHAPTER_BONUS : 0);
}

/** What a player starts with. Levels beaten before gold existed are paid for here. */
export function newWallet(stars: number[]): Wallet {
  return {
    gold: stars.reduce((sum, s, i) => sum + reward(i + 1, s, 0), 100),
    items: { kiss: 1, switch: 1, mixtape: 1, moves: 1, unlimited: 0, wings: 0, arrow: 0, firework: 0, ball: 0 },
  };
}

export function buy(wallet: Wallet, id: ItemId): boolean {
  if (wallet.gold < SHOP[id].price) return false;
  wallet.gold -= SHOP[id].price;
  wallet.items[id]++;
  return true;
}

export function spend(wallet: Wallet, id: ItemId): boolean {
  if (wallet.items[id] < 1) return false;
  wallet.items[id]--;
  return true;
}

/** Gold needed to use these boosts, on top of the ones already owned. */
export const boostCost = (wallet: Wallet, boosts: Boost[]) =>
  boosts.reduce((sum, id) => sum + (wallet.items[id] ? 0 : SHOP[id].price), 0);

/** Pay for the boosts and apply them. All or nothing. */
export function startWith(run: Run, wallet: Wallet, boosts: Boost[]): boolean {
  if (boostCost(wallet, boosts) > wallet.gold) return false;
  for (const id of boosts) {
    if (!wallet.items[id]) buy(wallet, id);
    spend(wallet, id);
    run.board.plant([PIECES[id]]);
  }
  return true;
}
