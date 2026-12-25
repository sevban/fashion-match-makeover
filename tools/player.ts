import { Run, type Level } from '../src/core/level';
import { findMoves } from '../src/core/matches';
import { seeded } from '../src/core/rng';

/** A casual player: sees about half the swaps, usually helps the goal, and likes tapping special pieces. */
export function movesNeeded(level: Level, seed: number, cap = 120): number {
  const rng = seeded(seed);
  const run = new Run(0, { ...level, moves: cap }, rng);
  const { board } = run;
  while (run.status === 'playing') {
    const special = board.grid.findIndex((p) => p!.special !== 'none');
    const seen = findMoves(board.grid).filter(() => rng() < 0.5);
    if (special >= 0 && (rng() < 0.3 || !seen.length)) {
      run.take(board.activate(special));
      continue;
    }
    const moves = seen.length ? seen : [board.hint()!];
    const helps = (m: { a: number; b: number; value: number }) =>
      m.value + [m.a, m.b].filter((c) => board.wanted.includes(board.grid[c]!.kind)).length * 4;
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
