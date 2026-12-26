import { LEVELS } from '../src/core/levels';
import { movesNeeded } from './player';

/** The share of attempts a casual player should win, a row for each chapter. The last level of a chapter is its hardest. */
const TARGET = [
  [0.99, 0.98, 0.96, 0.94, 0.9, 0.9, 0.85, 0.8, 0.78, 0.7, 0.72, 0.65, 0.6, 0.55, 0.35],
  [0.96, 0.94, 0.92, 0.88, 0.85, 0.82, 0.8, 0.76, 0.74, 0.7, 0.66, 0.62, 0.58, 0.52, 0.3],
  [0.95, 0.93, 0.9, 0.87, 0.84, 0.81, 0.78, 0.75, 0.72, 0.69, 0.65, 0.61, 0.56, 0.51, 0.28],
  [0.95, 0.92, 0.9, 0.86, 0.83, 0.8, 0.77, 0.74, 0.71, 0.68, 0.64, 0.6, 0.55, 0.5, 0.26],
  [0.95, 0.92, 0.9, 0.86, 0.83, 0.8, 0.77, 0.74, 0.71, 0.67, 0.63, 0.59, 0.54, 0.49, 0.25],
  [0.95, 0.92, 0.9, 0.86, 0.83, 0.79, 0.76, 0.73, 0.7, 0.66, 0.62, 0.58, 0.53, 0.48, 0.25],
  [0.95, 0.92, 0.9, 0.86, 0.83, 0.79, 0.76, 0.73, 0.7, 0.66, 0.62, 0.58, 0.53, 0.48, 0.25],
  [0.95, 0.92, 0.9, 0.86, 0.83, 0.79, 0.76, 0.73, 0.7, 0.66, 0.62, 0.58, 0.53, 0.48, 0.25],
  [0.95, 0.92, 0.9, 0.86, 0.83, 0.79, 0.76, 0.73, 0.7, 0.66, 0.62, 0.58, 0.53, 0.48, 0.25],
  [0.95, 0.92, 0.9, 0.86, 0.83, 0.79, 0.76, 0.73, 0.7, 0.66, 0.62, 0.58, 0.53, 0.48, 0.25],
  [0.95, 0.92, 0.9, 0.86, 0.83, 0.79, 0.76, 0.73, 0.7, 0.66, 0.62, 0.58, 0.53, 0.48, 0.25],
  [0.95, 0.92, 0.9, 0.86, 0.83, 0.79, 0.76, 0.73, 0.7, 0.66, 0.62, 0.58, 0.53, 0.48, 0.25],
  [0.95, 0.92, 0.9, 0.86, 0.83, 0.79, 0.76, 0.73, 0.7, 0.66, 0.62, 0.58, 0.53, 0.48, 0.25],
  [0.95, 0.92, 0.9, 0.86, 0.83, 0.79, 0.76, 0.73, 0.7, 0.66, 0.62, 0.58, 0.53, 0.48, 0.25],
  [0.95, 0.92, 0.9, 0.86, 0.83, 0.79, 0.76, 0.73, 0.7, 0.66, 0.62, 0.58, 0.53, 0.48, 0.25],
  [0.95, 0.92, 0.9, 0.86, 0.83, 0.79, 0.76, 0.73, 0.7, 0.66, 0.62, 0.58, 0.53, 0.48, 0.25],
].flat();
const GAMES = 400;

declare const process: { argv: string[] };
/** `npm run difficulty -- 4 15` checks only those levels. */
const only = process.argv.slice(2).map(Number);

console.log('level  moves  wins   target  suggested moves');
LEVELS.forEach((level, i) => {
  if (only.length && !only.includes(i + 1)) return;
  const needed = Array.from({ length: GAMES }, (_, seed) => movesNeeded(level, seed + 1)).sort((a, b) => a - b);
  const wins = needed.filter((n) => n <= level.moves).length / GAMES;
  const suggested = needed[Math.ceil(TARGET[i] * GAMES) - 1];
  console.log(`${String(i + 1).padStart(5)}  ${String(level.moves).padStart(5)}  ${(wins * 100).toFixed(0).padStart(3)}%  ${(TARGET[i] * 100).toFixed(0).padStart(5)}%  ${suggested}`);
});
