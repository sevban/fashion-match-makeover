export const COLS = 8;
export const ROWS = 8;
export const KINDS = ['rose', 'coffee', 'letter', 'chocolates', 'teddy', 'ticket'] as const;
export type KindName = (typeof KINDS)[number];

/**
 * row / col: Cupid's arrow, clears its row or column. firework: explodes over the 3x3 around it, twice.
 * ball: disco ball, clears every item of one kind. wings: clears the four items beside it, then flies off
 * and clears one more elsewhere.
 */
export type Special = 'none' | 'row' | 'col' | 'firework' | 'ball' | 'wings';

/**
 * bubble: floats round an item, and pops when that item is cleared. It keeps to its square while items come and go. lock: holds an item so it cannot be swapped
 * until a match or blast opens it. wall: fills a square until enough matches beside it, or blasts, clear it.
 * gift: a box round an item, unwrapped a layer at a time in the same way. The item stays when the last layer goes.
 * ivy: fills a square until a match beside it, or a blast, clears it. After any move that clears none, it takes over the item next to it.
 * dark: hides whatever is on its square until a match beside it, or anything that clears the square, lights it up.
 * door: shuts a square, and nothing can hit it. Clearing an item that carries a key opens the nearest doors, all that join up.
 * cake: fills four squares. Every hit on one of them takes a slice, and the last one blasts the whole board.
 * balloon: floats up a square after every move, changing places with what is above it, until a match beside it or a blast pops it.
 * One that gets away at the top comes back in at the bottom.
 * diary: fills a square, and shows an item on its cover. It opens when one of those items is cleared beside it, and hitting the diary itself does nothing.
 * partner: one of two items that dance together, wherever they are. Clearing one clears the other.
 * potion: a love potion on an item. After every move the item turns into the one in the bottle. Clearing the item clears the potion too.
 * rival: takes three hits, from matches beside or blasts. After every move without one, the rival steps onto an item beside them and takes it.
 * clock: an alarm clock on an item. It counts down with every move, and the level is lost if it rings. Clearing the item turns it off.
 */
export type Obstacle = 'bubble' | 'lock' | 'wall' | 'gift' | 'ivy' | 'dark' | 'door' | 'cake' | 'balloon' | 'clock' | 'diary' | 'partner' | 'potion' | 'rival';
/** The kind of a stone wall. It never matches or falls, and items drop past behind it. */
export const WALL = -2;
/** The kind of a gap: a square that isn't part of the board. It holds nothing, and items drop past it. */
export const GAP = -3;
/** The kind of a bouquet. It falls and can be swapped, but never matches, and nothing clears it. It leaves the board where its route ends. */
export const BOUQUET = -4;
/** The kind of ivy. It stays put like a wall, and spreads. */
export const IVY = -5;
/** The kind of a shut door. It stays put, and only a key opens it. */
export const DOOR = -6;
/** The kind of each quarter of a party cake. All four have the slices that are left as their layers. */
export const CAKE = -7;
/** The kind of a balloon. Nothing makes it fall, and it goes up by itself. */
export const BALLOON = -8;
/** The kind of a secret diary with the first item on its cover. The other covers count down from here. */
export const DIARY = -9;
export const isDiary = (kind: number) => kind <= DIARY && kind > DIARY - KINDS.length;
/** The kind of the rival, who walks about and never falls. Their layers are the hits left. */
export const RIVAL = DIARY - KINDS.length;
/** The item on a diary's cover, and the diary with an item on its cover. */
export const coverOf = (kind: number) => DIARY - kind;

export interface Piece {
  id: number;
  /** Index into KINDS, -1 for a disco ball, which matches nothing by itself, WALL, GAP, BOUQUET, IVY, DOOR, CAKE, BALLOON, RIVAL or one of the diaries. */
  kind: number;
  special: Special;
  /** Set on a firework that has exploded once: how far its second explosion reaches. */
  primed?: number;
  /** Hits left on a wall or ivy, or on the lock or gift box round an item. A piece with any cannot be swapped. */
  layers?: number;
  /** Set on an item that carries a key. */
  key?: boolean;
  /** Set on an item with an alarm clock: the moves left until it rings. */
  clock?: number;
  /** Set on a dance partner: which pair it belongs to, from 1. */
  partner?: number;
  /** Set on an item with a love potion: the kind it turns into after the next move. */
  potion?: number;
  /** Set while the item is in a gift box. It matches nothing and stays put until the box is open. */
  gift?: boolean;
}

/** An item with something on it that would be lost if the item turned into something else. */
export const carries = (p: Piece) => !!p.key || p.clock !== undefined || !!p.partner || p.potion !== undefined;

/** What is stopping a piece from being swapped. */
export const heldBy = (p: Piece): Exclude<Obstacle, 'bubble' | 'dark' | 'clock' | 'partner' | 'potion'> | null =>
  p.kind === GAP ? null : p.kind === WALL ? 'wall' : p.kind === IVY ? 'ivy' : p.kind === DOOR ? 'door' : p.kind === CAKE ? 'cake' : p.kind === BALLOON ? 'balloon' : isDiary(p.kind) ? 'diary' : p.kind === RIVAL ? 'rival' : p.gift ? 'gift' : p.layers ? 'lock' : null;
export const isBouquet = (p: Piece) => p.kind === BOUQUET;
export const isGap = (p: Piece) => p.kind === GAP;
/** Walls, ivy, cakes, balloons, rivals and gift boxes never fall, and are hit by matches beside them. Diaries never fall, and open when the right item is cleared beside them. Gaps and doors never fall either. */
export const isFixed = (p: Piece) => p.kind === WALL || p.kind === IVY || p.kind === GAP || p.kind === DOOR || p.kind === CAKE || p.kind === BALLOON || p.kind === RIVAL || isDiary(p.kind) || !!p.gift;

export type Grid = (Piece | null)[];
export type Rng = () => number;

/** Times are milliseconds from the start of the step. */
export interface Clear {
  id: number;
  kind: number;
  cell: number;
  delay: number;
  /** Set when the piece merges into a new special piece at this cell. */
  into?: number;
}

export interface Break {
  type: Obstacle;
  /** The wall, ivy, door, balloon, diary, rival or quarter of a cake, or the item in the lock or gift box or with the clock or potion, or the dancer. Bubbles and dark squares are known by their cell. */
  id?: number;
  cell: number;
  delay: number;
  /** All four quarters of a cake, when it is finished. */
  ids?: number[];
  /** For a dancer that left because its partner did: where the partner was. */
  from?: number;
  /** Hits still needed. 0 when it is gone. */
  left: number;
}

export interface Blast {
  type: 'row' | 'col' | 'firework' | 'ball' | 'wings' | 'all' | 'laser';
  cell: number;
  delay: number;
  /** One of the lines an arrow fires when it is swapped with a firework. They hit harder than an arrow alone. */
  heavy?: boolean;
  /** For a disco ball: when each beam leaves for its target, in milliseconds after `delay`. */
  beams?: number[];
  /** For a laser: the disco balls that fire it, the one for the left half first. */
  balls?: [number, number];
  /** Extra rows or columns either side, or the firework radius. */
  reach: number;
  targets: number[];
  /** For wings: the piece that is seen flying. */
  flyer?: Pick<Piece, 'kind' | 'special'>;
}

export interface Step {
  /** 1 for the player's own match, then 2, 3... for each cascade. */
  chain: number;
  /** How many lines, squares and other shapes were matched. 0 when only special pieces or power-ups cleared things. */
  matches: number;
  points: number;
  /** Items that turn into something else, and when. */
  transforms: { id: number; cell: number; piece: Piece; delay: number }[];
  clears: Clear[];
  /** Obstacles that were hit. */
  breaks: Break[];
  blasts: Blast[];
  /** Fireworks that explode in this step but stay for a second explosion in the next. */
  primed: { id: number; delay: number }[];
  created: { piece: Piece; cell: number }[];
  falls: { id: number; from: number; to: number }[];
  /** `drop` is how many squares the piece travels, counting those behind walls. */
  spawns: { piece: Piece; to: number; drop: number }[];
  /** Items carried by belts or wheels, or balloons going up and the items that change places with them. Nothing else happens in such a step. */
  slides: { id: number; from: number; to: number }[];
  /** The slides are wheels turning, so items go round and not straight. */
  turned?: boolean;
  /** The transforms are love potions at work. Nothing else happens in such a step. */
  brewed?: true;
  /** The portals changed places. Nothing else happens in such a step. */
  jumped?: true;
  /** Ivy that spread. `id` is the item it took over, and `from` is the square it came from. Nothing else happens in such a step. */
  grown: { piece: Piece; cell: number; from: number; id: number }[];
  /** Steps the rivals took, and the item each one took. The squares they left fill up as usual. */
  walks: { id: number; from: number; to: number; taken: number }[];
  /** Bouquets that reached the bottom. They leave before anything falls. */
  delivered: { id: number; cell: number }[];
  /** Golden portals that dropped a special piece. */
  gifts: number[];
  /** Trips made through a portal by falling items. */
  sent: number;
}

export interface Turn {
  valid: boolean;
  steps: Step[];
  /** The player swapped two special pieces together. */
  pair?: boolean;
  /** Present when the board ran out of moves and was rearranged. */
  shuffle: { id: number; to: number }[] | null;
  /** Only a section that had run out of moves was rearranged. The rest of the board still had some. */
  part?: boolean;
}

export const cellAt = (row: number, col: number) => row * COLS + col;
export const rowOf = (cell: number) => Math.floor(cell / COLS);
export const colOf = (cell: number) => cell % COLS;
export const adjacent = (a: number, b: number) =>
  Math.abs(rowOf(a) - rowOf(b)) + Math.abs(colOf(a) - colOf(b)) === 1;
