import type { Goal, Level, Maker } from './level';
import { KINDS, type KindName, type Obstacle } from './types';

const collect = (name: KindName, count: number): Goal => ({ type: 'collect', kind: KINDS.indexOf(name), count });
const make = (piece: Maker, count: number): Goal => ({ type: 'make', piece, count });
const clear = (obstacle: Obstacle, count: number): Goal => ({ type: 'clear', obstacle, count });
const without = (name: KindName) => KINDS.map((_, k) => k).filter((k) => KINDS[k] !== name);
const ALL = KINDS.map((_, k) => k);

/**
 * Move limits come from `npm run difficulty`, which plays each level many times with a casual
 * simulated player. Run it again after changing a goal or the rules.
 * Puddles arrive at level 4, love locks at 6 and rain clouds at 9. `Layout` in board.ts explains the maps.
 */
export const LEVELS: Level[] = [
  { moves: 20, kinds: without('ticket'), goals: [collect('rose', 10)], tip: 'Swap two neighbours to line up three roses.' },
  { moves: 20, kinds: without('ticket'), goals: [collect('coffee', 15)], tip: 'Match four in a line to make an arrow, then tap it.' },
  { moves: 20, kinds: without('rose'), goals: [collect('letter', 12), collect('teddy', 12)], tip: 'Match a 2x2 square to make wings. They fly to something you need.' },
  {
    moves: 20, kinds: without('coffee'), goals: [clear('puddle', 8), collect('chocolates', 15)],
    tip: 'Clear the item on top of a puddle to dry it up.',
    layout: [
      '........',
      '........',
      '........',
      '..~..~..',
      '..~..~..',
      '..~..~..',
      '..~..~..',
      '........',
    ],
  },
  { moves: 18, kinds: without('letter'), goals: [collect('ticket', 20), collect('rose', 20)], tip: 'Match an L or T shape to make a firework. It explodes twice.' },
  {
    moves: 28, kinds: ALL, goals: [clear('lock', 4), collect('teddy', 16)],
    tip: 'Match a locked item to open its lock. It can’t be swapped until then.',
    layout: [
      '........',
      '........',
      '........',
      '..x..x..',
      '........',
      '..x..x..',
      '........',
      '........',
    ],
  },
  { moves: 23, kinds: ALL, goals: [collect('coffee', 18), collect('letter', 18)], tip: 'Swap two special pieces together for a bigger blast.' },
  {
    moves: 27, kinds: ALL, goals: [make('wings', 2), clear('puddle', 16)],
    tip: 'Wings fly to puddles too.',
    layout: [
      '........',
      '........',
      '.~~~~~~.',
      '.~....~.',
      '.~....~.',
      '.~~~~~~.',
      '........',
      '........',
    ],
  },
  {
    moves: 18, kinds: ALL, goals: [clear('cloud', 6), collect('ticket', 16)],
    tip: 'Match right beside a rain cloud to clear it. Blasts work too.',
    layout: [
      '........',
      '........',
      '........',
      '.oo..oo.',
      '...oo...',
      '........',
      '........',
      '........',
    ],
  },
  {
    moves: 29, kinds: ALL, goals: [make('arrow', 3), clear('lock', 6)],
    layout: [
      '........',
      '........',
      '.x....x.',
      '..x..x..',
      '...xx...',
      '........',
      '........',
      '........',
    ],
  },
  { moves: 33, kinds: ALL, goals: [collect('rose', 35), collect('letter', 25)], tip: 'Match five in a line to make a disco ball.' },
  {
    moves: 29, kinds: ALL, goals: [clear('puddle', 18), clear('cloud', 8)],
    layout: [
      '........',
      '........',
      'o......o',
      'o......o',
      'o~~~~~~o',
      'o~....~o',
      '.~~~~~~.',
      '..~~~~..',
    ],
  },
  {
    moves: 25, kinds: ALL, goals: [clear('cloud', 6), collect('teddy', 24), collect('coffee', 24)],
    tip: 'Dark storm clouds take two hits.',
    layout: [
      '........',
      '........',
      '...OO...',
      '..O..O..',
      '........',
      '..O..O..',
      '........',
      '........',
    ],
  },
  {
    moves: 38, kinds: ALL, goals: [clear('lock', 4), clear('puddle', 12), collect('rose', 20)],
    layout: [
      '~~....~~',
      '~......~',
      '........',
      '..x..x..',
      '..x..x..',
      '........',
      '~......~',
      '~~....~~',
    ],
  },
  {
    moves: 35, kinds: ALL, goals: [clear('cloud', 8), clear('puddle', 20), clear('lock', 4), collect('rose', 30)],
    tip: 'Clouds, puddles and locks: use your special pieces.',
    layout: [
      '........',
      '..x..x..',
      '...xx...',
      'O..oo..O',
      'O......O',
      '~~~~~~~~',
      '~~.oo.~~',
      '~~~~~~~~',
    ],
  },
];
