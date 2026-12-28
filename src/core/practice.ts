import { ALL, clear } from './chapters/goals';
import { CHAPTERS } from './levels';
import { Run, type Level } from './level';
import { cellAt, type Rng, type Special } from './types';

/** The level for testing. It has no move limit, is never won or lost, and is not one of the numbered levels. */
export interface Practice {
  name: string;
  level: Omit<Level, 'endless'>;
  /** Special pieces that are on the board from the start. */
  specials?: [row: number, col: number, special: Special][];
}

const TIP = 'Pick a special piece, then tap an item to turn it into one.';
/** These two are only about losing, which can't happen here. */
const NO_USE = ['Alarm clocks', 'The love meter'];

export const PRACTICES: Practice[] = [
  {
    name: 'Pairs',
    level: { moves: 1, kinds: ALL, goals: [] },
    specials: [
      [1, 1, 'ball'], [1, 2, 'row'], [1, 5, 'ball'], [1, 6, 'firework'],
      [4, 1, 'ball'], [4, 2, 'wings'], [4, 5, 'ball'], [4, 6, 'ball'],
      [6, 1, 'col'], [6, 2, 'firework'], [6, 5, 'wings'], [6, 6, 'row'],
    ],
  },
  { name: 'Plain board', level: { moves: 1, kinds: ALL, goals: [] } },
  {
    name: 'Obstacles',
    level: {
      moves: 1, kinds: ALL, goals: [clear('bubble', 8), clear('lock', 4), clear('wall', 8), clear('gift', 2)],
      layout: [
        '........',
        '.~~..~~.',
        '.~~..~~.',
        '........',
        '.x.gg.x.',
        '.x....x.',
        '..oOOo..',
        '..oOOo..',
      ],
    },
  },
  // The second level of a chapter still has little besides the new mechanic, and more of it than the first.
  ...CHAPTERS.slice(1).filter(({ brings }) => !NO_USE.includes(brings)).map(({ brings, levels }) => ({ name: brings, level: levels[1] })),
];

/** A new board to test on. */
export function practice({ level, specials = [] }: Practice, rng: Rng = Math.random): Run {
  const run = new Run(0, { ...level, tip: TIP, endless: true }, rng);
  run.unlimited = true;
  for (const [row, col, special] of specials) run.board.put(cellAt(row, col), special);
  return run;
}
