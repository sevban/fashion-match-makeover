import type { BeltMap } from './belts';
import { Board, type Layout, type SavedBoard } from './board';
import type { IceMap } from './matches';
import type { PortalMap } from './portals';
import type { Obstacle, Rng, Turn } from './types';
import type { WheelMap } from './wheels';

export type Goal =
  | { type: 'collect'; kind: number; count: number }
  | { type: 'clear'; obstacle: Obstacle; count: number }
  /** Make items fall through portals. */
  | { type: 'send'; count: number }
  /** Bring bouquets down to the bottom. */
  | { type: 'deliver'; count: number }
  /** Fill the love meter to the top once. The count is always LOVE_FULL. */
  | { type: 'love'; count: number };

/** What the love meter holds, what is in it at the start, and what each cleared item adds. */
export const LOVE_FULL = 100;
export const LOVE_START = 50;
export const LOVE_EACH = 2;

export interface Level {
  moves: number;
  goals: Goal[];
  /** Items in play. Five kinds make an easier board than six. */
  kinds: number[];
  /** Where the obstacles are, if there are any. */
  layout?: Layout;
  portals?: PortalMap;
  /** Other places for the portals. They go from one to the next every few moves, then back to `portals`. */
  jumps?: PortalMap[];
  belts?: BeltMap;
  ice?: IceMap;
  wheels?: WheelMap;
  /** What the love meter loses with every move. The level is lost if it runs empty. Without this there is no meter. */
  drain?: number;
  /** Never won or lost. Only the level for testing is. */
  endless?: boolean;
  tip?: string;
}

export interface SavedRun {
  level: number;
  movesLeft: number;
  /** Moves bought during the level. */
  extra?: number;
  unlimited?: boolean;
  /** What is in the love meter. Missing when there is none. */
  love?: number;
  done: number[];
  board: SavedBoard;
}

export type Status = 'playing' | 'won' | 'lost';

/** How far one step gets towards a goal. Ivy that spreads is a step back, so the goal is met when none is left on the board. */
export function progress(goal: Goal, step: Turn['steps'][number]): number {
  if (goal.type === 'send') return step.sent;
  if (goal.type === 'deliver') return step.delivered.length;
  if (goal.type === 'love') return step.clears.length * LOVE_EACH;
  if (goal.type === 'clear') return step.breaks.filter((b) => b.type === goal.obstacle && !b.left).length - (goal.obstacle === 'ivy' ? step.grown.length : 0);
  return step.clears.filter((c) => c.kind === goal.kind).length;
}

/** One attempt at a level. */
export class Run {
  readonly board: Board;
  movesLeft: number;
  extra: number;
  unlimited: boolean;
  /** What is in the love meter. It only counts in a level that has one. */
  love: number;
  /** Progress on each goal, never more than its count. Below zero when ivy has spread further than it started. */
  done: number[];

  constructor(readonly number: number, readonly level: Level, rng: Rng = Math.random, saved?: SavedRun) {
    this.board = new Board(rng, saved?.board, level.kinds, level.layout, level.portals, level.belts, level.ice, level.wheels, level.jumps);
    this.movesLeft = saved?.movesLeft ?? level.moves;
    this.extra = saved?.extra ?? 0;
    this.unlimited = saved?.unlimited ?? false;
    this.love = saved?.love ?? LOVE_START;
    this.done = saved?.done.slice() ?? level.goals.map((goal) => (goal.type === 'love' ? LOVE_START : 0));
    this.aim();
  }

  /** Count a turn the board has just played. Turns made with a power-up are free. */
  take(turn: Turn, free = false) {
    if (!turn.valid) return;
    if (!free) this.board.countMove(!this.unlimited);
    if (!free && !this.unlimited) this.movesLeft--;
    const warm = Math.min(LOVE_FULL, this.love + turn.steps.reduce((sum, step) => sum + step.clears.length, 0) * LOVE_EACH);
    this.love = free || this.unlimited ? warm : Math.max(0, warm - (this.level.drain ?? 0));
    this.done = this.level.goals.map((goal, i) =>
      // Once the meter has been full, that goal is met for good. Until then it goes up and down.
      goal.type === 'love' ? (this.done[i] === LOVE_FULL || warm === LOVE_FULL ? LOVE_FULL : this.love) :
      Math.min(goal.count, this.done[i] + turn.steps.reduce((sum, step) => sum + progress(goal, step), 0)),
    );
    this.aim();
  }

  /** Also brings a lost level back, so alarm clocks get the moves too, and a low love meter is topped up. */
  addMoves(count: number) {
    this.board.delayClocks(count);
    this.love = Math.max(this.love, LOVE_START);
    this.done = this.level.goals.map((goal, i) => (goal.type === 'love' ? Math.max(this.done[i], this.love) : this.done[i]));
    this.movesLeft += count;
    this.extra += count;
  }

  /** The love meter has run empty. */
  get heartbroken(): boolean {
    return !!this.level.drain && !this.love;
  }

  get status(): Status {
    if (this.level.endless) return 'playing';
    if (this.level.goals.every((goal, i) => this.done[i] >= goal.count)) return 'won';
    return this.unlimited || (this.movesLeft > 0 && !this.board.rang && !this.heartbroken) ? 'playing' : 'lost';
  }

  /** Three stars with a quarter of the moves to spare, two with a tenth. Bought moves don't count. */
  get stars(): number {
    if (this.status !== 'won') return 0;
    if (this.unlimited) return 1;
    const spare = (this.movesLeft - this.extra) / this.level.moves;
    return spare >= 0.25 ? 3 : spare >= 0.1 ? 2 : 1;
  }

  save(): SavedRun {
    return { level: this.number, movesLeft: this.movesLeft, extra: this.extra, unlimited: this.unlimited, ...(this.level.drain ? { love: this.love } : {}), done: this.done.slice(), board: this.board.save() };
  }

  private aim() {
    this.board.wantsDelivered = this.level.goals.some((goal, i) => goal.type === 'deliver' && this.done[i] < goal.count);
    this.board.wantsSent = this.level.goals.some((goal, i) => goal.type === 'send' && this.done[i] < goal.count);
    this.board.wanted = this.level.goals.flatMap((goal, i) =>
      goal.type === 'collect' && this.done[i] < goal.count ? [goal.kind] : [],
    );
    this.board.wantedObstacles = this.level.goals.flatMap((goal, i) =>
      goal.type === 'clear' && this.done[i] < goal.count ? [goal.obstacle] : [],
    );
  }
}
