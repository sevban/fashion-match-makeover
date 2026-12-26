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
  | { type: 'deliver'; count: number };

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
  tip?: string;
}

export interface SavedRun {
  level: number;
  movesLeft: number;
  /** Moves bought during the level. */
  extra?: number;
  unlimited?: boolean;
  done: number[];
  board: SavedBoard;
}

export type Status = 'playing' | 'won' | 'lost';

/** How far one step gets towards a goal. Ivy that spreads is a step back, so the goal is met when none is left on the board. */
export function progress(goal: Goal, step: Turn['steps'][number]): number {
  if (goal.type === 'send') return step.sent;
  if (goal.type === 'deliver') return step.delivered.length;
  if (goal.type === 'clear') return step.breaks.filter((b) => b.type === goal.obstacle && !b.left).length - (goal.obstacle === 'ivy' ? step.grown.length : 0);
  return step.clears.filter((c) => c.kind === goal.kind).length;
}

/** One attempt at a level. */
export class Run {
  readonly board: Board;
  movesLeft: number;
  extra: number;
  unlimited: boolean;
  /** Progress on each goal, never more than its count. Below zero when ivy has spread further than it started. */
  done: number[];

  constructor(readonly number: number, readonly level: Level, rng: Rng = Math.random, saved?: SavedRun) {
    this.board = new Board(rng, saved?.board, level.kinds, level.layout, level.portals, level.belts, level.ice, level.wheels, level.jumps);
    this.movesLeft = saved?.movesLeft ?? level.moves;
    this.extra = saved?.extra ?? 0;
    this.unlimited = saved?.unlimited ?? false;
    this.done = saved?.done.slice() ?? level.goals.map(() => 0);
    this.aim();
  }

  /** Count a turn the board has just played. Turns made with a power-up are free. */
  take(turn: Turn, free = false) {
    if (!turn.valid) return;
    if (!free) this.board.countMove(!this.unlimited);
    if (!free && !this.unlimited) this.movesLeft--;
    this.done = this.level.goals.map((goal, i) =>
      Math.min(goal.count, this.done[i] + turn.steps.reduce((sum, step) => sum + progress(goal, step), 0)),
    );
    this.aim();
  }

  /** Also brings a lost level back, so alarm clocks get the moves too. */
  addMoves(count: number) {
    this.board.delayClocks(count);
    this.movesLeft += count;
    this.extra += count;
  }

  get status(): Status {
    if (this.level.goals.every((goal, i) => this.done[i] >= goal.count)) return 'won';
    return this.unlimited || (this.movesLeft > 0 && !this.board.rang) ? 'playing' : 'lost';
  }

  /** Three stars with a quarter of the moves to spare, two with a tenth. Bought moves don't count. */
  get stars(): number {
    if (this.status !== 'won') return 0;
    if (this.unlimited) return 1;
    const spare = (this.movesLeft - this.extra) / this.level.moves;
    return spare >= 0.25 ? 3 : spare >= 0.1 ? 2 : 1;
  }

  save(): SavedRun {
    return { level: this.number, movesLeft: this.movesLeft, extra: this.extra, unlimited: this.unlimited, done: this.done.slice(), board: this.board.save() };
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
