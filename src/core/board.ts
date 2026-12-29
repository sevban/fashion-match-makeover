import { beltTurns, readBelts, type BeltMap } from './belts';
import { findMatches, findMoves, iceIn, isCombo, slide, swapValue, type IceMap, type Move, type Slide } from './matches';
import { GOLD_EVERY, GOLD_FIRST, JUMP_EVERY, goldenIn, readPortals, routesThrough, type GoldenPortal, type Portal, type PortalMap } from './portals';
import { WHEEL_EVERY, readWheels, type Wheel, type WheelMap } from './wheels';
import {
  BALLOON, BOUQUET, CAKE, DOOR, GAP, IVY, RIVAL, WALL, COLS, KINDS, ROWS, adjacent, cellAt, carries, colOf, coverOf, heldBy, isBouquet, isDiary, isFixed, isGap, rowOf,
  type Grid, type Obstacle, type Piece, type Rng, type Special, type Step, type Turn,
} from './types';

const SWEEP_MS = 32;
const BURST_MS = 45;
/** Slices in a whole cake. */
export const CAKE_SLICES = 8;
/** From a key being picked up to its doors opening. */
const KEY_MS = 220;
/** From a dancer being cleared to its partner going too. */
const DANCE_MS = 260;
/** A disco ball's beams go one after another. With many of them they speed up, to keep near this long in all. */
const BEAMS_MS = 1400;
const BEAM_GAP_MS = { least: 45, most: 120 };
/** How long a beam takes to reach its item. */
export const BEAM_MS = 120;
/** A disco ball swapped with a special piece first turns every item into one. They wait this long after the last, then go off in the same order. */
const HOLD_MS = 320;
/** From one of them going off to the next. With many of them they speed up, to keep near the total. */
const SET_OFF_MS = { each: 80, total: 800 };
/** Two disco balls merge into a big one and charge up for this long. Then it swivels a laser over the board, from one item to the next in this time. */
export const LASER_CHARGE_MS = 500;
export const LASER_STEP_MS = 26;
/** The cells the laser burns, in order: along every row from the top, to the right on one and back to the left on the next. */
export const LASER_PATH = Array.from({ length: ROWS * COLS }, (_, i) => {
  const row = Math.floor(i / COLS);
  return cellAt(row, row % 2 ? COLS - 1 - (i % COLS) : i % COLS);
});
/** From the swap to the laser being done, when the big ball bursts. */
export const LASER_END_MS = LASER_CHARGE_MS + LASER_PATH.length * LASER_STEP_MS;
/** From take-off to landing. */
export const FLY_MS = 900;
/** How often to try for a move in every section before one anywhere will do. */
const MAX_TRIES = 400;
/** How often to pick new items again when they leave a section with no moves. */
const EASE_TRIES = 60;
/** What a golden portal can drop. */
const GOLDEN: Special[] = ['row', 'col', 'firework', 'wings'];
/** Ivy stops spreading once it fills this share of a section, so there is always room to play. */
export const MAX_IVY = 1 / 4;
const POINTS_PER_PIECE = 20;
const POINTS_PER_BOUQUET = 200;
const CREATE_BONUS: Record<Special, number> = { none: 0, wings: 40, row: 60, col: 60, firework: 100, ball: 200 };

export interface SavedBoard {
  cells: [kind: number, special: Special, layers?: number, gift?: boolean, key?: boolean, clock?: number][];
  score: number;
  /** Cells with a bubble. Saved games know bubbles by their first name, puddles. Missing from games saved before there were obstacles. */
  puddles?: number[];
  /** Cells that are still dark. Missing when there are none. */
  dark?: number[];
  /** Moves left on each golden portal, in the order of their squares. */
  golden?: number[];
  /** Cells with a dancer, and its pair. Missing when there are none. */
  partners?: [cell: number, pair: number][];
  /** Cells with a love potion, and the kind each item turns into next. Missing when there are none. */
  potions?: [cell: number, next: number][];
  /** Moves left until the wheels turn. Missing when there are none. */
  wheel?: number;
  /** Which of its places the portals are in, and the moves left until they change. Missing when they stay put. */
  jump?: [stop: number, left: number];
}

/** Obstacles as a map of the board: ~ bubble, x love lock, o cracked stone wall, O solid wall that takes two hits, g gift box that takes three, i ivy, d dark square, k item with a key, D door, C quarter of a cake, b balloon, 1 to 9 item with an alarm clock that rings after twice that many moves, m n p q r s diary with each of the KINDS on its cover, u v w dance partners, two of each letter, t item with a love potion, R rival, # gap, @ bouquet. */
export type Layout = string[];
const DIARIES = 'mnpqrs';
const PARTNERS = 'uvw';

/** The parts that gaps split the board into, as lists of squares. An item can only be swapped within its own. */
export function sectionsAround(gaps: ReadonlySet<number>): number[][] {
  const left = new Set(Array.from({ length: COLS * ROWS }, (_, cell) => cell).filter((cell) => !gaps.has(cell)));
  const sections: number[][] = [];
  for (const start of left) {
    const section = [start];
    left.delete(start);
    for (const cell of section) {
      for (const near of [cell - COLS, cell - 1, cell + 1, cell + COLS]) {
        if (left.has(near) && adjacent(cell, near)) {
          left.delete(near);
          section.push(near);
        }
      }
    }
    sections.push(section);
  }
  return sections;
}

export const gapsIn = (layout: Layout = []) => new Set([...layout.join('')].flatMap((mark, cell) => (mark === '#' ? [cell] : [])));

/** The squares of one kind, in sets that join up: the doors that one key opens, or the quarters of a cake. */
export const setsOf = (kind: number, kinds: number[]) => sectionsAround(new Set(kinds.flatMap((k, cell) => (k === kind ? [] : [cell]))));

/**
 * The rules, with no drawing. A swap settles the whole board at once and returns the steps it took,
 * so the view can play them back at its own speed.
 */
export class Board {
  grid: Grid = [];
  score = 0;
  /** Kinds that wings should fly to first: whatever the level still needs. */
  wanted: number[] = [];
  /** Obstacles the level still needs cleared. Wings go for these too. */
  wantedObstacles: Obstacle[] = [];
  /** The level still needs items sent through portals. */
  wantsSent = false;
  /** The level still needs bouquets delivered. */
  wantsDelivered = false;
  bubbles = new Set<number>();
  dark = new Set<number>();
  portals: Portal[] = [];
  /** All the places the portals go to, in turn, with the routes each one makes. Just one when they stay put. */
  readonly stops: { portals: Portal[]; routes: number[][] }[];
  /** Where in `stops` they are now. */
  stop: number;
  /** Moves left until the portals change places. */
  jumpIn: number;
  readonly golden: GoldenPortal[];
  /** Golden portals used since the last move was counted. */
  private spent = new Set<number>();
  /** The squares items fall through, from the top down. These are the columns unless there are portals. */
  routes: number[][] = [];
  /** The squares of each belt, in the order it carries items. */
  readonly belts: number[][];
  readonly wheels: Wheel[];
  /** Moves left until the wheels turn. */
  wheelIn: number;
  /** Which way each square of a belt points, for drawing it. */
  readonly beltTurns: Map<number, number>;
  /** Squares of ice. A swap onto one can carry an item further. */
  readonly ice: ReadonlySet<number>;
  /** One, unless there are gaps. */
  readonly sections: number[][];
  /** Squares that are filled through a portal. */
  private beyond = new Set<number>();
  private nextId = 1;
  /** Cells already cleared, or being flown to, in the step being worked out. */
  private taken = new Set<number>();
  /** An arrow and a firework have fired their rows here. Their columns follow once everything has fallen. */
  private columnsAt: number | null = null;

  /** `kinds` are the items in play. Fewer kinds make an easier board. */
  constructor(private rng: Rng = Math.random, saved?: SavedBoard, private kinds = KINDS.map((_, k) => k), layout: Layout = [], portals: PortalMap = [], belts: BeltMap = [], ice: IceMap = [], wheels: WheelMap = [], jumps: PortalMap[] = []) {
    this.wheels = readWheels(wheels);
    this.wheelIn = saved?.wheel ?? WHEEL_EVERY;
    this.ice = iceIn(ice);
    this.belts = readBelts(belts);
    this.beltTurns = beltTurns(belts);
    this.stops = [portals, ...jumps].map((map) => {
      const pairs = readPortals(map);
      return { portals: pairs, routes: routesThrough(pairs, gapsIn(layout)) };
    });
    [this.stop, this.jumpIn] = saved?.jump ?? [0, JUMP_EVERY];
    this.open();
    this.golden = goldenIn(portals).map((cell, i) => ({ cell, left: saved?.golden?.[i] ?? GOLD_FIRST }));
    for (const { cell } of this.golden) if (!this.stops.every(({ routes }) => routes.some((route) => route[0] === cell))) throw new Error(`No new items arrive at golden portal ${cell}`);
    this.sections = sectionsAround(gapsIn(layout));
    if (saved) {
      this.grid = saved.cells.map(([kind, special, layers, gift, key, clock]) => ({ ...this.make(kind, special), ...(layers ? { layers } : {}), ...(gift ? { gift } : {}), ...(key ? { key } : {}), ...(clock === undefined ? {} : { clock }) }));
      for (const [cell, pair] of saved.partners ?? []) this.grid[cell]!.partner = pair;
      for (const [cell, next] of saved.potions ?? []) this.grid[cell]!.potion = next;
      this.bubbles = new Set(saved.puddles);
      this.dark = new Set(saved.dark);
      this.score = saved.score;
      if (findMatches(this.grid).length) this.rearrange();
      else this.rearrange(this.stuck());
    } else {
      this.fill(layout);
    }
  }

  /** Open the portals of the current stop. */
  private open() {
    ({ portals: this.portals, routes: this.routes } = this.stops[this.stop]);
    this.beyond = new Set(this.routes.flatMap((route) => route.slice(1 + (this.ways(route)[0] ?? route.length))));
  }

  /** The stop after this one. */
  get nextStop(): number {
    return (this.stop + 1) % this.stops.length;
  }

  /** How far along a route its ways in are. */
  private ways(route: number[]): number[] {
    return route.flatMap((cell, i) => (this.portals.some((p) => p.from === cell) ? [i] : []));
  }

  save(): SavedBoard {
    return {
      cells: this.grid.map((p) => (p!.clock !== undefined ? [p!.kind, p!.special, 0, false, false, p!.clock] : p!.key ? [p!.kind, p!.special, p!.layers ?? 0, false, true] : p!.gift ? [p!.kind, p!.special, p!.layers, true] : p!.layers ? [p!.kind, p!.special, p!.layers] : [p!.kind, p!.special])),
      score: this.score,
      puddles: [...this.bubbles],
      ...(this.dark.size ? { dark: [...this.dark] } : {}),
      ...(this.golden.length ? { golden: this.golden.map((g) => g.left) } : {}),
      ...(this.grid.some((p) => p!.partner) ? { partners: this.grid.flatMap((p, cell): [number, number][] => (p!.partner ? [[cell, p!.partner]] : [])) } : {}),
      ...(this.grid.some((p) => p!.potion !== undefined) ? { potions: this.grid.flatMap((p, cell): [number, number][] => (p!.potion !== undefined ? [[cell, p!.potion]] : [])) } : {}),
      ...(this.wheels.length ? { wheel: this.wheelIn } : {}),
      ...(this.stops.length > 1 ? { jump: [this.stop, this.jumpIn] as [number, number] } : {}),
    };
  }

  /** Every swap that does something. */
  moves(): Move[] {
    return findMoves(this.grid, this.ice);
  }

  /** Where the item at `a` would go if it were swapped onto `b`. */
  slide(a: number, b: number): Slide {
    return slide(this.grid, a, b, this.ice);
  }

  /** The best move, and one the player can see if there is any. */
  hint(): Move | null {
    const moves = this.moves();
    const seen = moves.filter((m) => !this.hidden(m));
    return (seen.length ? seen : moves).reduce<Move | null>((best, m) => (!best || m.value > best.value ? m : best), null);
  }

  /** Whether a move uses an item that is in the dark. */
  hidden({ a, b }: Pick<Move, 'a' | 'b'>): boolean {
    if (!this.dark.size) return false;
    if (this.dark.has(a) || this.dark.has(b)) return true;
    const matches = findMatches(this.slide(a, b).grid);
    return matches.length > 0 && matches.every((m) => m.cells.some((c) => this.dark.has(c)));
  }

  /** Whether clearing this cell would pull something through a portal the level still counts. */
  sends(cell: number): boolean {
    return this.wantsSent && this.beyond.has(cell) && !heldBy(this.grid[cell]!);
  }

  /** Whether clearing this cell would bring a bouquet closer to the bottom. */
  lowers(cell: number): boolean {
    if (!this.wantsDelivered || heldBy(this.grid[cell]!)) return false;
    const route = this.routes.find((r) => r.includes(cell));
    return !!route && route.slice(0, route.indexOf(cell)).some((c) => isBouquet(this.grid[c]!));
  }

  /** Whether clearing this cell would help the level's goals. */
  useful(cell: number): boolean {
    if (this.dark.has(cell) && this.wantedObstacles.includes('dark')) return true;
    const piece = this.grid[cell]!;
    const held = heldBy(piece);
    // The item in a lock or gift box stays when it opens, so only the obstacle counts.
    if (held) return held !== 'door' && held !== 'diary' && this.wantedObstacles.includes(held);
    if (piece.key && this.wantedObstacles.includes('door')) return true;
    if (piece.partner && this.wantedObstacles.includes('partner')) return true;
    if (piece.potion !== undefined && this.wantedObstacles.includes('potion')) return true;
    if (piece.clock !== undefined && this.wantedObstacles.includes('clock')) return true;
    return this.sends(cell) || this.lowers(cell) || this.wanted.includes(piece.kind) || (this.bubbles.has(cell) && this.wantedObstacles.includes('bubble'));
  }

  /** Push the item at `a` onto `b`. It may slide on from there. */
  swap(a: number, b: number): Turn {
    if (swapValue(this.grid, a, b, this.ice) === 0) return { valid: false, steps: [], shuffle: null };

    const combo = isCombo(this.grid, a, b);
    const pair = this.grid[a]!.special !== 'none' && this.grid[b]!.special !== 'none';
    const { path, grid } = this.slide(a, b);
    this.grid = grid;
    const end = path.at(-1)!;
    return this.settle(combo ? this.comboStep(a, b) : this.matchStep(1, path.slice().reverse(), [a, end].filter((c) => this.grid[c]!.special !== 'none'))!, { pair, move: true });
  }

  /** Set off a special piece where it is. A disco ball used this way clears the commonest item. */
  activate(cell: number): Turn {
    const piece = this.grid[cell];
    if (!piece || piece.special === 'none') return { valid: false, steps: [], shuffle: null };
    const step = this.emptyStep(1);
    this.blow(step, [{ cell, delay: 0 }], new Set());
    return this.settle(this.finish(step), { move: true });
  }

  /** Clear one cell, whatever it holds. A special piece goes off. */
  zap(cell: number): Turn {
    const piece = this.grid[cell];
    if (!piece || isGap(piece) || isBouquet(piece) || piece.kind === DOOR) return { valid: false, steps: [], shuffle: null };
    // Even a solid wall or a gift box goes in one, but only a slice of a cake.
    if (piece.layers && piece.kind !== CAKE) piece.layers = 1;
    const step = this.emptyStep(1);
    this.blow(step, [{ cell, delay: 0, opens: true }], new Set());
    return this.settle(this.finish(step));
  }

  /** Swap two neighbours even if nothing matches. A special piece only goes off as part of a match or a pair. */
  place(a: number, b: number): Turn {
    if (!adjacent(a, b) || !this.grid[a] || !this.grid[b] || this.grid[a].layers || this.grid[b].layers) return { valid: false, steps: [], shuffle: null };
    const combo = isCombo(this.grid, a, b);
    const pair = this.grid[a]!.special !== 'none' && this.grid[b]!.special !== 'none';
    [this.grid[a], this.grid[b]] = [this.grid[b], this.grid[a]];
    return this.settle(combo ? this.comboStep(a, b) : this.matchStep(1, [b, a]), { pair });
  }

  /** Bring golden portals and alarm clocks a move closer. A portal that was used in this move starts from the top. */
  countMove(clocks = true) {
    if (clocks) this.delayClocks(-1);
    for (const portal of this.golden) if (portal.left && !this.spent.has(portal.cell)) portal.left--;
    this.spent.clear();
  }

  /** Give every alarm clock more moves. */
  delayClocks(moves: number) {
    for (const p of this.grid) if (p?.clock !== undefined) p.clock = Math.max(0, p.clock + moves);
  }

  /** An alarm clock has run out. */
  get rang(): boolean {
    return this.grid.some((p) => p?.clock === 0);
  }

  shuffle(): Turn {
    return { valid: true, steps: [], shuffle: this.rearrange() };
  }

  /** Turn plain items into special pieces, at random spots. */
  plant(specials: Special[]) {
    for (const special of specials) {
      const plain = this.grid.filter((p) => p?.special === 'none' && !p.layers && !carries(p) && !isBouquet(p));
      const piece = plain[Math.floor(this.rng() * plain.length)];
      if (!piece) return;
      piece.special = special;
      if (special === 'ball') piece.kind = -1;
    }
  }

  /** Turn the item at this cell into a special piece. False if something other than a free item is there. */
  put(cell: number, special: Special): boolean {
    const piece = this.grid[cell]!;
    if (heldBy(piece) || isGap(piece) || isBouquet(piece) || carries(piece)) return false;
    piece.special = special;
    if (special === 'ball') piece.kind = -1;
    // What was a disco ball becomes an item that lines up with nothing.
    else if (piece.kind < 0) piece.kind = this.kinds.find((kind) => !findMatches(this.grid.map((p, at) => (at === cell ? { ...piece, kind } : p))).length) ?? this.kinds[0];
    return true;
  }

  /** Play out every cascade after the first step. Once it is quiet love potions work, belts run, wheels turn, balloons float, rivals walk and portals change places, which can start more, and ivy spreads. None of that happens when a power-up made the move. */
  private settle(first: Step | null, { pair = false, move = false } = {}): Turn {
    const steps = first ? [first] : [];
    const cascade = () => {
      for (let step; (step = this.deliverStep(steps.length + 1) ?? this.echoStep(steps.length + 1) ?? this.matchStep(steps.length + 1)); ) steps.push(step);
    };
    cascade();
    if (move && this.grid.some((p) => p!.potion !== undefined)) {
      steps.push(this.brewStep(steps.length + 1));
      cascade();
    }
    if (move && this.belts.length) {
      steps.push(this.beltStep(steps.length + 1));
      cascade();
    }
    if (move && this.wheels.length && !--this.wheelIn) {
      this.wheelIn = WHEEL_EVERY;
      steps.push(this.wheelStep(steps.length + 1));
      cascade();
    }
    if (move) {
      const floated = this.floatStep(steps.length + 1);
      if (floated) steps.push(floated);
      cascade();
      const walked = this.walkStep(steps.length + 1, new Set(steps.flatMap((s) => s.breaks.map((b) => b.id))));
      if (walked) steps.push(walked);
      cascade();
    }
    if (move && this.stops.length > 1 && !--this.jumpIn) {
      this.jumpIn = JUMP_EVERY;
      this.stop = this.nextStop;
      this.open();
      steps.push({ ...this.emptyStep(steps.length + 1), jumped: true });
      // A bouquet can find itself at the end of a route.
      cascade();
    }
    if (move && !steps.some((s) => s.breaks.some((b) => b.type === 'ivy'))) steps.push(...this.growStep(steps.length + 1));
    this.score += steps.reduce((sum, s) => sum + s.points, 0);

    const stuck = this.stuck();
    if (!stuck.length) return { valid: true, steps, pair, shuffle: null };
    return { valid: true, steps, pair, shuffle: this.rearrange(stuck), ...(stuck.length < this.sections.length ? { part: true } : {}) };
  }

  /** Sections with no move left in them. */
  private stuck(): number[][] {
    const movable = new Set(this.moves().map((m) => m.a));
    return this.sections.filter((section) => !section.some((cell) => movable.has(cell)));
  }

  private make(kind = this.kinds[Math.floor(this.rng() * this.kinds.length)], special: Special = 'none'): Piece {
    return { id: this.nextId++, kind, special };
  }

  /** A fresh board with no ready-made matches and at least one move in each section. */
  private fill(layout: Layout) {
    const marks = layout.join('');
    let attempt = 0;
    do {
      this.grid = [];
      for (let cell = 0; cell < COLS * ROWS; cell++) {
        const banned = [
          colOf(cell) >= 2 && this.grid[cell - 1]!.kind === this.grid[cell - 2]!.kind ? this.grid[cell - 1]!.kind : -1,
          // The last corner of a 2x2.
          colOf(cell) >= 1 && rowOf(cell) >= 1 &&
          this.grid[cell - 1]!.kind === this.grid[cell - COLS]!.kind && this.grid[cell - 1]!.kind === this.grid[cell - COLS - 1]!.kind ? this.grid[cell - 1]!.kind : -1,
          rowOf(cell) >= 2 && this.grid[cell - COLS]!.kind === this.grid[cell - 2 * COLS]!.kind ? this.grid[cell - COLS]!.kind : -1,
        ];
        const allowed = this.kinds.filter((k) => !banned.includes(k));
        this.grid.push(this.make(allowed[Math.floor(this.rng() * allowed.length)]));
      }
      for (const [cell, mark] of [...marks].entries()) {
        const piece = this.grid[cell]!;
        if (mark === '~') this.bubbles.add(cell);
        else if (mark === 'd') this.dark.add(cell);
        else if (mark === 'k') piece.key = true;
        else if (PARTNERS.includes(mark)) piece.partner = PARTNERS.indexOf(mark) + 1;
        else if (mark === 't') piece.potion = this.another(piece.kind);
        else if (mark >= '1' && mark <= '9') piece.clock = 2 * Number(mark);
        else if (mark !== '.') piece.layers = mark === 'g' || mark === 'R' ? 3 : mark === 'O' ? 2 : 1;
        if (mark === 'g') piece.gift = true;
        if (mark === 'o' || mark === 'O') piece.kind = WALL;
        if (mark === 'i') piece.kind = IVY;
        if (mark === 'D') piece.kind = DOOR;
        if (mark === 'b') piece.kind = BALLOON;
        if (mark === 'R') piece.kind = RIVAL;
        if (DIARIES.includes(mark)) piece.kind = coverOf(DIARIES.indexOf(mark));
        if (mark === 'C') {
          piece.kind = CAKE;
          piece.layers = CAKE_SLICES;
        }
        // The layer keeps it out of every swap.
        if (mark === '#') piece.kind = GAP;
        if (mark === '@') {
          piece.kind = BOUQUET;
          delete piece.layers;
        }
      }
      // Obstacles can leave a small section with nothing to swap at first, and the dark can hide every move.
    } while (++attempt < MAX_TRIES ? this.stuck().length || this.hidden(this.hint()!) : !this.moves().length);
  }

  /** Move the same pieces around within their sections until each has a move and no match. Walls, ivy, doors, cakes, balloons, diaries, gift boxes, gaps and bouquets stay where they are. */
  private rearrange(sections = this.sections): { id: number; to: number }[] {
    for (const [i, section] of sections.entries()) {
      const cells = section.filter((c) => !isFixed(this.grid[c]!) && !isBouquet(this.grid[c]!));
      for (let attempt = 0; ; attempt++) {
        for (let n = cells.length - 1; n > 0; n--) {
          const [from, to] = [cells[n], cells[Math.floor(this.rng() * (n + 1))]];
          [this.grid[from], this.grid[to]] = [this.grid[to], this.grid[from]];
        }
        // Some sets of pieces cannot be arranged, mostly in small sections: change some kinds.
        if (attempt > MAX_TRIES / 2) for (const c of cells) if (this.grid[c]!.special === 'none' && this.grid[c]!.potion === undefined) this.grid[c]!.kind = this.make().kind;
        if (findMatches(this.grid).some((m) => cells.includes(m.cells[0]))) continue;
        const moves = this.moves();
        // Obstacles can leave a section with nothing to swap. The player can still work on the others.
        if (moves.some((m) => cells.includes(m.a)) || (attempt > MAX_TRIES && (moves.length || i < sections.length - 1))) break;
      }
    }
    return this.grid.map((p, to) => ({ id: p!.id, to })).filter(({ to }) => !isGap(this.grid[to]!));
  }

  private emptyStep(chain: number): Step {
    this.taken.clear();
    return { chain, matches: 0, points: 0, transforms: [], clears: [], breaks: [], blasts: [], primed: [], created: [], falls: [], spawns: [], slides: [], grown: [], walks: [], delivered: [], gifts: [], sent: 0 };
  }

  /** Any item in play but this one. */
  private another(kind: number): number {
    const others = this.kinds.filter((k) => k !== kind);
    return others[Math.floor(this.rng() * others.length)];
  }

  /** Every item with a love potion turns into the next one. */
  private brewStep(chain: number): Step {
    const step: Step = { ...this.emptyStep(chain), brewed: true };
    for (const [cell, piece] of this.grid.entries()) {
      if (piece!.potion === undefined) continue;
      piece!.kind = piece!.potion;
      piece!.potion = this.another(piece!.kind);
      step.transforms.push({ id: piece!.id, cell, piece: { ...piece! }, delay: 0 });
    }
    return step;
  }

  private beltStep(chain: number): Step {
    const step = this.emptyStep(chain);
    for (const belt of this.belts) {
      const items = belt.map((cell) => this.grid[cell]!);
      for (const [i, item] of items.entries()) {
        const to = belt[(i + 1) % belt.length];
        this.grid[to] = item;
        step.slides.push({ id: item.id, from: belt[i], to });
      }
    }
    return step;
  }

  /** Every wheel makes a quarter turn, with everything on it. */
  private wheelStep(chain: number): Step {
    const step: Step = { ...this.emptyStep(chain), turned: true };
    for (const { turn } of this.wheels) {
      const items = turn.map(([from]) => this.grid[from]!);
      for (const [i, [from, to]] of turn.entries()) {
        this.grid[to] = items[i];
        step.slides.push({ id: items[i].id, from, to });
      }
    }
    return step;
  }

  /** Balloons go up a square, the highest first. Anything that stays put holds one down. At the top, it changes places with an item at the bottom of a column. */
  private floatStep(chain: number): Step | null {
    const before = this.grid.slice();
    const trade = (a: number, b: number) => ([this.grid[a], this.grid[b]] = [this.grid[b], this.grid[a]]);
    for (const [cell, piece] of before.entries()) {
      if (piece!.kind !== BALLOON) continue;
      const above = cell - COLS;
      if (above >= 0 && !isGap(this.grid[above]!)) {
        if (!isFixed(this.grid[above]!)) trade(cell, above);
        continue;
      }
      const section = this.sections.find((s) => s.includes(cell))!;
      const lowest = Array.from({ length: COLS }, (_, col) => section.filter((c) => colOf(c) === col && !isFixed(this.grid[c]!)).at(-1));
      const ways = section.filter((c) => lowest.includes(c) && c > cell && !this.grid[c]!.layers && !isBouquet(this.grid[c]!));
      if (ways.length) trade(cell, ways[Math.floor(this.rng() * ways.length)]);
    }
    const step = this.emptyStep(chain);
    for (const [to, piece] of this.grid.entries()) {
      const from = before.indexOf(piece);
      if (from !== to) step.slides.push({ id: piece!.id, from, to });
    }
    return step.slides.length ? step : null;
  }

  /** Each rival who wasn't hit steps onto a plain item beside them and takes it. They keep off belts and wheels. */
  private walkStep(chain: number, hit: Set<number | undefined>): Step | null {
    const step = this.emptyStep(chain);
    const moving = new Set([...this.belts.flat(), ...this.wheels.flatMap((w) => w.turn.map(([from]) => from))]);
    for (const [from, rival] of this.grid.slice().entries()) {
      if (rival!.kind !== RIVAL || hit.has(rival!.id)) continue;
      const ways = this.grid.flatMap((p, cell) => (p && adjacent(from, cell) && p.kind >= 0 && p.special === 'none' && !p.layers && !carries(p) && !moving.has(cell) ? [cell] : []));
      if (!ways.length) continue;
      const to = ways[Math.floor(this.rng() * ways.length)];
      step.walks.push({ id: rival!.id, from, to, taken: this.grid[to]!.id });
      this.grid[to] = rival;
      this.grid[from] = null;
    }
    return step.walks.length ? this.finish(step) : null;
  }

  /** Ivy takes over one plain item beside it, never in the dark or on a belt or wheel, and never the last move of a section. */
  private growStep(chain: number): Step[] {
    const ivy = this.grid.flatMap((p, cell) => (p!.kind === IVY ? [cell] : []));
    if (!ivy.length) return [];
    const full = new Set(this.sections.filter((s) => s.filter((c) => ivy.includes(c)).length >= s.length * MAX_IVY).flat());
    const belted = new Set([...this.belts.flat(), ...this.wheels.flatMap((w) => w.turn.map(([from]) => from))]);
    const ways = ivy.flatMap((from) =>
      this.grid.flatMap((p, cell) => (adjacent(from, cell) && p!.kind >= 0 && p!.special === 'none' && !p!.layers && !carries(p!) && !belted.has(cell) && !this.dark.has(cell) && !full.has(cell) ? [{ from, cell }] : [])),
    );
    const stuck = this.stuck().length;
    while (ways.length) {
      const [{ from, cell }] = ways.splice(Math.floor(this.rng() * ways.length), 1);
      const item = this.grid[cell]!;
      const piece = { ...this.make(IVY), layers: 1 };
      this.grid[cell] = piece;
      if (this.stuck().length > stuck) {
        this.grid[cell] = item;
        continue;
      }
      return [{ ...this.emptyStep(chain), grown: [{ piece, cell, from, id: item.id }] }];
    }
    return [];
  }

  /** Hand over the bouquets that have nowhere further to fall. */
  private deliverStep(chain: number): Step | null {
    const cells = this.routes.map((route) => route.at(-1)!).filter((c) => isBouquet(this.grid[c]!));
    if (!cells.length) return null;
    const step = this.emptyStep(chain);
    for (const cell of cells) {
      step.delivered.push({ id: this.grid[cell]!.id, cell });
      this.grid[cell] = null;
    }
    return this.finish(step);
  }

  /** What follows once everything has fallen: the second explosion of any firework that went off in the step before, and the columns of an arrow and a firework. */
  private echoStep(chain: number): Step | null {
    const cells = this.grid.flatMap((p, c) => (p!.primed ? [c] : []));
    const columns = this.columnsAt;
    this.columnsAt = null;
    if (!cells.length && columns === null) return null;
    const step = this.emptyStep(chain);
    const seeds: Hit[] = cells.map((cell) => ({ cell, delay: 0 }));
    for (const cell of cells) this.fire(step, seeds, 'firework', cell, 0, this.grid[cell]!.primed!);
    if (columns !== null) this.volley(step, seeds, 'col', columns);
    this.blow(step, seeds, new Set(cells.map((c) => this.grid[c]!.id)));
    return this.finish(step);
  }

  /** `setOff` are special pieces the player swapped. They go off only when the swap makes no match. */
  private matchStep(chain: number, swapped: number[] = [], setOff: number[] = []): Step | null {
    const matches = findMatches(this.grid);
    if (!matches.length && !setOff.length) return null;
    const step = this.emptyStep(chain);
    step.matches = matches.length;
    const into = new Map<number, number>();
    const seeds: Hit[] = (matches.length ? [] : setOff).map((cell) => ({ cell, delay: 0 }));
    for (const m of matches) {
      for (const cell of m.cells) seeds.push({ cell, delay: 0 });
      // A match also hits the walls, ivy, cakes, balloons and gift boxes beside it.
      for (const cell of this.obstaclesBeside(m.cells)) seeds.push({ cell, delay: 0 });
      for (const cell of this.dark) if (m.cells.some((c) => c === cell || adjacent(c, cell))) this.light(step, cell, 0);
      if (m.earns === 'none') continue;
      // A firework stays where it is for its second explosion, and a locked item stays too, so the new piece needs another cell.
      const open = m.cells.filter((c) => this.grid[c]!.special !== 'firework' && !this.grid[c]!.layers);
      const cell = [...swapped, m.center, ...open].find((c) => open.includes(c));
      if (cell === undefined) continue;
      step.created.push({ cell, piece: this.make(m.earns === 'ball' ? -1 : m.kind, m.earns) });
      for (const c of m.cells) into.set(c, cell);
    }
    this.blow(step, seeds, new Set());
    for (const c of step.clears) {
      if (c.delay === 0 && into.has(c.cell)) c.into = into.get(c.cell);
    }
    return this.finish(step);
  }

  /** The walls, ivy, cakes, balloons, rivals and gift boxes right beside any of these cells. */
  private obstaclesBeside(cells: number[]): number[] {
    return this.grid.flatMap((p, cell) => (p && isFixed(p) && !isGap(p) && p.kind !== DOOR && !isDiary(p.kind) && cells.some((c) => adjacent(c, cell)) ? [cell] : []));
  }

  /** Two special pieces swapped together, or a disco ball swapped with anything. */
  private comboStep(a: number, b: number): Step {
    const step = this.emptyStep(1);
    const p = this.grid[b]!;
    const q = this.grid[a]!;
    const used = new Set([p.id, q.id]);
    const seeds: Hit[] = [{ cell: a, delay: 0 }, { cell: b, delay: 0 }];
    const pair = [p.special, q.special];

    if (p.special === 'ball' && q.special === 'ball') {
      this.fire(step, seeds, 'laser', b, 0, 0);
      const balls: [number, number] = [a, b];
      step.blasts[0].balls = balls;
      this.blow(step, seeds, used);
      // The big ball stays until its laser is done, whatever else hits it.
      for (const clear of step.clears) if (balls.includes(clear.cell)) clear.delay = LASER_END_MS;
      return this.finish(step);
    } else if (pair.includes('ball')) {
      const other = p.special === 'ball' ? q : p;
      const ballCell = p.special === 'ball' ? b : a;
      seeds.splice(0, 2, { cell: ballCell, delay: 0 });
      this.fire(step, seeds, 'ball', ballCell, 0, 0, other.kind);
      if (other.special !== 'none') {
        this.convert(step, seeds.filter((h) => h.beam), other.special);
        used.delete(other.id);
      }
    } else if (pair.every((s) => s === 'wings')) {
      this.fire(step, seeds, 'wings', b, 0, 0);
      for (let i = 1; i < 3; i++) this.fly(step, seeds, b, i * 90);
    } else if (pair.includes('wings')) {
      // The wings carry the other piece's power to where they land.
      const carried = p.special === 'wings' ? q.special : p.special;
      // A firework needs an item it can replace.
      this.fire(step, seeds, 'wings', b, 0, 0, -1, carried === 'firework');
      const cargo = p.special === 'wings' ? q : p;
      step.blasts[0].flyer = { kind: cargo.kind, special: carried };
      const landing = step.blasts[0].targets[0];
      if (landing !== undefined) {
        this.fire(step, seeds, carried, landing, FLY_MS, carried === 'firework' ? 1 : 0);
        // A delivered firework replaces the item it lands on, ready for its second explosion.
        if (carried === 'firework') step.created.push({ cell: landing, piece: { ...this.make(this.grid[landing]!.kind, 'firework'), primed: 1 } });
      }
    } else if (pair.every((s) => s === 'firework')) {
      this.fire(step, seeds, 'firework', b, 0, 2);
      this.prime(step, p, 0, 2);
    } else if (pair.includes('firework')) {
      this.volley(step, seeds, 'row', b);
      this.columnsAt = b;
    } else {
      this.fire(step, seeds, 'row', b, 0, 0);
      this.fire(step, seeds, 'col', b, 0, 0);
    }
    this.blow(step, seeds, used);
    return this.finish(step);
  }

  /** Each beam turns its item into a special piece as it lands. Once all of them have landed, everything they reached goes off in turn. */
  private convert(step: Step, beams: Hit[], special: Special) {
    const start = beams.at(-1)!.delay + HOLD_MS;
    const gap = Math.round(Math.min(SET_OFF_MS.each, SET_OFF_MS.total / beams.length));
    for (const [i, hit] of beams.entries()) {
      const piece = this.grid[hit.cell]!;
      if (piece.special === 'none' && !piece.layers && !carries(piece)) {
        piece.special = special === 'row' || special === 'col' ? (this.rng() < 0.5 ? 'row' : 'col') : special;
        step.transforms.push({ id: piece.id, cell: hit.cell, piece: { ...piece }, delay: hit.delay });
      }
      hit.delay = start + i * gap;
    }
  }

  /** Three lines at once, through this cell and either side of it. Fewer at the edge of the board. */
  private volley(step: Step, queue: Hit[], type: 'row' | 'col', cell: number) {
    const [row, col] = [rowOf(cell), colOf(cell)];
    const lines = type === 'row'
      ? [row - 1, row, row + 1].filter((r) => r >= 0 && r < ROWS).map((r) => cellAt(r, col))
      : [col - 1, col, col + 1].filter((c) => c >= 0 && c < COLS).map((c) => cellAt(row, c));
    for (const from of lines) {
      if (this.grid[from] && !isGap(this.grid[from])) queue.push({ cell: from, delay: 0 });
      this.fire(step, queue, type, from, 0, 0);
      step.blasts.at(-1)!.heavy = true;
    }
  }

  /** Clear every seed, setting off any special piece that gets hit. `used` pieces have gone off already. */
  private blow(step: Step, queue: Hit[], used: Set<number>) {
    for (const hit of queue) this.taken.add(hit.cell);
    const done = new Set<number>();
    const spared = new Set<number>();
    while (queue.length) {
      const next = queue.reduce((best, h, i) => (h.delay < queue[best].delay ? i : best), 0);
      const { cell, delay, opens, from, beam } = queue.splice(next, 1)[0];
      const piece = this.grid[cell];
      if (!piece || done.has(cell) || spared.has(cell)) continue;
      this.taken.add(cell);
      this.light(step, cell, delay);
      if (isBouquet(piece) || piece.kind === DOOR || (isDiary(piece.kind) && !opens)) continue;
      if (piece.layers) {
        if (piece.kind === CAKE) {
          this.slice(step, queue, cell, delay, done);
          spared.add(cell);
          continue;
        }
        // One hit a step, however many reach it.
        const type = heldBy(piece)!;
        const left = --piece.layers;
        step.breaks.push({ type, id: piece.id, cell, delay, left });
        if (!left) delete piece.gift;
        ((type === 'wall' || type === 'ivy' || type === 'balloon' || type === 'diary' || type === 'rival') && !left ? done : spared).add(cell);
        continue;
      }
      if (this.bubbles.delete(cell)) step.breaks.push({ type: 'bubble', cell, delay, left: 0 });
      if (piece.special === 'firework' && !used.has(piece.id)) {
        this.fire(step, queue, 'firework', cell, delay, 1);
        this.prime(step, piece, delay, 1);
      }
      if (step.primed.some((s) => s.id === piece.id)) {
        spared.add(cell);
        continue;
      }
      done.add(cell);
      step.clears.push({ id: piece.id, kind: piece.kind, cell, delay });
      for (const [near, p] of this.grid.entries()) if (p?.kind === coverOf(piece.kind) && isDiary(p.kind) && adjacent(near, cell)) queue.push({ cell: near, delay, opens: true });
      // An item cleared by a disco ball hits what is beside it, like a match does.
      if (beam) {
        for (const near of this.obstaclesBeside([cell])) queue.push({ cell: near, delay });
        for (const near of this.dark) if (adjacent(near, cell)) this.light(step, near, delay);
      }
      if (piece.clock !== undefined) step.breaks.push({ type: 'clock', id: piece.id, cell, delay, left: 0 });
      if (piece.potion !== undefined) step.breaks.push({ type: 'potion', id: piece.id, cell, delay, left: 0 });
      if (piece.partner) {
        step.breaks.push({ type: 'partner', id: piece.id, cell, delay, left: 0, ...(from === undefined ? {} : { from }) });
        const other = this.grid.findIndex((p, c) => c !== cell && p?.partner === piece.partner);
        if (other >= 0 && !done.has(other)) queue.push({ cell: other, delay: delay + DANCE_MS, from: cell });
      }
      if (piece.key) this.unlock(step, cell, delay + KEY_MS, done);
      if (piece.special === 'none' || used.has(piece.id)) continue;
      this.fire(step, queue, piece.special, cell, delay, 0);
    }
    for (const cell of done) this.grid[cell] = null;
    for (const blast of step.blasts) if (blast.beams) this.skipBeams(step, blast, blast.beams);
  }

  /** A disco ball sends no beam to an item that something else, such as an arrow it set off, has cleared by then. */
  private skipBeams(step: Step, blast: Step['blasts'][number], beams: number[]) {
    // Lighting a dark square leaves its item there, so that one still gets its beam.
    const gone = new Map([...step.clears, ...step.breaks.filter((b) => b.type !== 'dark')].map((hit) => [hit.cell, hit.delay]));
    const kept = blast.targets.map((cell, i) => ({ cell, at: beams[i] })).filter(({ cell, at }) => (gone.get(cell) ?? Infinity) > blast.delay + at);
    blast.targets = kept.map((k) => k.cell);
    blast.beams = kept.map((k) => k.at);
  }

  /** Open the set of doors nearest to where a key was picked up. */
  private unlock(step: Step, from: number, delay: number, done: Set<number>) {
    const far = (cell: number) => Math.abs(rowOf(cell) - rowOf(from)) + Math.abs(colOf(cell) - colOf(from));
    const nearest = (doors: number[]) => Math.min(...doors.map(far));
    const sets = setsOf(DOOR, this.grid.map((p, cell) => (p && !done.has(cell) ? p.kind : GAP)));
    if (!sets.length) return;
    for (const cell of sets.reduce((best, doors) => (nearest(doors) < nearest(best) ? doors : best))) {
      step.breaks.push({ type: 'door', id: this.grid[cell]!.id, cell, delay, left: 0 });
      done.add(cell);
    }
  }

  /** Take a slice of the cake at this cell. The last one clears it and sets off a blast that hits everything. */
  private slice(step: Step, queue: Hit[], cell: number, delay: number, done: Set<number>) {
    const cake = setsOf(CAKE, this.grid.map((p) => p?.kind ?? GAP)).find((cells) => cells.includes(cell))!;
    const left = this.grid[cell]!.layers! - 1;
    for (const c of cake) this.grid[c]!.layers = left;
    step.breaks.push({ type: 'cake', id: this.grid[cell]!.id, cell, delay, left, ...(left ? {} : { ids: cake.map((c) => this.grid[c]!.id) }) });
    if (left) return;
    for (const c of cake) done.add(c);
    this.fire(step, queue, 'all', cell, delay + BURST_MS, 0);
  }

  private light(step: Step, cell: number, delay: number) {
    if (this.dark.delete(cell)) step.breaks.push({ type: 'dark', cell, delay, left: 0 });
  }

  private prime(step: Step, piece: Piece, delay: number, reach: number) {
    piece.primed = reach;
    step.primed.push({ id: piece.id, delay });
  }

  /** Send wings to a plain item or an obstacle elsewhere on the board, and say where they will land. */
  private fly(step: Step, queue: Hit[], from: number, delay: number, loose = false): number | null {
    // A disco ball's beams still to land will hit the obstacles beside them, so wings would be wasted there.
    const beamed = new Set(this.obstaclesBeside(queue.flatMap((h) => (h.beam ? [h.cell] : []))));
    // Special pieces are left alone, so wings never use up something the player is saving.
    const free = this.grid.flatMap((p, c) => (p && p.special === 'none' && !isGap(p) && p.kind !== DOOR && !isDiary(p.kind) && !isBouquet(p) && !(loose && p.layers) && c !== from && !beamed.has(c) && !this.taken.has(c) && !queue.some((h) => h.cell === c) ? [c] : []));
    if (!free.length) return null;
    const useful = free.filter((c) => this.useful(c));
    const choice = useful.length ? useful : free;
    const cell = choice[Math.floor(this.rng() * choice.length)];
    this.taken.add(cell);
    queue.push({ cell, delay: delay + FLY_MS });
    step.blasts.push({ type: 'wings', cell: from, delay, reach: 0, targets: [cell], flyer: { kind: this.grid[from]!.kind, special: 'none' } });
    return cell;
  }

  private fire(step: Step, queue: Hit[], type: Special | 'all' | 'laser', cell: number, delay: number, reach: number, kind = -1, loose = false) {
    if (type === 'none') return;
    if (type === 'wings') {
      // The plus shape goes first, so the flight never aims at something already on its way out.
      const beside = this.grid.map((_, c) => c).filter((c) => this.grid[c] && !isGap(this.grid[c]) && adjacent(c, cell));
      for (const c of beside) {
        this.taken.add(c);
        queue.push({ cell: c, delay: delay + BURST_MS });
      }
      this.fly(step, queue, cell, delay, loose);
      return;
    }
    const row = rowOf(cell);
    const col = colOf(cell);
    const hits: Hit[] = [];
    let gap = 0;
    const every = this.grid.map((_, c) => c).filter((c) => c !== cell && this.grid[c] && !isGap(this.grid[c]));
    if (type === 'row') {
      for (const c of every) if (Math.abs(rowOf(c) - row) <= reach) hits.push({ cell: c, delay: delay + Math.abs(colOf(c) - col) * SWEEP_MS });
    } else if (type === 'col') {
      for (const c of every) if (Math.abs(colOf(c) - col) <= reach) hits.push({ cell: c, delay: delay + Math.abs(rowOf(c) - row) * SWEEP_MS });
    } else if (type === 'laser') {
      for (const [i, c] of LASER_PATH.entries()) if (every.includes(c)) hits.push({ cell: c, delay: delay + LASER_CHARGE_MS + i * LASER_STEP_MS });
    } else if (type === 'firework' || type === 'all') {
      for (const c of every) {
        const far = Math.max(Math.abs(rowOf(c) - row), Math.abs(colOf(c) - col));
        if (type === 'all' || far <= reach) hits.push({ cell: c, delay: delay + far * BURST_MS });
      }
    } else {
      const target = kind >= 0 ? kind : this.commonestKind();
      // Clockwise from the top, like light turning round the room.
      const angle = (c: number) => (Math.atan2(colOf(c) - col, row - rowOf(c)) + Math.PI * 2) % (Math.PI * 2);
      const lit = every.filter((c) => this.grid[c]!.kind === target).sort((a, b) => angle(a) - angle(b));
      gap = Math.round(Math.min(BEAM_GAP_MS.most, Math.max(BEAM_GAP_MS.least, BEAMS_MS / lit.length)));
      for (const [i, c] of lit.entries()) hits.push({ cell: c, delay: delay + BEAM_MS + i * gap, beam: true });
    }
    queue.push(...hits);
    step.blasts.push({ type, cell, delay, reach, targets: hits.map((h) => h.cell), ...(type === 'ball' ? { beams: hits.map((_, i) => i * gap) } : {}) });
  }

  private commonestKind(): number {
    const count = KINDS.map((_, k) => this.grid.filter((p) => p?.kind === k).length);
    return count.indexOf(Math.max(...count));
  }

  /** Pick the new items again if they leave a section with no moves, so it seldom has to be shuffled. Nobody has seen them yet. */
  private easeIn(step: Step) {
    const fresh = new Set(step.spawns.flatMap(({ piece }) => (piece.special === 'none' ? [piece] : [])));
    if (!fresh.size || findMatches(this.grid).length) return;
    for (const section of this.stuck()) {
      const pieces = section.map((cell) => this.grid[cell]!).filter((p) => fresh.has(p));
      if (!pieces.length) continue;
      const first = pieces.map((p) => p.kind);
      const movesHere = () => this.moves().filter((m) => section.includes(m.a)).length;
      let tries = 0;
      do {
        for (const p of pieces) p.kind = this.make().kind;
        // A few moves are better than one, if they can be had.
      } while (++tries < EASE_TRIES && (findMatches(this.grid).length || movesHere() < (tries < EASE_TRIES / 2 ? 3 : 1)));
      if (tries === EASE_TRIES) for (const [i, p] of pieces.entries()) p.kind = first[i];
    }
  }

  /** Place new special pieces, let everything fall, and top up the board. */
  private finish(step: Step): Step {
    for (const { cell, piece } of step.created) this.grid[cell] = piece;
    for (const route of this.routes) {
      const ways = this.ways(route);
      const crossed = (from: number, to: number) => ways.filter((w) => from <= w && w < to).length;
      // Walls, ivy, doors, cakes, balloons, diaries, rivals and gift boxes stay put, so everything else moves between the squares they leave open.
      const open = route.filter((c) => !this.grid[c] || !isFixed(this.grid[c])).reverse();
      let filled = 0;
      for (const from of open) {
        const piece = this.grid[from];
        if (!piece) continue;
        const to = open[filled++];
        if (to === from) continue;
        this.grid[to] = piece;
        this.grid[from] = null;
        step.falls.push({ id: piece.id, from, to });
        step.sent += crossed(route.indexOf(from), route.indexOf(to));
      }
      open.slice(filled).forEach((to, i) => {
        const golden = i === 0 && this.golden.find((g) => g.cell === route[0] && !g.left);
        const piece = golden ? this.make(undefined, GOLDEN[Math.floor(this.rng() * GOLDEN.length)]) : this.make();
        if (golden) {
          golden.left = GOLD_EVERY;
          this.spent.add(golden.cell);
          step.gifts.push(golden.cell);
        }
        this.grid[to] = piece;
        // New items queue up above the board.
        step.spawns.push({ piece, to, drop: route.indexOf(to) + 1 + i });
        step.sent += crossed(-1, route.indexOf(to));
      });
    }
    this.easeIn(step);
    const bonus = step.created.reduce((sum, c) => sum + CREATE_BONUS[c.piece.special], 0);
    step.points = ((step.clears.length + step.breaks.length) * POINTS_PER_PIECE + step.delivered.length * POINTS_PER_BOUQUET + bonus) * step.chain;
    return step;
  }
}

interface Hit {
  cell: number;
  delay: number;
  /** This hit can open a diary: its item was cleared beside it, or a power-up picked it. */
  opens?: boolean;
  /** Where the dance partner was that this hit comes from. */
  from?: number;
  /** A disco ball's beam. The item it clears also hits the obstacles beside it. */
  beam?: boolean;
}
