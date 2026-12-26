import { Board, type Layout, type SavedBoard } from './board';
import type { Obstacle, Rng, Special, Turn } from './types';

/** What special pieces are called in goals. An arrow counts whichever way it points. */
export type Maker = 'wings' | 'arrow' | 'firework' | 'ball';

export type Goal =
  | { type: 'collect'; kind: number; count: number }
  | { type: 'make'; piece: Maker; count: number }
  | { type: 'clear'; obstacle: Obstacle; count: number };

export interface Level {
  moves: number;
  goals: Goal[];
  /** Items in play. Five kinds make an easier board than six. */
  kinds: number[];
  /** Where the obstacles are, if there are any. */
  layout?: Layout;
  tip?: string;
}

export interface SavedRun {
  level: number;
  movesLeft: number;
  done: number[];
  board: SavedBoard;
}

export type Status = 'playing' | 'won' | 'lost';

const makerOf = (special: Special): Maker | null =>
  special === 'none' ? null : special === 'row' || special === 'col' ? 'arrow' : special;

/** How far one step gets towards a goal. */
export function progress(goal: Goal, step: Turn['steps'][number]): number {
  if (goal.type === 'clear') return step.breaks.filter((b) => b.type === goal.obstacle && !b.left).length;
  return goal.type === 'collect'
    ? step.clears.filter((c) => c.kind === goal.kind).length
    : // A firework delivered by wings was made earlier, so it doesn't count again.
      step.created.filter((c) => !c.piece.primed && makerOf(c.piece.special) === goal.piece).length;
}

/** One attempt at a level. */
export class Run {
  readonly board: Board;
  movesLeft: number;
  /** Progress on each goal, never more than its count. */
  done: number[];

  constructor(readonly number: number, readonly level: Level, rng: Rng = Math.random, saved?: SavedRun) {
    this.board = new Board(rng, saved?.board, level.kinds, level.layout);
    this.movesLeft = saved?.movesLeft ?? level.moves;
    this.done = saved?.done.slice() ?? level.goals.map(() => 0);
    this.aim();
  }

  /** Count a turn the board has just played. */
  take(turn: Turn) {
    if (!turn.valid) return;
    this.movesLeft--;
    this.done = this.level.goals.map((goal, i) =>
      Math.min(goal.count, this.done[i] + turn.steps.reduce((sum, step) => sum + progress(goal, step), 0)),
    );
    this.aim();
  }

  get status(): Status {
    if (this.level.goals.every((goal, i) => this.done[i] >= goal.count)) return 'won';
    return this.movesLeft > 0 ? 'playing' : 'lost';
  }

  /** Three stars with a quarter of the moves to spare, two with a tenth. */
  get stars(): number {
    if (this.status !== 'won') return 0;
    const spare = this.movesLeft / this.level.moves;
    return spare >= 0.25 ? 3 : spare >= 0.1 ? 2 : 1;
  }

  save(): SavedRun {
    return { level: this.number, movesLeft: this.movesLeft, done: this.done.slice(), board: this.board.save() };
  }

  private aim() {
    this.board.wanted = this.level.goals.flatMap((goal, i) =>
      goal.type === 'collect' && this.done[i] < goal.count ? [goal.kind] : [],
    );
    this.board.wantedObstacles = this.level.goals.flatMap((goal, i) =>
      goal.type === 'clear' && this.done[i] < goal.count ? [goal.obstacle] : [],
    );
  }
}
