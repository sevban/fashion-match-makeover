import 'pixi.js/unsafe-eval'; // Shaders without eval, so strict page security policies allow the game.
import { Application, Container, FillGradient, Graphics, GraphicsPath, Sprite, type FillInput, type Texture } from 'pixi.js';
import { LASER_CHARGE_MS, sectionsAround, setsOf, type Board } from '../core/board';
import { BIG_COMBO, COMBO_LEVELS, HUGE_COMBO, comboLevel, comboWord } from '../core/combo';
import { CAKE, COLS, ROWS, adjacent, cellAt, colOf, heldBy, isBouquet, isFixed, isGap, rowOf, type Blast, type Break, type Piece, type Special, type Step, type Turn } from '../core/types';
import { DOME_FOOT, FLOW_COLORS, GOLD, ITEM_SCALE, PARTNER_COLORS, PORTAL_COLORS, TEXTURE_UNITS, beltTexture, cakeTexture, clockTexture, colorOf, darkTexture, doorstepTexture, goldenTexture, hubTexture, iceTexture, partnerTexture, portalFlowTexture, portalTexture, potionTexture, bubbleTexture, textureFor, wheelTexture } from './art';
import { DiscoBall } from './discoBall';
import { CUPID_CUES } from './cupid';
import { BALL_MERGE_MS, BIG_BALL, Effects, KISS_MS, KISS_SMACK_MS, middleOf } from './effects';
import { t, type Words } from '../lang';
import { dropUnpainted } from './glassText';
import { STAR_GAP, orderEndings, starsAt, type Ending } from './finale';
import { handTexture } from './art';
import { CELL, centerX, centerY } from './grid';
import { outline, pinched } from './panels';
import { along } from './route';
import { isOver, shove, wavesOf, type Wave } from './shockwave';
import { SMACK_MS, Sounds, blastCues, makesSpecial, patter, type Cue } from './sound';
import { LANDED, Tweens, backOut, easeInOut, fall } from './tween';

const PAD = 14;
const SPAN = COLS * CELL + PAD * 2;
/** Room above the board for golden portals, which stand on its top edge. */
const DOME_ROOM = 82;
/** How far the foot of a golden portal reaches into its square. It hides the rim, and new items come out from behind it. */
const DOME_LIP = 2;
/** Whether a level needs room above the board. */
const domed = (board: Board) => board.golden.some(({ cell }) => rowOf(cell) === 0);
/** How tall a board is for its width. */
export const tallness = (board: Board) => (SPAN + (domed(board) ? DOME_ROOM : 0)) / SPAN;
/** Pieces are drawn inside the cell with a small gap round them. */
const PIECE_SCALE = ((CELL * 0.9) / 100) * (TEXTURE_UNITS / 240);
const PORTAL_SCALE = (CELL / 100) * (TEXTURE_UNITS / 240);
/** The lines of energy in each portal's square, and how long one takes to cross it. */
const FLOW_LINES = 3;
const FLOW_MS = 2400;
/** How strong the lines are behind the item, and over it, where they only just show. */
const FLOW_BEHIND = 1;
const FLOW_OVER = 0.3;
/** Over four squares, from a texture twice as wide. */
const CAKE_SCALE = ((CELL * 1.94) / 100) * (TEXTURE_UNITS / 480);
/** The ball in the disco ball's icon, without its cap, in board units. */
const BALL_RADIUS = PIECE_SCALE * ITEM_SCALE * 91;
/** How fast the big ball turns, in radians a millisecond. Much faster, and its tiles would seem to flicker or stand still. */
const BALL_SPIN = 0.004;
/** Hides a whole piece, and leaves room for the ring round a chosen square. */
const COVER_SCALE = ((CELL * 0.92) / 100) * (TEXTURE_UNITS / 240);
const BUBBLE_SCALE = ((CELL - 2) / 100) * (TEXTURE_UNITS / 240);
/** About two thirds as wide as the item, from a texture half as wide, and how far from its middle. */
const BADGE_SCALE = PIECE_SCALE * 1.44;
const BADGE_AT = CELL * 0.17;
/** The width of a wheel's hub, in squares. */
const HUB_SIZE = 0.64;
/** The width of the countdown on a moving portal, in squares. */
const TIMER_SIZE = 0.42;
/** Bubbles and the dark move less than the pieces in them. */
const FLOOR_GIVE = 0.4;
/** How far the glass of a section runs past its squares into a gap, and where two sections meet at a corner. */
const GAP_RIM = 10;
const PINCHED_RIM = 2;
/** Smooth glass, a little lighter at the top. The page shows through it. */
const PLUM = new FillGradient({ end: { x: 0, y: 1 }, colorStops: [{ offset: 0, color: 'rgb(104 26 100 / .6)' }, { offset: 1, color: 'rgb(84 14 78 / .66)' }] });
/** Glass catches the light along its rim, most of all at the top. */
const light = (top: number, middle: number, bottom: number) =>
  new FillGradient({ end: { x: 0, y: 1 }, colorStops: [[0, top], [0.12, middle], [0.75, middle], [1, bottom]].map(([offset, alpha]) => ({ offset, color: `rgb(255 255 255 / ${alpha})` })) });
/** The shadow falls only outside the panels, because it would darken the glass. `#ring` shows where the keyboard is. */
const SHADE = `<filter id="shade" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="15"/><feOffset dy="16"/><feComposite in2="SourceAlpha" operator="out" result="soft"/><feFlood flood-color="rgb(150 20 90)" flood-opacity=".5"/><feComposite in2="soft" operator="in"/></filter>
<filter id="ring" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="11"/><feComposite in2="SourceAlpha" operator="out" result="edge"/><feFlood class="ring"/><feComposite in2="edge" operator="in"/></filter>
<path fill-rule="evenodd"/>`;
const RIM_GLOW = light(0.32, 0.06, 0.12);
const RIM_LIGHT = light(1, 0.5, 0.75);
/** How long a piece of a new board takes to fall and settle. */
const DROP_MS = 782;
/** How long an item takes to turn into a special piece. */
const TURN_MS = 220;
/** How much later each row, from the bottom, and each column, from the left, starts to fall. */
const ROW_WAIT_MS = 60;
const COL_WAIT_MS = 34;
/** Refills come after every match, so they land more quietly than a new board. */
const REFILL_VOLUME = 0.75;
const HINT_AFTER_MS = 7000;
/** In a lesson: how dark the rest of the board gets, how long that takes, and how long the hand takes to show the move once. */
const VEIL = 'rgb(38 4 40 / .72)';
const VEIL_MS = 90;
const SHOW_SWAP_MS = 1900;
const SHOW_TAP_MS = 1000;
const SKIP_AFTER_MS = 500;
const BREAK_COLORS = { bubble: 0xc9efff, lock: 0xffc21f, wall: 0xb8b5ca, gift: 0xff5fae, ivy: 0x45c463, dark: 0xffe27a, door: 0xffc21f, cake: 0xffb3d1, balloon: 0xf0479a, clock: 0x5fd8e6, diary: 0xb27aff, partner: 0xff7ab8, potion: 0xff8fd0, rival: 0x8a6bd8 };
const HELD = {
  wall: 'Match beside a wall to knock it down.',
  ivy: 'Match beside ivy to clear it, or it spreads.',
  door: 'Clear the item that carries a key to open this door.',
  balloon: 'Match beside a balloon to pop it.',
  diary: 'Clear the item on the cover, beside the diary, to open it.',
  cake: 'Match beside the cake to take a slice.',
  rival: 'Match beside the rival three times to send them home.',
  gift: 'Match beside a gift box to unwrap it.',
  lock: 'Match this item where it is to open its lock.',
} satisfies Record<string, Words>;

interface Node {
  sprite: Sprite;
  piece: Piece;
  /** Multiplies the resting size. */
  scale: number;
  /** A firework about to explode again. It trembles until then. */
  primed: boolean;
  /** The big ball that two disco balls turned into, in place of the sprite. */
  big?: DiscoBall;
  /** Its alarm clock, love potion or dance partner's badge, over the corner of the item. */
  badge?: Sprite;
}

/** Power-ups that act on the board. */
export type Tool = 'kiss' | 'switch' | 'mixtape';
/** What can wait for the player to pick a spot: a power-up, or a special piece to put there in the level for testing. */
export type Aim = 'kiss' | 'switch' | Exclude<Special, 'none'>;

/** One step of a lesson: the squares to look at, and the only move the board takes. It is two squares to swap, one to tap, or none. */
export interface Guide {
  look: number[];
  move: number[];
}

interface Callbacks {
  /** A move was accepted. Its steps are about to be played. `tool` is the power-up that made it, if any. */
  onTurn: (turn: Turn, tool: Tool | null) => void;
  onStep: (step: Step) => void;
  onSettled: () => void;
  /** A special piece was put where the player chose. */
  onPut: () => void;
  onMessage: (text: string) => void;
}

export class BoardView {
  readonly app = new Application();
  readonly sounds = new Sounds();
  private world = new Container();
  /** Over the items, which show through. */
  private bubbles = new Container();
  private pieces = new Container();
  /** Above the pieces, which drop past behind them. */
  private fixed = new Container();
  /** The glass under the pieces, with a panel for each section, and the light along its rim. */
  private tray = new Graphics();
  private rim = new Graphics();
  /** The shadow of the panels on the page, in the shape of the board. */
  private shade = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  /** Keeps items inside the board, and out of sight as they drop past a gap. */
  private mask = new Graphics();
  private belts = new Container();
  /** The part of each wheel that turns, and its hub, in the order of the board's wheels. */
  private wheels: { disc: Sprite; hub: Sprite }[] = [];
  private glows = new Container();
  /** The ways in, at the foot of their squares. Pieces stand in front of them, and shrink into them. */
  private entrances = new Container();
  /** Over the pieces, which drop out from behind the ways out. */
  private portals = new Container();
  /** The countdowns on moving portals, over every portal so that none can hide a number. */
  private counts = new Container();
  private golden = new Map<number, { sprite: Sprite; hop: number }>();
  /** Room above the board, in board units. */
  private head = 0;
  /** Everything that belongs to the portals where they are now. Moving ones take it all along. */
  private gates: Container[] = [];
  /** The lines of energy that run into each way in and out of each way out. */
  private flows: { end: 'in' | 'out'; lines: Sprite[]; strength: number }[] = [];
  /** Faint portals where the moving ones go next, and the numbers that count down to it. */
  private ghosts: Sprite[] = [];
  private timers: Sprite[] = [];
  /** The routes items fall along in the step being played. */
  private routes: number[][] = [];
  private cursor = new Graphics();
  private nodes = new Map<number, Node>();
  /** Cleared pieces that are still shrinking away. */
  private leaving = new Set<Node>();
  /** The faint grid that the pieces sit on. */
  private lines = new Graphics();
  /** Blasts still pushing on the pieces around them. */
  private waves: Wave[] = [];
  /** The bubble on each square that has one. */
  private films = new Map<number, Sprite>();
  /** Covers over the dark squares. Items move about underneath. */
  private unlit = new Map<number, Sprite>();
  private covers = new Container();
  /** Over the covers, so clocks and badges can be read in the dark. */
  private badges = new Container();
  /** One picture for each cake, and the pieces that are its quarters. */
  private cakes: { ids: number[]; sprite: Sprite }[] = [];
  private tweens!: Tweens;
  private effects!: Effects;
  private board!: Board;
  private busy = false;
  private locked = false;
  /** A power-up waiting for the player to choose where it goes. */
  private tool: Tool | null = null;
  /** A special piece waiting in the same way. */
  private putting: Special | null = null;
  /** The step of a lesson that the player is at. */
  private guided: Guide | null = null;
  private guidedAt = 0;
  /** Dims everything that a lesson isn't about, and the hand that shows the move. */
  private veil = new Graphics();
  private hand!: Sprite;
  private waiting: (() => void)[] = [];
  private selected: number | null = null;
  private press: { cell: number; x: number; y: number; wasSelected: boolean } | null = null;
  private focus: number | null = null;
  private hint: [number, number] | null = null;
  private idle = 0;
  /** The next message for each size of combo, picked early so that it can be painted ahead of time. */
  private words = Array.from({ length: COMBO_LEVELS }, (_, level) => comboWord(level));
  private clock = 0;
  private motion = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private host: HTMLElement, private on: Callbacks) {}

  async start() {
    await this.app.init({
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 3),
      preference: 'webgl',
    });
    this.shade.setAttribute('aria-hidden', 'true');
    this.shade.innerHTML = SHADE;
    this.host.append(this.shade, this.app.canvas);
    this.tweens = new Tweens(this.app.ticker);
    this.effects = new Effects(this.app.ticker, this.tweens, () => this.motion.matches);
    this.effects.onMessage = (word) => this.sounds.say(word);
    this.orderWords();

    this.hand = new Sprite({ texture: handTexture(), scale: PIECE_SCALE, alpha: 0 });
    // The fingertip, with the bleed round the drawing.
    this.hand.anchor.set((34 + 10) / TEXTURE_UNITS, (8 + 10) / TEXTURE_UNITS);
    this.veil.alpha = 0;
    const items = new Container();
    items.addChild(this.pieces, this.covers, this.badges);
    items.mask = this.mask;
    this.world.addChild(this.tray, this.lines, this.rim, this.belts, this.glows, this.mask, this.cursor, this.entrances, items, this.bubbles, this.portals, this.counts, this.fixed, this.veil, this.effects.layer, this.hand);
    this.app.stage.addChild(this.world);

    new ResizeObserver(() => this.resize()).observe(this.host);
    this.resize();
    this.app.ticker.add((t) => this.frame(t.deltaMS));
    this.listen();
  }

  /** Show a board. Its pieces drop in from above after `onReady`, which can take its time to bring the board into view. */
  async show(board: Board, onReady: () => Promise<void>) {
    await this.whenIdle();
    this.busy = true;
    this.locked = false;
    this.effects.clearFinale();
    this.guide(null);
    this.board = board;
    this.aim(null);
    for (const node of this.nodes.values()) node.sprite.destroy();
    this.nodes.clear();
    for (const sprite of this.films.values()) sprite.destroy();
    this.films.clear();
    for (const cell of board.bubbles) {
      const sprite = new Sprite({ texture: bubbleTexture(), anchor: 0.5, scale: BUBBLE_SCALE });
      sprite.position.set(centerX(cell), centerY(cell));
      this.bubbles.addChild(sprite);
      this.films.set(cell, sprite);
    }
    for (const sprite of this.unlit.values()) sprite.destroy();
    this.unlit.clear();
    for (const cell of board.dark) {
      const sprite = new Sprite({ texture: darkTexture(), anchor: 0.5, scale: COVER_SCALE });
      sprite.position.set(centerX(cell), centerY(cell));
      this.covers.addChild(sprite);
      this.unlit.set(cell, sprite);
    }
    for (const { sprite } of this.cakes) sprite.destroy();
    this.cakes = setsOf(CAKE, board.grid.map((p) => p!.kind)).map((cells) => {
      const sprite = new Sprite({ texture: cakeTexture(board.grid[cells[0]]!.layers!), anchor: 0.5, scale: CAKE_SCALE });
      const middle = (at: (cell: number) => number) => cells.reduce((sum, cell) => sum + at(cell), 0) / cells.length;
      sprite.position.set(middle(centerX), middle(centerY));
      this.fixed.addChild(sprite);
      return { ids: cells.map((cell) => board.grid[cell]!.id), sprite };
    });
    this.head = domed(board) ? DOME_ROOM : 0;
    this.resize();
    this.cut();
    for (const layer of [this.belts, this.glows, this.entrances, this.portals, this.counts]) for (const sprite of layer.removeChildren()) sprite.destroy({ children: true });
    this.ghosts = [];
    this.drawPortals();
    for (const cell of board.ice) {
      const sprite = new Sprite({ texture: iceTexture(), anchor: 0.5, scale: PORTAL_SCALE });
      sprite.position.set(centerX(cell), centerY(cell));
      this.belts.addChild(sprite);
    }
    this.wheels = board.wheels.map(({ corner, size }) => {
      const tile = new Sprite({ texture: wheelTexture('tile'), anchor: 0.5, scale: PORTAL_SCALE * size });
      const disc = new Sprite({ texture: wheelTexture('disc'), anchor: 0.5, scale: ((PORTAL_SCALE * size) / 2) * 0.93 });
      const hub = new Sprite({ texture: hubTexture(board.wheelIn), anchor: 0.5, scale: PORTAL_SCALE * HUB_SIZE * 2 });
      for (const [sprite, layer] of [[tile, this.belts], [disc, this.belts], [hub, this.portals]] as const) {
        sprite.position.set((colOf(corner) + size / 2) * CELL, (rowOf(corner) + size / 2) * CELL);
        layer.addChild(sprite);
      }
      return { disc, hub };
    });
    for (const [cell, turns] of board.beltTurns) {
      const sprite = new Sprite({ texture: beltTexture(), anchor: 0.5, scale: PORTAL_SCALE, rotation: (turns * Math.PI) / 2 });
      sprite.position.set(centerX(cell), centerY(cell));
      this.belts.addChild(sprite);
    }
    this.golden.clear();
    for (const { cell, left } of board.golden) {
      const sprite = new Sprite({ texture: goldenTexture(left), anchor: { x: 0.5, y: (DOME_FOOT + 10) / TEXTURE_UNITS }, scale: PORTAL_SCALE });
      sprite.position.set(centerX(cell), rowOf(cell) * CELL + DOME_LIP);
      this.portals.addChild(sprite);
      this.golden.set(cell, { sprite, hop: 0 });
    }
    const falling = board.grid.flatMap((piece, cell) => {
      if (isGap(piece!)) return [];
      const node = this.add(piece!, cell);
      if (this.motion.matches || isFixed(piece!)) return [];
      node.sprite.y = centerY(cell) - ROWS * CELL - 80;
      return [{ node, cell }];
    });
    await onReady();
    const landings: number[] = [];
    const drops = falling.map(({ node, cell }) => {
      const y = centerY(cell);
      const wait = (ROWS - rowOf(cell)) * ROW_WAIT_MS + colOf(cell) * COL_WAIT_MS;
      landings.push(wait + DROP_MS * LANDED);
      return this.tweens.to(DROP_MS, (t) => (node.sprite.y = y - (ROWS * CELL + 80) * (1 - t)), { ease: fall, wait });
    });
    // Timed with the pieces' own clock, so the sounds stay with them even when a frame is slow.
    if (landings.length) void this.tweens.after(Math.min(...landings) - DROP_MS * LANDED).then(() => this.sounds.fall(DROP_MS * LANDED));
    for (const [i, at] of patter(landings).entries()) void this.tweens.after(at).then(() => this.sounds.land(i));
    await Promise.all(drops);
    this.free();
  }

  /** The layer for the rims at one end of the portals. */
  private rims(end: 'in' | 'out') {
    return end === 'in' ? this.entrances : this.portals;
  }

  /** Draw the portals where they are now, and what goes with them. */
  private drawPortals() {
    const { board } = this;
    this.routes = board.routes;
    this.gates = [];
    this.flows = [];
    this.timers = [];
    const put = (texture: Texture, cell: number, layer: Container, scale = PORTAL_SCALE, dy = 0) => {
      const sprite = new Sprite({ texture, anchor: 0.5, scale });
      sprite.position.set(centerX(cell), centerY(cell) + dy);
      layer.addChild(sprite);
      this.gates.push(sprite);
      return sprite;
    };
    for (const [pair, portal] of board.portals.entries()) {
      for (const [end, cell] of [['in', portal.from], ['out', portal.to]] as const) {
        for (const [part, layer] of [['glow', this.glows], ['rim', this.rims(end)]] as const) put(portalTexture(pair, end, part), cell, layer);
        // In a container of their own, so that a portal can close while they run.
        for (const [layer, strength] of [[this.glows, FLOW_BEHIND], [this.portals, FLOW_OVER]] as const) {
          const flow = new Container();
          flow.position.set(centerX(cell), centerY(cell));
          const lines = Array.from({ length: FLOW_LINES }, () => new Sprite({ texture: portalFlowTexture(), anchor: 0.5, tint: FLOW_COLORS[pair], blendMode: 'add' }));
          flow.addChild(...lines);
          layer.addChild(flow);
          this.gates.push(flow);
          this.flows.push({ end, lines, strength });
        }
      }
      if (board.stops.length > 1) this.timers.push(put(hubTexture(board.jumpIn), portal.from, this.counts, PORTAL_SCALE * TIMER_SIZE * 2, CELL * 0.35));
    }
    if (board.grid.some((p) => isBouquet(p!))) for (const route of board.routes) put(doorstepTexture(), route.at(-1)!, this.portals);
    this.drawGhosts();
  }

  /** Energy sinks into the ways in and pours out of the ways out, which shows the way items go. It is brightest at the ring. */
  private flow() {
    for (const { end, lines, strength } of this.flows) {
      for (const [i, line] of lines.entries()) {
        const t = ((this.motion.matches ? 0 : this.clock) / FLOW_MS + (i + 0.5) / FLOW_LINES) % 1;
        /** From 0 at the far side of the square to 1 at the ring. */
        const near = end === 'in' ? t : 1 - t;
        line.y = CELL * (-0.36 + 0.72 * t);
        line.scale.set(PORTAL_SCALE * (1 - 0.14 * near), PORTAL_SCALE);
        line.alpha = strength * Math.min(1, near / 0.6) * Math.min(1, (1 - near) / 0.15);
      }
    }
  }

  /** On the last move before the portals change places, show where they are going. */
  private drawGhosts() {
    for (const sprite of this.ghosts.splice(0)) sprite.destroy();
    const { stops, jumpIn, nextStop } = this.board;
    if (stops.length < 2 || jumpIn > 1) return;
    for (const [pair, { from, to }] of stops[nextStop].portals.entries()) {
      for (const [end, cell] of [['in', from], ['out', to]] as const) {
        const sprite = new Sprite({ texture: portalTexture(pair, end, 'rim'), anchor: 0.5, scale: PORTAL_SCALE, alpha: 0.65 });
        sprite.position.set(centerX(cell), centerY(cell));
        this.rims(end).addChild(sprite);
        this.ghosts.push(sprite);
      }
    }
  }

  /** The portals close, and open again in their next places. */
  private async jump() {
    this.sounds.portal();
    const squeeze = (sprites: Container[], from: number, to: number) => {
      const wide = sprites.map((s) => s.scale.x);
      return this.tweens.to(220, (t) => {
        for (const [i, s] of sprites.entries()) {
          s.scale.x = wide[i] * Math.max(0.001, from + (to - from) * t);
          s.alpha = from + (to - from) * t;
        }
      }, { ease: easeInOut });
    };
    const old = this.gates;
    await squeeze(old, 1, 0);
    for (const sprite of old) sprite.destroy({ children: true });
    this.drawPortals();
    for (const [pair, { from, to }] of this.board.portals.entries()) for (const cell of [from, to]) this.effects.burst(cell, PORTAL_COLORS[pair], 6);
    await squeeze(this.gates, 0, 1);
  }

  /** Cut the board into the shape of the level: a panel of glass for each section, with the page showing between them. */
  private cut() {
    for (const layer of [this.tray, this.rim, this.lines, this.mask]) layer.clear();
    const gaps = new Set(this.board.grid.flatMap((p, cell) => (isGap(p!) ? [cell] : [])));
    const gap = pinched(gaps) ? PINCHED_RIM : GAP_RIM;
    const shapes: string[] = [];
    for (const section of this.board.sections) {
      const loops = outline(section, { edge: PAD, gap });
      shapes.push(...loops);
      const fill = (on: Graphics, [round, ...inside]: string[], style: FillInput) => {
        on.path(new GraphicsPath(round)).fill(style);
        for (const loop of inside) on.path(new GraphicsPath(loop)).cut();
      };
      fill(this.tray, loops, PLUM);
      fill(this.mask, outline(section, { edge: PAD / 2, gap: gap / 2 }), 0xffffff);
      for (const loop of loops) {
        this.rim.path(new GraphicsPath(loop)).stroke({ width: 9, alignment: 1, fill: RIM_GLOW });
        this.rim.path(new GraphicsPath(loop)).stroke({ width: 4, alignment: 1, fill: RIM_LIGHT });
      }
    }
    this.shade.querySelector('path')!.setAttribute('d', shapes.join(''));
    this.host.classList.toggle('split', gaps.size > 0 || this.head > 0);
    // A line runs only between two squares, never along the edge of a panel.
    for (const cell of this.board.grid.keys()) {
      const [x, y] = [centerX(cell) + CELL / 2, centerY(cell) + CELL / 2];
      const joined = (dRow: number, dCol: number) => {
        const near = this.neighbour(cell, dRow, dCol);
        return !gaps.has(cell) && near !== null && !gaps.has(near);
      };
      if (joined(0, 1)) this.lines.moveTo(x, y - CELL).lineTo(x, y);
      if (joined(1, 0)) this.lines.moveTo(x - CELL, y).lineTo(x, y);
    }
    this.lines.stroke({ width: 2.5, color: 0xffffff, alpha: 0.14 });
  }

  /** Stops drawing while the board is out of sight. */
  sleep() {
    this.app.stop();
  }

  wakeUp() {
    this.app.start();
  }

  /** Resolves once nothing is moving. */
  async whenIdle() {
    while (this.busy) await new Promise<void>((done) => this.waiting.push(done));
  }

  /** Ignore input, for example once the level has ended. */
  lock() {
    this.locked = true;
    this.aim(null);
  }

  unlock() {
    this.locked = false;
  }

  /** Use a power-up on whatever the player picks next, or turn that into a special piece. Null puts it away. */
  aim(at: Aim | null) {
    this.tool = at === 'kiss' || at === 'switch' ? at : null;
    this.putting = at === 'kiss' || at === 'switch' ? null : at;
    this.select(null);
    this.wake();
  }

  /** Leads the player through a step of a lesson. Null gives the board back. */
  guide(step: Guide | null) {
    this.guided = step;
    this.select(null);
    this.wake();
    this.guidedAt = this.clock;
    if (!step?.look.length) return;
    this.veil.clear();
    const lit = new Set(step.look);
    const groups = sectionsAround(new Set([...this.board.grid.keys()].filter((cell) => !lit.has(cell)))).map((cells) => ({ first: cells[0], loops: outline(cells, { edge: 3, gap: 0 }) }));
    const gap = this.board.sections.length > 1 ? PINCHED_RIM : GAP_RIM;
    for (const section of this.board.sections) {
      const [round, ...inside] = outline(section, { edge: PAD, gap });
      this.veil.path(new GraphicsPath(round)).fill(VEIL);
      const holes = groups.filter(({ first }) => section.includes(first)).map(({ loops }) => loops[0]);
      for (const loop of [...inside, ...holes]) this.veil.path(new GraphicsPath(loop)).cut();
    }
    for (const { loops } of groups) {
      // Squares in the middle of a ring of bright ones are dim too.
      for (const loop of loops.slice(1)) this.veil.path(new GraphicsPath(loop)).fill(VEIL);
      for (const loop of loops) this.veil.path(new GraphicsPath(loop)).stroke({ width: 5, color: GOLD });
    }
  }

  /** The move a lesson asks for, if this is it. A swap counts from either side, unless the item has to be pushed along ice. */
  private asked(a: number, b?: number): number[] | null {
    const [from, to] = this.guided!.move;
    if (from === undefined || (b === undefined) !== (to === undefined)) return null;
    if (a === from && b === to) return [from, to];
    return a === to && b === from && this.board.slide(from, to).path.length === 2 ? [from, to] : null;
  }

  async shuffle() {
    if (this.busy || this.locked) return;
    this.busy = true;
    this.select(null);
    this.wake();
    await this.finishTurn(this.board.shuffle(), 0, 'mixtape');
  }

  private free() {
    this.busy = false;
    for (const done of this.waiting.splice(0)) done();
  }

  private showHint() {
    if (this.busy || this.locked || this.guided) return;
    const move = this.board.hint();
    if (!move) return;
    // On ice, the item to push and the square it would reach.
    const { path } = this.board.slide(move.a, move.b);
    this.hint = [move.a, path.at(-1)!];
    if (path.length > 2) this.on.onMessage(t('Push it along the ice.'));
  }

  // Input ------------------------------------------------------------------

  private listen() {
    const canvas = this.app.canvas;
    canvas.style.touchAction = 'none';
    const at = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      const unit = SPAN / box.width;
      return { x: (e.clientX - box.left) * unit - PAD, y: (e.clientY - box.top) * unit - PAD - this.head };
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (this.busy || this.locked || !e.isPrimary) return;
      const { x, y } = at(e);
      const [row, col] = [Math.floor(y / CELL), Math.floor(x / CELL)];
      if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return;
      const cell = cellAt(row, col);
      if (this.guided && !this.guided.move.includes(cell)) return;
      this.wake();
      this.focus = null;
      if (this.tool === 'kiss') {
        void this.hammer(cell);
        return;
      }
      if (this.putting) {
        this.put(cell, this.putting);
        return;
      }
      if (this.refuse(cell)) return;
      // Pressing a special piece never completes a swap, because a tap has to set it off.
      if (this.selected !== null && adjacent(this.selected, cell) && !this.tapsOff(cell)) {
        void this.trySwap(this.selected, cell);
        return;
      }
      this.press = { cell, x, y, wasSelected: this.selected === cell };
      this.select(cell);
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.press || this.busy) return;
      const { x, y } = at(e);
      const [dx, dy] = [x - this.press.x, y - this.press.y];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < CELL * 0.38) return;
      const from = this.press.cell;
      this.press = null;
      const to = Math.abs(dx) > Math.abs(dy) ? this.neighbour(from, 0, Math.sign(dx)) : this.neighbour(from, Math.sign(dy), 0);
      if (to !== null) void this.trySwap(from, to);
      else this.select(null);
    });
    canvas.addEventListener('pointerup', () => {
      const press = this.press;
      this.press = null;
      if (!press || this.busy) return;
      if (this.tapsOff(press.cell)) void this.setOff(press.cell);
      else if (press.wasSelected) this.select(null);
    });
    canvas.addEventListener('pointercancel', () => (this.press = null));

    const arrows: Record<string, [number, number]> = {
      ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
    };
    this.host.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const arrow = arrows[e.key];
      if (!arrow && !['Enter', ' ', 'Escape'].includes(e.key)) return;
      e.preventDefault();
      if (this.busy || this.locked) return;
      this.wake();
      if (e.key === 'Escape') return this.select(null);
      if (this.focus === null) {
        this.focus = this.selected ?? this.guided?.move[0] ?? cellAt(3, 3);
        return;
      }
      if (!arrow) {
        if (this.tool === 'kiss') void this.hammer(this.focus);
        else if (this.putting) this.put(this.focus, this.putting);
        else if (this.refuse(this.focus)) return;
        else if (this.selected !== this.focus) this.select(this.focus);
        else if (this.tapsOff(this.focus)) void this.setOff(this.focus);
        else this.select(null);
        return;
      }
      const to = this.neighbour(this.focus, ...arrow);
      if (to === null) return;
      if (this.selected !== null) void this.trySwap(this.selected, to);
      this.focus = to;
    });
    this.host.addEventListener('blur', () => (this.focus = null));
  }

  private neighbour(cell: number, dRow: number, dCol: number): number | null {
    const [row, col] = [rowOf(cell) + dRow, colOf(cell) + dCol];
    return row < 0 || row >= ROWS || col < 0 || col >= COLS ? null : cellAt(row, col);
  }

  private select(cell: number | null) {
    this.selected = cell;
  }

  /** Whether tapping this cell sets it off. */
  private tapsOff(cell: number) {
    return this.tool !== 'switch' && this.board.grid[cell]!.special !== 'none';
  }

  /** Walls, ivy, doors, cakes, balloons, diaries, rivals, gift boxes and locked items can't be moved. Says why, and gives the piece a nudge. */
  private refuse(cell: number): boolean {
    const piece = this.board.grid[cell]!;
    const held = heldBy(piece);
    if (!held && !isGap(piece)) return false;
    this.select(null);
    if (!held) return true;
    this.on.onMessage(t(HELD[held]));
    const node = this.nodes.get(piece.id)!;
    void this.tweens.to(260, (t) => (node.scale = 1 + 0.1 * Math.sin(t * Math.PI)));
    return true;
  }

  /** Has the big messages painted ahead of time, in the language the game is in now. */
  orderWords() {
    dropUnpainted();
    for (const word of this.words) this.effects.expect(word);
    orderEndings();
  }

  /** Changes the gold shown under the stars of a level that was won. */
  pay(gold: number) {
    this.effects.pay(gold);
    this.sounds.create();
  }

  /** Plays the end of a level. Resolves when it is over, or when the player taps to move on. After a win its message stays until the next board. */
  async finale(ending: Ending) {
    const listening = new AbortController();
    await this.effects.finale(ending, () => {
      if (ending.stars === null) this.sounds.lose();
      else {
        this.sounds.win(starsAt(ending), STAR_GAP, ending.stars);
        if (!this.motion.matches) this.heartbeat();
      }
      return this.skipped(listening.signal);
    });
    listening.abort();
  }

  /** Two quick pushes from the middle of the board, like a heart beating. */
  private heartbeat() {
    const from = { x: (COLS * CELL) / 2, y: (ROWS * CELL) / 2, core: COLS * CELL, fade: CELL };
    this.waves.push({ ...from, start: this.clock, push: 16 }, { ...from, start: this.clock + 260, push: 26 });
  }

  /** Resolves when the player taps or presses a key. */
  private skipped(signal: AbortSignal): Promise<void> {
    const from = performance.now();
    return new Promise((done) => {
      // A tap meant for the board, just as the level ended, doesn't count.
      const skip = () => performance.now() - from > SKIP_AFTER_MS && done();
      // A click rather than a press, so letting go can't land on what comes next.
      window.addEventListener('click', skip, { signal });
      window.addEventListener('keydown', (e) => {
        if (!['Enter', ' ', 'Escape'].includes(e.key)) return;
        // The same press must not go on to push the next button.
        e.preventDefault();
        if (!e.repeat) skip();
      }, { signal });
    });
  }

  private wake() {
    this.idle = 0;
    this.hint = null;
  }

  // Playing a turn -----------------------------------------------------------

  private async trySwap(a: number, b: number) {
    this.press = null;
    if (this.guided) {
      const asked = this.asked(a, b);
      if (!asked) return this.select(null);
      [a, b] = asked;
    }
    if (this.refuse(a) || this.refuse(b)) return;
    this.busy = true;
    this.select(null);
    const tool = this.tool;
    this.tool = null;
    // The Switch power-up only ever swaps neighbours, even on ice.
    const path = tool === 'switch' ? [a, b] : this.board.slide(a, b).path;
    const nodes = path.map((cell) => this.nodes.get(this.board.grid[cell]!.id)!);
    this.pieces.addChild(nodes[0].sprite);
    const far = path.length - 1;
    const between = ({ sprite }: Node, from: number, to: number, t: number) =>
      sprite.position.set(centerX(from) + (centerX(to) - centerX(from)) * t, centerY(from) + (centerY(to) - centerY(from)) * t);
    const slide = (t: number) => {
      between(nodes[0], a, path[far], t);
      // Each item it passes steps back out of its way.
      for (let i = 1; i <= far; i++) between(nodes[i], path[i], path[i - 1], Math.min(1, Math.max(0, t * far - (i - 1))));
    };
    const time = 170 + 80 * (far - 1);
    const turn = tool === 'switch' ? this.board.place(a, b) : this.board.swap(a, b);
    await this.tweens.to(time, slide, { ease: easeInOut });
    if (!turn.valid) {
      await this.tweens.to(time, (t) => slide(1 - t), { ease: easeInOut });
      this.on.onMessage(t('That swap doesn’t line up three. Try another.'));
      this.free();
      return;
    }
    if (far > 1) this.effects.burst(path[far], 0xd9f5ff, 8);
    await this.finishTurn(turn, path[far], tool);
  }

  private async hammer(cell: number) {
    if (isBouquet(this.board.grid[cell]!)) return this.on.onMessage(t('A bouquet can’t be cleared. Hit something under it.'));
    if (heldBy(this.board.grid[cell]!) === 'door') return this.on.onMessage(t('The hammer can’t open a door. Hit the item with the key.'));
    const turn = this.board.zap(cell);
    if (!turn.valid) return;
    this.busy = true;
    this.tool = null;
    this.select(null);
    await this.effects.hammer(cell);
    await this.finishTurn(turn, cell, 'kiss');
  }

  private put(cell: number, special: Special) {
    if (!this.board.put(cell, special)) return this.on.onMessage(t('That can’t become a special piece. Tap a plain item.'));
    const piece = this.board.grid[cell]!;
    const node = this.nodes.get(piece.id)!;
    this.dress(node, piece);
    this.aim(null);
    this.sounds.create();
    void this.tweens.to(220, (t) => (node.scale = 0.5 + 0.5 * t), { ease: backOut });
    this.on.onPut();
  }

  /** Shows what items have turned into since they were drawn. */
  freshen() {
    for (const [cell, piece] of this.board.grid.entries()) {
      const node = this.nodes.get(piece!.id);
      if (!node || node.sprite.texture === textureFor(piece!)) continue;
      this.dress(node, piece!);
      this.effects.burst(cell, GOLD, 10);
      void this.tweens.to(260, (t) => (node.scale = t), { ease: backOut });
    }
  }

  private async setOff(cell: number) {
    if (this.guided && !this.asked(cell)) return;
    this.busy = true;
    this.select(null);
    await this.finishTurn(this.board.activate(cell), cell);
  }

  private async finishTurn(turn: Turn, cell: number, tool: Tool | null = null) {
    this.on.onTurn(turn, tool);
    for (const step of turn.steps) await this.play(step, cell);
    this.cheer(turn);
    this.showCounts();
    if (this.board.rang) this.shake(12);
    if (turn.shuffle) {
      if (tool !== 'mixtape') this.on.onMessage(t(turn.part ? 'One part had no moves left, so it was shuffled.' : 'No moves left, so the items were shuffled.'));
      await this.rearrange(turn.shuffle, turn.part);
    }
    this.idle = 0;
    this.free();
    this.on.onSettled();
  }

  /** Bring the numbers on portals, wheels and alarm clocks up to date. */
  showCounts() {
    for (const { hub } of this.wheels) hub.texture = hubTexture(this.board.wheelIn);
    for (const timer of this.timers) timer.texture = hubTexture(this.board.jumpIn);
    this.drawGhosts();
    for (const piece of this.board.grid) {
      if (piece!.clock !== undefined) this.nodes.get(piece!.id)!.badge!.texture = clockTexture(piece!.clock);
    }
    for (const { cell, left } of this.board.golden) {
      const { sprite } = this.golden.get(cell)!;
      if (sprite.texture !== goldenTexture(left) && !left) this.effects.sparkle(sprite.x, sprite.y - CELL * 0.4, GOLD, 8);
      sprite.texture = goldenTexture(left);
    }
  }

  /** Says something about a combo. The player can carry on meanwhile. */
  private cheer(turn: Turn) {
    const level = comboLevel(turn);
    if (level === null) return;
    const word = this.words[level];
    this.words[level] = comboWord(level, word);
    this.effects.expect(this.words[level]);
    if (level < BIG_COMBO) {
      void this.effects.praise(word, () => this.sounds.combo(level));
      return;
    }
    if (level >= HUGE_COMBO) {
      void this.effects.cupid(word, () =>
        this.sounds.play([
          ...CUPID_CUES.beats.map((at): Cue => ({ sound: 'heartbeat', at, size: 0 })),
          { sound: 'arrow', at: CUPID_CUES.arrow, size: 0 },
          { sound: 'heartburst', at: CUPID_CUES.burst, size: 0 },
          { sound: 'combo', at: CUPID_CUES.message, size: level },
        ]),
      );
      return;
    }
    // The smack comes a moment into its sound, so that starts before the lips do it. The fanfare goes with the message.
    void this.effects.bigKiss(word, () =>
      this.sounds.play([
        { sound: 'smooch', at: KISS_SMACK_MS - SMACK_MS, size: 0 },
        { sound: 'combo', at: KISS_MS, size: level },
      ]),
    );
  }

  private async play(step: Step, swapCell: number) {
    if (step.jumped) return this.jump();
    if (step.brewed) return this.brew(step.transforms);
    if (step.turned) return this.turnWheels(step.slides);
    if (step.slides.length) return this.carry(step.slides);
    if (step.grown.length) return this.grow(step);
    if (step.walks.length) await this.walk(step.walks);

    for (const blast of step.blasts) this.effects.blast(blast);
    if (!this.motion.matches) this.waves.push(...step.blasts.flatMap((b) => wavesOf(b, this.clock)));
    this.sounds.play(blastCues(step.blasts));
    if (step.matches) this.sounds.match(step.chain);
    const strong = step.blasts.filter((b) => b.reach > 0 || b.type === 'all');
    if (strong.length) this.shake(strong.some((b) => b.reach > 1 || b.type === 'all') ? 16 : 8, Math.min(...strong.map((b) => b.delay)));
    for (const { delay } of step.blasts.filter((b) => b.type === 'laser')) this.shake(12, delay + LASER_CHARGE_MS);
    // One jolt for three rows, and a harder one for the columns that follow.
    const heavy = step.blasts.find((b) => b.heavy);
    if (heavy) this.shake(heavy.type === 'row' ? 12 : 17);

    // These leave the board as the flying piece, so they don't pop.
    const flown = new Set(step.blasts.flatMap((b) => (b.type === 'wings' ? [b.cell] : [])));
    const swell = step.primed.map(({ id, delay }) => {
      const node = this.nodes.get(id)!;
      return this.tweens.to(260, (t) => {
        node.primed = true;
        node.scale = 1 + 0.35 * Math.sin(t * Math.PI);
      }, { wait: delay });
    });
    // A disco ball's beams turn items into special pieces, one as each beam lands.
    const turned = step.transforms.map(({ id, cell, piece, delay }) => {
      const node = this.nodes.get(id)!;
      return this.tweens.to(TURN_MS, (t) => {
        if (node.piece !== piece) {
          this.dress(node, piece);
          this.effects.burst(cell, GOLD, 5);
        }
        node.scale = 0.5 + 0.5 * t;
      }, { wait: delay, ease: backOut });
    });
    await Promise.all([
      ...turned,
      ...swell,
      ...step.breaks.map((b) => this.breakUp(b)),
      ...step.delivered.map((d) => this.handOver(d)),
      ...step.clears.map((c) => {
        const node = this.nodes.get(c.id)!;
        this.nodes.delete(c.id);
        const { sprite } = node;
        if (flown.has(c.cell)) return this.tweens.after(c.delay).then(() => sprite.destroy());
        this.leaving.add(node);
        const [x, y] = [centerX(c.cell), centerY(c.cell)];
        let popped = false;
        const beams = step.blasts.find((b) => b.type === 'ball' && b.cell === c.cell);
        const spin = beams ? this.spin(node, beams) : 0;
        const pair = step.blasts.find((b) => b.balls?.includes(c.cell))?.balls;
        if (pair) this.merge(node, pair, c.cell, c.delay);
        const full = pair ? BIG_BALL : 1;
        return this.tweens
          .to(c.into === undefined ? 210 : 190, (t) => {
            if (!popped) {
              popped = true;
              this.effects.burst(c.cell, colorOf(node.piece.kind), step.clears.length > 20 ? 4 : 7);
              if (node.badge) this.effects.burst(c.cell, node.piece.partner ? PARTNER_COLORS[node.piece.partner - 1] : node.piece.potion !== undefined ? BREAK_COLORS.potion : BREAK_COLORS.clock, 10);
              if (node.piece.key) {
                this.effects.burst(c.cell, GOLD, 14);
                this.sounds.create();
              }
            }
            if (c.into !== undefined) {
              sprite.position.set(x + (centerX(c.into) - x) * t, y + (centerY(c.into) - y) * t);
              node.scale = 1 - 0.35 * t;
            } else {
              node.scale = full * (t < 0.3 ? 1 + 0.6 * t : 1.18 * (1 - (t - 0.3) / 0.7));
            }
          }, { wait: c.delay + spin, ease: (t) => t })
          .then(() => {
            this.leaving.delete(node);
            sprite.destroy();
          });
      }),
    ]);

    const middle = step.clears.find((c) => c.cell === swapCell) ?? step.clears[Math.floor(step.clears.length / 2)] ?? step.delivered[0];
    if (middle) this.effects.points(middle.cell, step.points);
    this.on.onStep(step);

    if (makesSpecial(step)) this.sounds.create();
    if (step.created.length) {
      await Promise.all(
        step.created.map(({ piece, cell }) => {
          const node = this.add(piece, cell);
          this.effects.burst(cell, 0xffd34d, 10);
          return this.tweens.to(260, (t) => (node.scale = t), { ease: backOut });
        }),
      );
    }

    const dropMs = (cells: number) => 150 + 95 * Math.sqrt(cells) + cells * 14;
    const drop = (node: Node, to: number, cells: number) => {
      const route = this.routes.find((r) => r.includes(to))!;
      const start = route.indexOf(to) - cells;
      return this.tweens.to(dropMs(cells), (t) => {
        const { x, y, scale } = along(route, start + cells * t);
        node.sprite.position.set(x, y);
        node.scale = scale;
      }, { ease: fall });
    };
    const fallen = (from: number, to: number) => {
      const route = this.routes.find((r) => r.includes(to))!;
      return route.indexOf(to) - route.indexOf(from);
    };
    if (step.gifts.length) {
      this.sounds.create();
      for (const cell of step.gifts) {
        const dome = this.golden.get(cell)!;
        this.effects.sparkle(dome.sprite.x, dome.sprite.y, GOLD, 14);
        if (!this.motion.matches) void this.tweens.to(420, (t) => (dome.hop = Math.sin(t * Math.PI * 3) * (1 - t)), { ease: (t) => t });
      }
    }
    if (step.sent) {
      this.sounds.portal();
      for (const [pair, { to }] of this.board.portals.entries()) this.effects.burst(to, PORTAL_COLORS[pair], 5);
    }
    for (const [i, at] of patter(step.spawns.map((s) => dropMs(s.drop) * LANDED)).entries()) void this.tweens.after(at).then(() => this.sounds.land(i, REFILL_VOLUME));
    await Promise.all([
      ...step.falls.map((f) => drop(this.nodes.get(f.id)!, f.to, fallen(f.from, f.to))),
      ...step.spawns.map((s) => drop(this.add(s.piece, s.to), s.to, s.drop)),
    ]);
  }

  /** Items with a love potion shrink into the bottle, and come out as the next item. */
  private async brew(transforms: Step['transforms']) {
    await Promise.all(
      transforms.map(({ id, cell, piece }) => {
        const node = this.nodes.get(id)!;
        return this.tweens.to(300, (t) => {
          if (t >= 0.5 && node.piece !== piece) {
            this.dress(node, piece);
            node.badge!.texture = potionTexture(piece.potion!);
            this.effects.burst(cell, BREAK_COLORS.potion, 4);
          }
          node.scale = 0.35 + 0.65 * Math.abs(1 - 2 * t);
        }, { ease: easeInOut });
      }),
    );
  }

  /** Each wheel goes round with its items, which stay upright like the cars of a Ferris wheel. */
  private async turnWheels(slides: Step['slides']) {
    this.sounds.portal();
    const going = this.board.wheels.flatMap(({ turn }, i) =>
      turn.map(([from]) => {
        const { x, y } = this.wheels[i].hub;
        return { node: this.nodes.get(slides.find((s) => s.from === from)!.id)!, x, y, dx: centerX(from) - x, dy: centerY(from) - y };
      }),
    );
    const from = this.wheels.map(({ disc }) => disc.rotation);
    await this.tweens.to(620, (t) => {
      const [cos, sin] = [Math.cos((t * Math.PI) / 2), Math.sin((t * Math.PI) / 2)];
      for (const [i, { disc }] of this.wheels.entries()) disc.rotation = from[i] + (t * Math.PI) / 2;
      for (const { node, x, y, dx, dy } of going) node.sprite.position.set(x + dx * cos - dy * sin, y + dx * sin + dy * cos);
    }, { ease: easeInOut });
  }

  /** Belts move on, or balloons go up. An item that goes back to the start of its belt, or a balloon that got away, shrinks and pops up in its new place. */
  private async carry(slides: Step['slides']) {
    await Promise.all(
      slides.map(({ id, from, to }) => {
        const node = this.nodes.get(id)!;
        const [x, y] = [centerX(from), centerY(from)];
        // An item that two balloons pass goes down two squares.
        const beside = Math.abs(rowOf(from) - rowOf(to)) + Math.abs(colOf(from) - colOf(to)) < 3;
        return this.tweens.to(280, (t) => {
          if (beside) node.sprite.position.set(x + (centerX(to) - x) * t, y + (centerY(to) - y) * t);
          else {
            node.sprite.position.set(t < 0.5 ? x : centerX(to), t < 0.5 ? y : centerY(to));
            node.scale = Math.abs(1 - 2 * t);
          }
        }, { ease: easeInOut });
      }),
    );
  }

  /** Rivals hop onto the next square, and the item there disappears into a pocket. */
  private async walk(walks: Step['walks']) {
    await Promise.all(
      walks.map(async ({ id, from, to, taken }) => {
        const [rival, item] = [this.nodes.get(id)!, this.nodes.get(taken)!];
        this.nodes.delete(taken);
        this.leaving.add(item);
        this.fixed.addChild(rival.sprite);
        const [x, y] = [centerX(from), centerY(from)];
        await this.tweens.to(340, (t) => {
          rival.sprite.position.set(x + (centerX(to) - x) * t, y + (centerY(to) - y) * t - CELL * 0.2 * Math.sin(t * Math.PI));
          item.scale = 1 - t;
        }, { ease: easeInOut });
        this.leaving.delete(item);
        item.sprite.destroy();
      }),
    );
  }

  /** Ivy creeps out of the square beside it and covers an item. */
  private async grow(step: Step) {
    this.on.onStep(step);
    await Promise.all(
      step.grown.map(async ({ piece, cell, from, id }) => {
        const taken = this.nodes.get(id)!;
        this.nodes.delete(id);
        this.leaving.add(taken);
        const { sprite } = this.add(piece, cell);
        const node = this.nodes.get(piece.id)!;
        const [x, y] = [centerX(from), centerY(from)];
        this.effects.burst(cell, BREAK_COLORS.ivy, 5);
        await this.tweens.to(380, (t) => {
          node.scale = 0.3 + 0.7 * t;
          sprite.position.set(x + (centerX(cell) - x) * t, y + (centerY(cell) - y) * t);
          taken.scale = 1 - t;
        }, { ease: easeInOut });
        this.leaving.delete(taken);
        taken.sprite.destroy();
      }),
    );
  }

  /** A bouquet swells with pride, then drops off the board. */
  private async handOver({ id, cell }: Step['delivered'][number]) {
    const node = this.nodes.get(id)!;
    this.nodes.delete(id);
    this.leaving.add(node);
    this.sounds.create();
    this.effects.burst(cell, BREAK_COLORS.gift, 16);
    await this.tweens.to(480, (t) => {
      node.scale = t < 0.5 ? 1 + 0.5 * Math.sin(t * Math.PI) : 1.5 * (1 - (t - 0.5) * 2);
      node.sprite.y = centerY(cell) + 40 * Math.max(0, t - 0.5);
    });
    this.leaving.delete(node);
    node.sprite.destroy();
  }

  /** The last slice goes. */
  private async finishCake(ids: number[], delay: number) {
    const cake = this.cakes.find((c) => c.ids[0] === ids[0])!;
    await this.tweens.after(delay);
    this.cakes = this.cakes.filter((c) => c !== cake);
    for (const id of ids) {
      this.nodes.get(id)!.sprite.destroy();
      this.nodes.delete(id);
    }
    await this.tweens.to(260, (t) => {
      cake.sprite.scale.set(CAKE_SCALE * (1 + 0.6 * t));
      cake.sprite.alpha = 1 - t;
    });
    cake.sprite.destroy();
  }

  /** A disco ball stays until its last beam is out, and throbs with each one. Says how long that takes. */
  private spin(node: Node, { delay, beams = [] }: Blast): number {
    const ms = beams.at(-1) ?? 0;
    if (!this.motion.matches && ms) {
      void this.tweens.to(ms, (t) => {
        node.scale = 1.12 + 0.12 * Math.cos(t * (beams.length - 1) * Math.PI * 2);
        node.sprite.rotation = 0.2 * Math.sin(t * Math.PI * 4);
      }, { wait: delay, ease: (t) => t });
    }
    return ms;
  }

  /** Two disco balls come together and make a big one, which turns faster and faster and keeps turning while its laser is out. The second ball disappears into the first. */
  private merge(node: Node, balls: [number, number], cell: number, ms: number) {
    const { sprite } = node;
    const [x, y] = [centerX(cell), centerY(cell)];
    const [toX, toY] = middleOf(balls);
    if (cell === balls[0]) {
      const big = new DiscoBall(BALL_RADIUS);
      big.visible = false;
      // Over the items around it.
      this.pieces.addChild(big);
      node.big = big;
      sprite.once('destroyed', () => big.destroy({ children: true }));
    }
    void this.tweens.to(ms, (t) => {
      const now = t * ms;
      const near = easeInOut(Math.min(1, now / BALL_MERGE_MS));
      sprite.position.set(x + (toX - x) * near, y + (toY - y) * near);
      if (near < 1) return;
      sprite.visible = false;
      if (!node.big) return;
      node.big.visible = true;
      const since = now - BALL_MERGE_MS;
      node.scale = 1 + (BIG_BALL - 1) * backOut(Math.min(1, since / 200));
      if (this.motion.matches) return;
      const speedUp = LASER_CHARGE_MS - BALL_MERGE_MS;
      node.big.turn((since < speedUp ? since ** 2 / speedUp / 2 : since - speedUp / 2) * BALL_SPIN);
    }, { ease: (t) => t });
  }

  /** One hit on an obstacle. */
  private async breakUp({ type, id, ids, cell, delay, left, from }: Break) {
    if (ids) return this.finishCake(ids, delay);
    // A badge goes with its item.
    if (type === 'partner' && from !== undefined) this.effects.ribbon(from, cell, delay, PARTNER_COLORS[this.nodes.get(id!)!.piece.partner! - 1]);
    if (type === 'clock' || type === 'partner' || type === 'potion') return;
    if (type === 'bubble') {
      const sprite = this.films.get(cell)!;
      this.films.delete(cell);
      await this.tweens.after(delay);
      // It swells, then pops into drops.
      await this.tweens.to(90, (t) => sprite.scale.set(BUBBLE_SCALE * (1 + 0.16 * t)));
      this.sounds.pop();
      this.effects.splash(cell, BREAK_COLORS.bubble);
      sprite.destroy();
      return;
    }
    if (type === 'dark') {
      const sprite = this.unlit.get(cell)!;
      this.unlit.delete(cell);
      await this.tweens.after(delay);
      this.effects.burst(cell, BREAK_COLORS.dark, 6);
      await this.tweens.to(240, (t) => (sprite.alpha = 1 - t));
      sprite.destroy();
      return;
    }
    const node = this.nodes.get(id!)!;
    const gone = (type === 'wall' || type === 'ivy' || type === 'door' || type === 'balloon' || type === 'diary' || type === 'rival') && !left;
    if (gone) this.nodes.delete(id!);
    await this.tweens.after(delay);
    this.effects.burst(cell, BREAK_COLORS[type], 10);
    if (!gone) this.dress(node, { ...node.piece, layers: left, gift: type === 'gift' && left > 0 });
    if (type === 'cake') this.cakes.find((c) => c.ids.includes(id!))!.sprite.texture = cakeTexture(left);
    // Out of its box, the item falls with the rest.
    if (type === 'gift' && !left) this.pieces.addChild(node.sprite);
    // A wall crumbles, and anything that is still there jolts.
    await this.tweens.to(240, (t) => {
      if (gone) {
        node.sprite.alpha = 1 - t;
        node.sprite.scale.set(PIECE_SCALE * (1 - 0.5 * t));
      } else node.scale = 1 + 0.18 * Math.sin(t * Math.PI);
    });
    if (gone) node.sprite.destroy();
  }

  /** A single section is shuffled without a fuss, because small ones need it often. */
  private async rearrange(moves: { id: number; to: number }[], quietly = false) {
    if (!quietly) {
      await this.effects.quiet;
      void this.effects.praise('Shuffle!');
      await this.tweens.after(500);
    }
    await Promise.all(
      moves.map(({ id, to }) => {
        const { sprite } = this.nodes.get(id)!;
        const { x, y } = sprite;
        // Kinds can change in the rare case that the old set had no valid layout.
        this.dress(this.nodes.get(id)!, this.board.grid[to]!);
        return this.tweens.to(450, (t) => sprite.position.set(x + (centerX(to) - x) * t, y + (centerY(to) - y) * t), { ease: easeInOut });
      }),
    );
  }

  private shake(size: number, wait = 0) {
    if (this.motion.matches) return;
    void this.tweens.to(320, (t) => {
      const left = size * (1 - t);
      this.world.pivot.set(Math.sin(t * 34) * left, Math.cos(t * 41) * left);
      if (t === 1) this.world.pivot.set(0, 0);
    }, { wait, ease: (t) => t });
  }

  // Drawing ------------------------------------------------------------------

  private add(piece: Piece, cell: number): Node {
    const sprite = new Sprite({ anchor: 0.5 });
    sprite.position.set(centerX(cell), centerY(cell));
    const node: Node = { sprite, piece, scale: 1, primed: !!piece.primed };
    this.dress(node, piece);
    (isFixed(piece) ? this.fixed : this.pieces).addChild(sprite);
    this.nodes.set(piece.id, node);
    if (piece.clock !== undefined || piece.partner || piece.potion !== undefined) {
      const badge = new Sprite({ texture: piece.partner ? partnerTexture(piece.partner) : piece.potion !== undefined ? potionTexture(piece.potion) : clockTexture(piece.clock!), anchor: 0.5 });
      node.badge = badge;
      this.badges.addChild(badge);
      sprite.once('destroyed', () => badge.destroy());
    }
    return node;
  }

  /** Size a piece, and shift it by whatever blasts are pushing on it. The pivot leaves its position to the falls and swaps. */
  private place({ sprite, badge, big }: Node, size: number) {
    const { dx, dy, swell } = shove(this.waves, sprite.x, sprite.y, this.clock);
    const scale = Math.max(0.001, PIECE_SCALE * size * swell);
    sprite.scale.set(scale);
    // The pivot is measured in the sprite's own turned and scaled units.
    const [cos, sin] = [Math.cos(sprite.rotation), Math.sin(sprite.rotation)];
    sprite.pivot.set(-(dx * cos + dy * sin) / scale, (dx * sin - dy * cos) / scale);
    if (big) {
      big.scale.set(Math.max(0.001, size * swell));
      big.position.set(sprite.x + dx, sprite.y + dy);
    }
    if (badge) {
      badge.scale.set(BADGE_SCALE * size * swell);
      badge.position.set(sprite.x + dx + BADGE_AT * size, sprite.y + dy + BADGE_AT * size);
    }
  }

  /** Bubbles and covers over dark squares give a little too. */
  private ripple() {
    if (!this.waves.length) return;
    this.waves = this.waves.filter((w) => !isOver(w, this.clock));
    for (const [cell, sprite] of [...this.films, ...this.unlit]) {
      const [x, y] = [centerX(cell), centerY(cell)];
      const { dx, dy } = shove(this.waves, x, y, this.clock);
      sprite.position.set(x + dx * FLOOR_GIVE, y + dy * FLOOR_GIVE);
    }
  }

  private dress(node: Node, piece: Piece) {
    node.piece = piece;
    node.sprite.texture = textureFor(piece);
  }

  private resize() {
    const tall = SPAN + this.head;
    const scale = Math.floor(Math.min(this.host.clientWidth, (this.host.clientHeight * SPAN) / tall)) / SPAN;
    if (scale * SPAN < 10) return;
    const [width, height] = [scale * SPAN, Math.floor(scale * tall)];
    this.app.renderer.resize(width, height);
    this.shade.setAttribute('viewBox', `${-PAD} ${-PAD - this.head} ${SPAN} ${tall}`);
    this.shade.style.width = `${width}px`;
    this.shade.style.height = `${height}px`;
    this.world.scale.set(scale);
    this.world.position.set(PAD * scale, (PAD + this.head) * scale);
  }

  /** Dims the board and moves the hand while a lesson waits for the player. */
  private showGuide(dt: number) {
    const waiting = !!this.guided && !this.busy;
    const goal = waiting && this.guided!.look.length ? 1 : 0;
    this.veil.alpha = this.motion.matches ? goal : this.veil.alpha + (goal - this.veil.alpha) * Math.min(1, dt / VEIL_MS);
    const [from, to] = this.guided?.move ?? [];
    // It steps aside once the player has picked up an item.
    if (!waiting || from === undefined || this.selected !== null) {
      this.hand.alpha = 0;
      return;
    }
    // It would run off the bottom of the board, so there it comes in from the side.
    const low = Math.max(rowOf(from), rowOf(to ?? from)) === ROWS - 1;
    const side = low && Math.max(colOf(from), colOf(to ?? from)) === COLS - 1 ? -1 : 1;
    this.hand.rotation = side * (low ? (-Math.PI * 5) / 12 : -0.25);
    const now = this.motion.matches ? 0 : ((this.clock - this.guidedAt) / (to === undefined ? SHOW_TAP_MS : SHOW_SWAP_MS)) % 1;
    const pressed = to === undefined ? Math.sin(now * Math.PI) ** 2 : Math.min(1, now / 0.15) * Math.min(1, Math.max(0, 0.8 - now) / 0.1);
    const gone = to === undefined ? 0 : easeInOut(Math.min(1, Math.max(0, (now - 0.2) / 0.4)));
    const end = to ?? from;
    this.hand.position.set(centerX(from) + (centerX(end) - centerX(from)) * gone + 8 * side, centerY(from) + (centerY(end) - centerY(from)) * gone + 12);
    const size = PIECE_SCALE * (1.12 - 0.16 * pressed);
    this.hand.scale.set(size * side, size);
    this.hand.alpha = to === undefined || this.motion.matches ? 1 : Math.min(1, now / 0.08) * Math.min(1, (1 - now) / 0.12);
  }

  private frame(dt: number) {
    if (!this.board) return;
    this.clock += dt;
    if (!this.busy && !this.locked) {
      this.idle += dt;
      if (this.idle > HINT_AFTER_MS && !this.hint && !this.guided) this.showHint();
    }
    this.showGuide(dt);
    const beat = this.motion.matches ? 0 : Math.sin(this.clock / 170);
    const at = (cell: number | null) => (cell === null || this.busy ? null : this.board.grid[cell]!.id);
    const picked = at(this.selected);
    const hinted = this.hint?.map(at) ?? [];
    for (const [id, node] of this.nodes) {
      let size = node.scale;
      let turn = 0;
      if (node.primed && !this.motion.matches) {
        turn = 0.12 * Math.sin(this.clock / 28);
        size *= 1.08;
      } else if (id === picked) size *= 1.1 + 0.03 * beat;
      else if (hinted.includes(id)) turn = this.motion.matches ? 0.12 : 0.13 * beat;
      else if (node.piece.special !== 'none' && !this.motion.matches) size *= 1 + 0.025 * Math.sin(this.clock / 260 + id);
      node.sprite.rotation = turn;
      this.place(node, size);
    }
    for (const node of this.leaving) this.place(node, node.scale);
    // A cover moves with the item it hides, so a chosen or hinted square still shows.
    for (const [cell, cover] of this.unlit) {
      cover.scale.set(COVER_SCALE * (!this.busy && cell === this.selected ? 1.06 + 0.03 * beat : 1));
      cover.rotation = !this.busy && this.hint?.includes(cell) ? (this.motion.matches ? 0.12 : 0.13 * beat) : 0;
    }
    this.flow();
    // A golden portal that is ready breathes, and one that drops something squashes and springs back.
    for (const { cell, left } of this.board.golden) {
      const { sprite, hop } = this.golden.get(cell)!;
      const swell = hop * 0.14 + (left || this.motion.matches ? 0 : 0.03 * Math.sin(this.clock / 260));
      sprite.scale.set(PORTAL_SCALE * (1 + swell / 2), PORTAL_SCALE * (1 - swell));
    }
    // A cake jolts when any of its quarters does.
    for (const { ids, sprite } of this.cakes) sprite.scale.set(CAKE_SCALE * (1 + Math.max(...ids.map((id) => this.nodes.get(id)!.scale - 1)) / 2));
    this.ripple();
    this.cursor.clear();
    const ring = (cell: number, color: number, width: number) =>
      this.cursor.roundRect(colOf(cell) * CELL + 4, rowOf(cell) * CELL + 4, CELL - 8, CELL - 8, 16).stroke({ color, width });
    if (this.busy) return;
    // Without motion, the rings say where the item goes.
    if (this.motion.matches) for (const cell of this.guided?.move ?? []) ring(cell, 0xffffff, 5);
    if (this.selected !== null) ring(this.selected, 0xffd34d, 7);
    if (this.focus !== null && this.focus !== this.selected) ring(this.focus, 0xffffff, 5);
    if (this.motion.matches) for (const cell of this.hint ?? []) ring(cell, 0xffffff, 5);
  }
}
