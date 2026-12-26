import type { Goal, Level, Maker } from './level';
import { KINDS, type KindName } from './types';

const collect = (name: KindName, count: number): Goal => ({ type: 'collect', kind: KINDS.indexOf(name), count });
const make = (piece: Maker, count: number): Goal => ({ type: 'make', piece, count });
const without = (name: KindName) => KINDS.map((_, k) => k).filter((k) => KINDS[k] !== name);
const ALL = KINDS.map((_, k) => k);

/**
 * Move limits come from `npm run difficulty`, which plays each level many times with a casual
 * simulated player. Run it again after changing a goal or the rules.
 */
export const LEVELS: Level[] = [
  { moves: 20, kinds: without('ticket'), goals: [collect('rose', 10)], tip: 'Swap two neighbours to line up three roses.' },
  { moves: 20, kinds: without('ticket'), goals: [collect('coffee', 15)], tip: 'Match four in a line to make an arrow, then tap it.' },
  { moves: 20, kinds: without('rose'), goals: [collect('letter', 12), collect('teddy', 12)], tip: 'Match a 2x2 square to make wings. They fly to something you need.' },
  { moves: 20, kinds: without('coffee'), goals: [make('arrow', 2), collect('chocolates', 15)] },
  { moves: 18, kinds: without('letter'), goals: [collect('ticket', 20), collect('rose', 20)], tip: 'Match an L or T shape to make a firework. It explodes twice.' },
  { moves: 27, kinds: ALL, goals: [collect('teddy', 20), make('wings', 1)] },
  { moves: 23, kinds: ALL, goals: [collect('coffee', 18), collect('letter', 18)], tip: 'Swap two special pieces together for a bigger blast.' },
  { moves: 30, kinds: ALL, goals: [make('wings', 2), collect('rose', 24)] },
  { moves: 20, kinds: ALL, goals: [collect('chocolates', 16), collect('ticket', 16), collect('teddy', 16)] },
  { moves: 32, kinds: ALL, goals: [make('arrow', 4), collect('coffee', 24)] },
  { moves: 33, kinds: ALL, goals: [collect('rose', 35), collect('letter', 25)], tip: 'Match five in a line to make a disco ball.' },
  { moves: 32, kinds: ALL, goals: [make('wings', 2), make('arrow', 4)] },
  { moves: 29, kinds: ALL, goals: [collect('teddy', 28), collect('chocolates', 28), collect('coffee', 28)] },
  { moves: 33, kinds: ALL, goals: [make('arrow', 3), collect('ticket', 32), collect('rose', 32)] },
  { moves: 36, kinds: ALL, goals: [collect('rose', 40), collect('chocolates', 40), collect('letter', 40), make('arrow', 3)] },
];
