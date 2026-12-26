import { Run, type Level } from '../src/core/level';
import { findMatches, findMoves } from '../src/core/matches';
import { seeded } from '../src/core/rng';
import { adjacent, isFixed, type Grid } from '../src/core/types';

/** A casual player: sees about half the swaps, usually helps the goal, and likes tapping special pieces. Seldom guesses at what is in the dark. */
export function movesNeeded(level: Level, seed: number, cap = 120): number {
  const rng = seeded(seed);
  const run = new Run(0, { ...level, moves: cap }, rng);
  const { board } = run;
  while (run.status === 'playing') {
    const special = board.grid.findIndex((p, c) => p!.special !== 'none' && !board.dark.has(c));
    const seen = findMoves(board.grid).filter((m) => rng() < 0.5 && (!board.hidden(m) || rng() < 0.1));
    if (special >= 0 && (rng() < 0.3 || !seen.length)) {
      run.take(board.activate(special));
      continue;
    }
    const moves = seen.length ? seen : [board.hint()!];
    // Obstacles that a swap would hit: locks and puddles inside the match, and walls and gift boxes beside it. Dark squares count either way, and keys and alarm clocks count too. Also items that would pull others through a portal or lower a bouquet.
    const hits = ({ a, b }: { a: number; b: number }) => {
      if (!board.wantedObstacles.length && !board.wantsSent && !board.wantsDelivered) return 0;
      const next: Grid = board.grid.slice();
      [next[a], next[b]] = [next[b], next[a]];
      const cells = findMatches(next).flatMap((m) => m.cells);
      return next.filter((p, c) =>
        board.dark.has(c) && board.wantedObstacles.includes('dark') && cells.some((o) => o === c || adjacent(o, c)) ? true
        : cells.includes(c) && (board.sends(c) || board.lowers(c)) ? true
        : cells.includes(c) && p!.key && board.wantedObstacles.includes('door') ? true
        : cells.includes(c) && p!.clock !== undefined && board.wantedObstacles.includes('clock') ? true
        : isFixed(p!) ? board.useful(c) && cells.some((o) => adjacent(o, c))
        : cells.includes(c) && (p!.layers ? board.useful(c) : board.puddles.has(c) && board.wantedObstacles.includes('puddle')),
      ).length;
    };
    const helps = (m: { a: number; b: number; value: number }) =>
      m.value + [m.a, m.b].filter((c) => board.wanted.includes(board.grid[c]!.kind)).length * 4 + hits(m) * 4;
    const pick = rng() < 0.7 ? moves.reduce((best, m) => (helps(m) > helps(best) ? m : best)) : moves[Math.floor(rng() * moves.length)];
    run.take(pick.a === pick.b ? board.activate(pick.a) : board.swap(pick.a, pick.b));
  }
  return run.status === 'won' ? cap - run.movesLeft : Infinity;
}

export function winRate(level: Level, games: number): number {
  let wins = 0;
  for (let seed = 1; seed <= games; seed++) if (movesNeeded(level, seed) <= level.moves) wins++;
  return wins / games;
}
