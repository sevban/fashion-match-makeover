import { startLesson, type Lesson } from '../src/core/lessons';
import type { Run } from '../src/core/level';
import { findMatches } from '../src/core/matches';
import { BOUQUET, COLS, cellAt as at, type Obstacle, type Step, type Turn } from '../src/core/types';

interface Played {
  turn: Turn;
  run: Run;
}
const broke = ({ turn }: Played, type: Obstacle) => turn.steps.flatMap((s) => s.breaks).filter((b) => b.type === type).length;
const cleared = ({ turn }: Played, step = 0) => turn.steps[step].clears.length;
const makes = (special: string, cell: number) => ({ turn, run }: Played) => turn.steps.length === 1 && turn.steps[0].created[0]?.piece.special === special && run.board.grid[cell]!.special === special;
const sum = ({ turn }: Played, of: (s: Step) => number) => turn.steps.reduce((n, s) => n + of(s), 0);
const plain = (steps: number) => ({ turn }: Played) => turn.steps.length === steps && turn.steps[0].matches === 1 && turn.steps[0].clears.length === 3;

/** What each move of a lesson has to do, so that what the coach says about it is true. */
const DOES: Record<number, ((played: Played) => boolean)[]> = {
  1: [plain(1)],
  2: [makes('col', at(4, 4)), (p) => p.turn.steps.length === 1 && cleared(p) === 8],
  3: [makes('wings', at(4, 4)), (p) => p.turn.steps.length === 1 && cleared(p) === 6 && p.turn.steps[0].clears.at(-1)!.kind === 2],
  4: [(p) => plain(1)(p) && broke(p, 'bubble') === 3],
  5: [makes('firework', at(4, 4)), (p) => p.turn.steps.length === 2 && cleared(p) === 8],
  6: [(p) => p.turn.steps.length === 1 && cleared(p) === 2 && broke(p, 'lock') === 1 && !p.run.board.grid[at(3, 2)]!.layers],
  7: [(p) => p.turn.steps.length === 2 && p.turn.steps[0].blasts.length === 3 && p.turn.steps[1].blasts.length === 3],
  9: [(p) => plain(1)(p) && broke(p, 'wall') === 2],
  10: [makes('ball', at(4, 3)), (p) => p.turn.steps.length === 1 && cleared(p) >= 9 && cleared(p) <= 13],
  11: [(p) => plain(1)(p) && broke(p, 'gift') === 1],
  16: [(p) => plain(1)(p) && sum(p, (s) => s.sent) === 3],
  31: [(p) => p.turn.steps.length === 1 && cleared(p) === 7],
  46: [(p) => plain(1)(p) && p.run.board.golden[0].left === 0, (p) => plain(1)(p) && p.turn.steps[0].gifts.length === 1],
  61: [(p) => plain(1)(p) && p.run.board.grid[at(5, 2)]!.kind === BOUQUET],
  76: [(p) => plain(3)(p) && p.turn.steps[1].slides.length === COLS && p.turn.steps[2].clears.length === 3 && p.turn.steps[2].clears.every((c) => c.kind === 0)],
  91: [(p) => plain(1)(p) && broke(p, 'ivy') === 3, (p) => plain(2)(p) && p.turn.steps[1].grown.length === 1],
  106: [(p) => plain(1)(p) && broke(p, 'dark') === 3],
  121: [(p) => plain(1)(p) && broke(p, 'door') === 6],
  136: [(p) => plain(1)(p) && broke(p, 'cake') === 2],
  151: [(p) => plain(2)(p) && broke(p, 'balloon') === 2 && p.turn.steps[1].slides.length === 4],
  166: [(p) => plain(1)(p) && broke(p, 'clock') === 1 && p.run.board.grid.filter((q) => q!.clock === 13).length === 2],
  181: [plain(1)],
  196: [(p) => plain(1)(p) && broke(p, 'diary') === 1],
  211: [(p) => plain(3)(p) && !!p.turn.steps[1].turned && p.turn.steps[2].clears.length === 3 && p.turn.steps[2].clears.every((c) => c.kind === 0)],
  226: [(p) => p.turn.steps.length === 1 && cleared(p) === 4 && broke(p, 'partner') === 2],
  241: [(p) => plain(3)(p) && !!p.turn.steps[1].brewed && p.turn.steps[2].clears.length === 3 && broke(p, 'potion') === 1],
  256: [(p) => plain(1)(p) && broke(p, 'rival') === 1, (p) => plain(2)(p) && p.turn.steps[1].walks.length === 1],
  271: [(p) => plain(2)(p) && sum(p, (s) => s.sent) === 3 && !!p.turn.steps[1].jumped],
  286: [(p) => p.turn.steps.length === 2 && p.run.love >= 65 && p.run.love < 100],
};

/** What is wrong with a lesson's board, or null if every move does its job and nothing else. */
export function problem(lesson: Lesson, seed = lesson.seed): string | null {
  const { run } = startLesson(lesson, seed);
  const { board } = run;
  if (findMatches(board.grid).length) return 'starts with a match';
  let move = 0;
  for (const { swap, tap } of lesson.steps) {
    if (!swap && tap === undefined) continue;
    const far = swap && board.slide(...swap).path.length;
    if (swap && far !== (lesson.level === 181 ? 5 : 2)) return 'slides too far or not far enough';
    const turn = swap ? board.swap(...swap) : board.activate(tap!);
    if (!turn.valid || turn.shuffle) return `move ${move + 1} is not valid, or shuffles`;
    run.take(turn);
    if (!DOES[lesson.level][move++]?.({ turn, run })) return `move ${move} does something else`;
  }
  if (run.status !== 'playing') return 'ends the level';
  return move === DOES[lesson.level].length ? null : 'has too few moves';
}

/** The first seed that makes a lesson work. */
export function findSeed(lesson: Lesson, tries = 20000): number | null {
  for (let seed = 1; seed <= tries; seed++) if (!problem(lesson, seed)) return seed;
  return null;
}
