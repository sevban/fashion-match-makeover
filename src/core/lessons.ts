import type { Board } from './board';
import { Run, type Level } from './level';
import { LEVELS } from './levels';
import { seeded } from './rng';
import { BALLOON, CAKE, IVY, KINDS, RIVAL, cellAt, type KindName, type Special } from './types';

/** One thing the coach says, and what the player does about it. Without a move it waits for a button. */
export interface LessonStep {
  say: string;
  /** The squares that stay bright. The rest of the board goes dim. None leaves the whole board bright. */
  look?: number[] | ((board: Board) => number[]);
  /** Push the item on the first square onto the second. */
  swap?: [number, number];
  /** Set off the special piece on this square. */
  tap?: number;
}

/**
 * A few guided moves on a board of its own, played before the level that brings something new. Its board is always the same, so every
 * move does what the coach says. It costs no moves and leaves the level alone.
 */
export interface Lesson {
  level: number;
  name: string;
  /** Where its board differs from the level's. */
  stage?: Partial<Pick<Level, 'layout'>>;
  /** Items the moves need, by their first letter, with h for chocolates and k for a ticket. The rest are drawn at random from the seed. */
  items: string[];
  specials?: [cell: number, special: Special][];
  prepare?: (board: Board) => void;
  /** Found by `npm run lessons`, which tries seeds until every move does its job without a stray match. */
  seed: number;
  steps: LessonStep[];
}

const LETTERS: Record<string, KindName> = { r: 'rose', c: 'coffee', l: 'letter', h: 'chocolates', t: 'teddy', k: 'ticket' };
const kind = (name: KindName) => KINDS.indexOf(name);

const at = cellAt;
const across = (row: number, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => at(row, from + i));
const down = (col: number, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => at(from + i, col));
const block = (row: number, col: number, height: number, width: number) => Array.from({ length: height }, (_, i) => across(row + i, col, col + width - 1)).flat();
const EMPTY = '........';

export const LESSONS: Lesson[] = [
  {
    level: 1, name: 'Match three', seed: 18,
    items: [EMPTY, EMPTY, '....r...', '..rr....', EMPTY, EMPTY, EMPTY, EMPTY],
    steps: [
      { say: 'Swap two neighbours to line up three of the same. Slide this rose down.', look: [...across(3, 2, 4), at(2, 4)], swap: [at(2, 4), at(3, 4)] },
      { say: 'Three in a line are cleared, and new items fall in. That’s how you collect them.' },
    ],
  },
  {
    level: 2, name: 'Arrows', seed: 28,
    items: [EMPTY, EMPTY, EMPTY, '....c...', '..cc.c..', EMPTY, EMPTY, EMPTY],
    steps: [
      { say: 'Four in a line make something special. Slide this coffee down.', look: [...across(4, 2, 5), at(3, 4)], swap: [at(3, 4), at(4, 4)] },
      { say: 'You made an arrow. It clears the whole line it points along. Tap it.', look: down(4, 0, 7), tap: at(4, 4) },
      { say: 'Arrows also point sideways, and clear a row. It depends on how you line up the four.' },
    ],
  },
  {
    level: 3, name: 'Wings', seed: 68,
    items: [EMPTY, EMPTY, EMPTY, '...ll...', '...l.l..', EMPTY, EMPTY, EMPTY],
    steps: [
      { say: 'Four in a square match too. Slide this letter to the left.', look: [...block(3, 3, 2, 2), at(4, 5)], swap: [at(4, 5), at(4, 4)] },
      { say: 'You made wings. Tap them to clear the items around them and fly off.', look: [at(4, 4), at(3, 4), at(5, 4), at(4, 3), at(4, 5)], tap: at(4, 4) },
      { say: 'Wings always fly to something the level asks for.' },
    ],
  },
  {
    level: 4, name: 'Bubbles', seed: 3,
    items: [EMPTY, EMPTY, EMPTY, '..t.....', '..t.....', '...t....', EMPTY, EMPTY],
    steps: [
      { say: 'Clear the item inside a bubble to pop it. Line up these three bears.', look: [...down(2, 3, 5), at(5, 3)], swap: [at(5, 3), at(5, 2)] },
      { say: 'Three bubbles gone. A bubble stays on its square until something is cleared there.' },
    ],
  },
  {
    level: 5, name: 'Fireworks', seed: 58,
    items: [EMPTY, EMPTY, '....k...', '....k...', '..kk....', '....k...', EMPTY, EMPTY],
    steps: [
      { say: 'An L or a T shape makes a firework. Slide this ticket up into the corner.', look: [...across(4, 2, 4), ...down(4, 2, 5)], swap: [at(5, 4), at(4, 4)] },
      { say: 'Tap the firework. It clears everything around it.', look: block(3, 3, 3, 3), tap: at(4, 4) },
      { say: 'It fell and went off a second time. Every firework explodes twice.' },
    ],
  },
  {
    level: 6, name: 'Love locks', seed: 0,
    items: [EMPTY, EMPTY, '....h...', '..hh....', EMPTY, EMPTY, EMPTY, EMPTY],
    steps: [
      { say: 'You can’t swap an item with a love lock, but you can match it. Line up these three.', look: [...across(3, 2, 4), at(2, 4)], swap: [at(2, 4), at(3, 4)] },
      { say: 'The lock is open. The item stays, and now you can swap it.', look: [at(3, 2)] },
    ],
  },
  {
    level: 7, name: 'Two specials', seed: 4,
    items: [EMPTY, EMPTY, EMPTY, EMPTY, '...ct...', EMPTY, EMPTY, EMPTY],
    specials: [[at(4, 3), 'firework'], [at(4, 4), 'row']],
    steps: [
      { say: 'Two special pieces side by side? Swap them together.', look: across(4, 3, 4), swap: [at(4, 3), at(4, 4)] },
      { say: 'Three rows, then three columns! Every pair does something different, so try them all.' },
    ],
  },
  {
    level: 9, name: 'Stone walls', seed: 2,
    items: [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '...cc...', '.....c..', EMPTY],
    steps: [
      { say: 'Walls can’t be swapped or matched. Make a match right beside them instead.', look: [...across(4, 3, 4), ...across(5, 3, 5), at(6, 5)], swap: [at(6, 5), at(5, 5)] },
      { say: 'Down they came. Blasts from special pieces knock walls down too.' },
    ],
  },
  {
    level: 10, name: 'Disco balls', seed: 986,
    items: [EMPTY, EMPTY, EMPTY, '..th....', '.hh.hh..', EMPTY, EMPTY, EMPTY],
    steps: [
      { say: 'Five in a line make the best piece of all. Slide these chocolates down.', look: [...across(4, 1, 5), at(3, 3)], swap: [at(3, 3), at(4, 3)] },
      { say: 'A disco ball! Swap it with a teddy bear to clear every bear on the board.', look: (board) => [at(4, 3), ...board.grid.flatMap((p, cell) => (p!.kind === kind('teddy') ? [cell] : []))], swap: [at(4, 3), at(4, 2)] },
      { say: 'Swap a disco ball with the item you need most.' },
    ],
  },
  {
    level: 11, name: 'Gift boxes', seed: 1,
    items: [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '..rr....', '....r...'],
    steps: [
      { say: 'There’s an item inside each gift box. Make a match beside the box to tear the paper.', look: [at(5, 2), ...across(6, 2, 4), at(7, 4)], swap: [at(7, 4), at(6, 4)] },
      { say: 'One layer is off. Two more matches beside it, and the item inside is free.', look: [at(5, 2)] },
    ],
  },
  {
    level: 16, name: 'Portals', seed: 4,
    items: [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '......c.', '......c.', '.....c..'],
    steps: [
      { say: 'Items that fall into the dark portal, at the bottom, come out of the bright one at the top.', look: [at(7, 1), at(0, 6)] },
      { say: 'Make room under the bright portal. Line up these three coffees.', look: [...down(1, 0, 7), ...down(6, 0, 7), at(7, 5)], swap: [at(7, 5), at(7, 6)] },
      { say: 'Three items fell through. Match under the bright portal to send more.', look: [at(7, 1), ...down(6, 0, 7)] },
    ],
  },
  {
    level: 31, name: 'Separate sections', seed: 0,
    items: [EMPTY, EMPTY, EMPTY, '..t.....', EMPTY, EMPTY, EMPTY, EMPTY],
    specials: [[at(3, 2), 'row']],
    steps: [
      { say: 'The board is in two parts now. You can’t swap items across the gap.', look: [...down(3, 0, 7), ...down(5, 0, 7)] },
      { say: 'Special pieces do reach across. Tap this arrow.', look: [...across(3, 0, 3), ...across(3, 5, 7)], tap: at(3, 2) },
      { say: 'It cleared the row on both sides. When one part is stuck, a blast from the other can help.' },
    ],
  },
  {
    level: 46, name: 'Golden portals', seed: 16,
    items: [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '...t....', '..rt....', 'rr..t...'],
    prepare: (board) => (board.golden[0].left = 1),
    steps: [
      { say: 'The number on a golden portal counts down your moves. Make this match to bring it to zero.', look: [at(0, 3), ...across(7, 0, 2), at(6, 2)], swap: [at(6, 2), at(7, 2)] },
      { say: 'It shows a star, so it’s ready. Now make a match below it.', look: [...down(3, 0, 7), at(7, 4)], swap: [at(7, 4), at(7, 3)] },
      { say: 'It dropped a special piece! Then it starts to count down again.', look: (board) => [at(0, 3), ...board.grid.flatMap((p, cell) => (p!.special !== 'none' ? [cell] : []))] },
    ],
  },
  {
    level: 61, name: 'Bouquets', seed: 2,
    stage: { layout: [EMPTY, EMPTY, EMPTY, EMPTY, '..@.....', EMPTY, EMPTY, EMPTY] },
    items: [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '..c.....', '..c.....', '...c....'],
    steps: [
      { say: 'Bring the bouquet down to the golden step. Clear the coffees under it.', look: [...down(2, 4, 7), at(7, 3)], swap: [at(7, 3), at(7, 2)] },
      { say: 'Delivered! Nothing can clear a bouquet, so blasts below it are safe.' },
    ],
  },
  {
    level: 76, name: 'Sushi belts', seed: 91,
    items: [EMPTY, EMPTY, '....r...', '....r...', '...r....', EMPTY, '..c.....', 'cc......'],
    steps: [
      { say: 'After every move, the belt carries its items one square along.', look: across(4, 0, 7) },
      { say: 'Match these coffees, and watch the belt bring the rose to the other two.', look: [...across(4, 0, 7), ...down(4, 2, 3), ...across(7, 0, 2), at(6, 2)], swap: [at(6, 2), at(7, 2)] },
      { say: 'The belt made a match for you. Look one square ahead before each move.' },
    ],
  },
  {
    level: 91, name: 'Ivy', seed: 4,
    items: [EMPTY, EMPTY, EMPTY, '..t.....', '..t.....', '.t......', '.......r', '.....rr.'],
    steps: [
      { say: 'Match beside ivy to clear it. These three bears are right next to it.', look: [...down(2, 3, 5), at(5, 1), ...block(3, 3, 3, 2)], swap: [at(5, 1), at(5, 2)] },
      { say: 'Good! Now see what happens after a move that clears no ivy. Make this match.', look: [...down(4, 3, 5), ...across(7, 5, 7), at(6, 7)], swap: [at(6, 7), at(7, 7)] },
      { say: 'The ivy spread over an item. Clear some with every move, and it never grows.', look: (board) => board.grid.flatMap((p, cell) => (p!.kind === IVY ? [cell] : [])) },
    ],
  },
  {
    level: 106, name: 'Dark squares', seed: 3,
    items: [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '..rr....', '....r...', EMPTY],
    steps: [
      { say: 'Dark squares hide what’s on them. Make a match beside them to light them up.', look: [...across(4, 2, 4), ...across(5, 2, 4), at(6, 4)], swap: [at(6, 4), at(5, 4)] },
      { say: 'Those three are lit for good. Work your way in from the edge.', look: across(4, 2, 4) },
    ],
  },
  {
    level: 121, name: 'Keys and doors', seed: 1,
    items: ['...r....', '...r....', '..r.....', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY],
    steps: [
      { say: 'Doors never break. One of these roses carries the key, so clear it.', look: [...down(3, 0, 2), at(2, 2), ...block(6, 0, 2, 8)], swap: [at(2, 2), at(2, 3)] },
      { say: 'The key opened the doors, and items fell into the new squares.' },
    ],
  },
  {
    level: 136, name: 'Party cakes', seed: 5,
    items: [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '...tt...', '.....t..', EMPTY],
    prepare: (board) => board.grid.forEach((p) => p!.kind === CAKE && (p!.layers = 2)),
    steps: [
      { say: 'Every match beside a cake takes slices. This one has two left, so finish it.', look: [...block(3, 3, 2, 2), ...across(5, 3, 5), at(6, 5)], swap: [at(6, 5), at(5, 5)] },
      { say: 'The last slice blasts the whole board. A new cake has eight slices.' },
    ],
  },
  {
    level: 151, name: 'Balloons', seed: 4,
    items: [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '.kk.k...'],
    steps: [
      { say: 'Match beside a balloon to pop it. These three tickets are under two of them.', look: [...across(7, 1, 4), at(6, 1), at(6, 3)], swap: [at(7, 4), at(7, 3)] },
      { say: 'Two popped. The other two floated up a square, as they do after every move.', look: (board) => board.grid.flatMap((p, cell) => (p!.kind === BALLOON ? [cell] : [])) },
    ],
  },
  {
    level: 166, name: 'Alarm clocks', seed: 2,
    stage: { layout: [EMPTY, '......7.', EMPTY, EMPTY, '...2....', EMPTY, EMPTY, EMPTY] },
    items: [EMPTY, EMPTY, EMPTY, '.....c..', '...cc...', EMPTY, EMPTY, EMPTY],
    steps: [
      { say: 'A clock counts down with every move. If it gets to zero, the level is lost.', look: [at(4, 3), at(1, 6)] },
      { say: 'Clear the item to turn its clock off. This one is the most urgent.', look: [...across(4, 3, 5), at(3, 5)], swap: [at(3, 5), at(4, 5)] },
      { say: 'That clock is off. The other one still has time, so always start with the lowest number.', look: (board) => board.grid.flatMap((p, cell) => (p!.clock !== undefined ? [cell] : [])) },
    ],
  },
  {
    level: 181, name: 'Ice', seed: 6,
    items: [EMPTY, EMPTY, EMPTY, '.r......', '.....r..', '.....r..', EMPTY, EMPTY],
    steps: [
      { say: 'Items slide on ice. Push this rose to the right, and let go.', look: [...across(3, 1, 5), ...down(5, 4, 5)], swap: [at(3, 1), at(3, 2)] },
      { say: 'It slid until it made a match. On ice, you can match items that are far apart.' },
    ],
  },
  {
    level: 196, name: 'Secret diaries', seed: 9,
    items: [EMPTY, EMPTY, EMPTY, EMPTY, '..rr....', '....r...', EMPTY, EMPTY],
    steps: [
      { say: 'This diary has a rose on its cover. Clear a rose right beside it to open it.', look: [at(3, 2), ...across(4, 2, 4), at(5, 4)], swap: [at(5, 4), at(4, 4)] },
      { say: 'It’s open. The other diary wants coffee, so match coffees beside that one.', look: [at(3, 5)] },
    ],
  },
  {
    level: 211, name: 'Ferris wheels', seed: 35,
    items: [EMPTY, EMPTY, '....rr..', EMPTY, EMPTY, 'c.......', 'c....r..', '.c......'],
    prepare: (board) => (board.wheelIn = 1),
    steps: [
      { say: 'The wheel makes a quarter turn every three moves. The number in the middle counts down.', look: block(2, 2, 4, 4) },
      { say: 'It turns after your next move. Match these coffees, and watch the two roses at the top.', look: [...block(2, 2, 4, 4), at(6, 5), ...down(0, 5, 7), at(7, 1)], swap: [at(7, 1), at(7, 0)] },
      { say: 'The wheel took them down to the third rose. The top row always goes to the right side.' },
    ],
  },
  {
    level: 226, name: 'Dance partners', seed: 2,
    items: [EMPTY, '.rr.....', '...r....', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY],
    steps: [
      { say: 'Two items with the same badge are partners, wherever they are.', look: [at(1, 1), at(6, 6)] },
      { say: 'Clear one of them, and watch the other.', look: [...across(1, 1, 3), at(2, 3), at(6, 6)], swap: [at(2, 3), at(1, 3)] },
      { say: 'Both are gone. Always go for the partner that’s easier to reach.' },
    ],
  },
  {
    level: 241, name: 'Love potions', seed: 135,
    items: [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '..trr...', '.......c', '.....cc.'],
    prepare: (board) => (board.grid[at(5, 2)]!.potion = kind('rose')),
    steps: [
      { say: 'The bottle shows what this bear turns into after your next move: a rose.', look: [at(5, 2)] },
      { say: 'There are two roses beside it already. Match these coffees, and see what happens.', look: [...across(5, 2, 4), ...across(7, 5, 7), at(6, 7)], swap: [at(6, 7), at(7, 7)] },
      { say: 'The bear became a rose and made a match. Read the bottles, and plan one move ahead.' },
    ],
  },
  {
    level: 256, name: 'The rival', seed: 55,
    items: [EMPTY, EMPTY, EMPTY, EMPTY, '..tt....', '....t...', '.......r', '.....rr.'],
    steps: [
      { say: 'This is your rival. Three matches beside them send them home. Make the first one.', look: [at(3, 3), ...across(4, 2, 4), at(5, 4)], swap: [at(5, 4), at(4, 4)] },
      { say: 'One heart down. Now see what they do after a move that doesn’t hit them.', look: [...block(2, 2, 3, 3), ...across(7, 5, 7), at(6, 7)], swap: [at(6, 7), at(7, 7)] },
      { say: 'The rival stepped over and took an item. A hit with every move keeps them where they are.', look: (board) => board.grid.flatMap((p, cell) => (p!.kind === RIVAL ? [cell] : [])) },
    ],
  },
  {
    level: 271, name: 'Moving portals', seed: 4,
    items: [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '......c.', '......c.', '.....c..'],
    prepare: (board) => (board.jumpIn = 1),
    steps: [
      { say: 'These portals move every three moves. The number counts down, and the faint portals show where they go next.', look: [at(7, 1), at(0, 6), at(0, 1), at(7, 6)] },
      { say: 'One move left before they jump, so use them now. Match these coffees.', look: [...down(1, 0, 7), ...down(6, 0, 7), at(7, 5)], swap: [at(7, 5), at(7, 6)] },
      { say: 'Three items fell through, and then the portals moved.', look: (board) => board.portals.flatMap(({ from, to }) => [from, to]) },
    ],
  },
  {
    level: 286, name: 'The love meter', seed: 0,
    items: [EMPTY, EMPTY, EMPTY, EMPTY, '....h...', EMPTY, EMPTY, EMPTY],
    specials: [[at(4, 4), 'firework']],
    steps: [
      { say: 'Every item you clear fills the love meter. Every move drains it a little. Tap this firework.', look: block(3, 3, 3, 3), tap: at(4, 4) },
      { say: 'Big blasts fill it fast. Fill it to the top to win, and don’t let it run empty.' },
    ],
  },
];

export const lessonFor = (level: number) => LESSONS.find((lesson) => lesson.level === level);

/** The board of a lesson, as a level that is never won or lost. */
export function startLesson(lesson: Lesson, seed = lesson.seed): Run {
  const level = { ...LEVELS[lesson.level - 1], ...lesson.stage, endless: true, tip: 'This is practice. It doesn’t use any moves.' };
  const run = new Run(0, level, seeded(seed));
  const { board } = run;
  for (const [cell, mark] of [...lesson.items.join('')].entries()) if (mark in LETTERS) board.grid[cell]!.kind = kind(LETTERS[mark]);
  for (const [cell, special] of lesson.specials ?? []) board.put(cell, special);
  lesson.prepare?.(board);
  return run;
}

export const looksAt = ({ look = [] }: LessonStep, board: Board) => (typeof look === 'function' ? look(board) : look);
