import { Color, Container, Graphics, Sprite, Text, TilingSprite, type Ticker } from 'pixi.js';
import { BEAM_MS, FLY_MS, LASER_CHARGE_MS, LASER_END_MS, LASER_PATH, LASER_STEP_MS } from '../core/board';
import { COLS, ROWS, type Blast } from '../core/types';
import { bigKissTextures, colorOf, glowTexture, hammerTexture, heartTexture, laserTexture, starTexture, textureFor, wingTexture } from './art';
import { playCupid } from './cupid';
import { playFinale, type Ending, type Won } from './finale';
import { tr } from '../lang';
import { messageSprite, orderMessage, paintAhead } from './glassText';
import { CELL, centerX, centerY } from './grid';
import { backOut, easeInOut, easeOut, type Tweens } from './tween';

const GOLD = 0xffd34d;
const ORANGE = 0xff9a2e;
const PINK = 0xff5fae;
/** The light of a disco ball's nth beam. This turn round the colour wheel makes neighbours look unlike, and never comes back to the same colour. */
const discoLight = (n: number) => new Color({ h: (330 + n * 137.5) % 360, s: 100, l: 62 }).toNumber();
/**
 * The big kiss, in two pictures: puckered lips grow, pull back and push out to the smack, then spring open into a smile and fade away.
 * The message shows after that.
 */
export const KISS_SMACK_MS = 750;
const KISS_FADE_MS = 1380;
export const KISS_MS = 1750;
const MIDDLE_X = (COLS * CELL) / 2;
const MIDDLE_Y = (ROWS * CELL) / 2;
const MAX_STARS = 360;
/** Milliseconds a frame spent on painting messages ahead of time. */
const PAINT_MS = 4;
/** How long a combo message stays. */
const MESSAGE_MS = 1500;
const FADE_MS = 250;
const MESSAGE_ROOM = COLS * CELL - 80;
/** Items take a moment to go. The laser runs this far behind, so they vanish in the light and not after it. */
const LASER_LAG_MS = 36;
/** How long the laser takes to shoot out of the ball, and to go out at the end. */
const LASER_OUT_MS = 105;
/** How long two disco balls take to come together, and how much bigger the one they make is. */
export const BALL_MERGE_MS = 210;
export const BIG_BALL = 1.45;
/** The laser leaves the big ball a little inside its edge. */
const BALL_EDGE = CELL * 0.5;
/** The point halfway between two cells. */
export const middleOf = ([a, b]: [number, number]) => [(centerX(a) + centerX(b)) / 2, (centerY(a) + centerY(b)) / 2] as const;
/** Wings are drawn larger in flight than on the board, so the flapping shows. */
const WING = 0.72;

interface Star {
  sprite: Sprite;
  vx: number;
  vy: number;
  spin: number;
  size: number;
  life: number;
  age: number;
}

/** Everything that flashes and fades above the pieces. Coordinates are board units, 100 to a cell. */
export class Effects {
  readonly layer = new Container();
  /** Called as a message appears. Returns how many milliseconds it has to stay at least. */
  onMessage: (word: string) => number = () => 0;
  private stars: Star[] = [];
  private spare: Sprite[] = [];
  /** The message of a level that was won, while it is on the board. */
  private won: Won | null = null;
  /** Messages share the middle of the board, so they take turns. */
  private showing = Promise.resolve();

  constructor(ticker: Ticker, private tweens: Tweens, private calm: () => boolean) {
    ticker.add((t) => this.moveStars(Math.min(t.deltaMS, 50) / 1000));
    // Painting glass is slow, so it is done bit by bit while nothing on the board moves.
    ticker.add(() => this.tweens.idle && paintAhead(PAINT_MS));
  }

  burst(cell: number, color: number, count = 7) {
    this.sparkle(centerX(cell), centerY(cell), color, count);
  }

  /** What is left of a bubble: a thin ring that breaks up as it spreads, and drops. */
  splash(cell: number, color: number) {
    const [x, y] = [centerX(cell), centerY(cell)];
    if (this.calm()) return;
    this.sparkle(x, y, color, 6, 0.8);
    this.flash(0, 260, (g, t) => {
      const r = CELL * (0.56 + 0.2 * easeOut(t));
      for (let i = 0; i < 9; i++) {
        const [from, to] = [i, i + 0.75 * (1 - t)].map((n) => (n * Math.PI * 2) / 9);
        g.moveTo(x + r * Math.cos(from), y + r * Math.sin(from)).arc(x, y, r, from, to).stroke({ width: 5 * (1 - t) + 1, color, alpha: 1 - t, cap: 'round' });
      }
    });
  }

  sparkle(x: number, y: number, color: number, count: number, force = 1, texture = starTexture()) {
    if (this.calm()) return;
    for (let i = 0; i < count && this.stars.length < MAX_STARS; i++) {
      const sprite = this.spare.pop() ?? new Sprite({ anchor: 0.5 });
      sprite.texture = texture;
      const angle = Math.random() * Math.PI * 2;
      const speed = (120 + Math.random() * 280) * force;
      sprite.position.set(x, y);
      sprite.tint = i % 3 ? color : 0xffffff;
      this.layer.addChild(sprite);
      this.stars.push({
        sprite,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120 * force,
        spin: (Math.random() - 0.5) * 12,
        size: 0.35 + Math.random() * 0.55,
        life: 0.4 + Math.random() * 0.35,
        age: 0,
      });
    }
  }

  blast(b: Blast) {
    const x = centerX(b.cell);
    const y = centerY(b.cell);
    if (b.type === 'row' || b.type === 'col') this.beam(b, x, y);
    else if (b.type === 'wings') {
      this.flash(b.delay, 300, (g, t) => {
        // The plus shape that clears before take-off.
        const [half, thick] = [CELL * 1.5 * easeOut(t), CELL * 0.3 * (1 - t)];
        g.rect(x - half, y - thick, half * 2, thick * 2).rect(x - thick, y - half, thick * 2, half * 2).fill({ color: 0xffffff, alpha: 0.9 });
      });
      this.glow(b.delay, 320, x, y, 130, GOLD);
      this.fly(b);
      for (const target of b.targets) this.glow(b.delay + FLY_MS, 300, centerX(target), centerY(target), 130, GOLD);
    } else if (b.type === 'ball') {
      this.glow(b.delay, 520, x, y, 260, PINK);
      for (const [i, target] of b.targets.entries()) {
        const wait = b.delay + b.beams![i];
        const light = discoLight(i);
        const [dx, dy] = [centerX(target) - x, centerY(target) - y];
        // It reaches the item part of the way through, then thins out along its whole length.
        this.flash(wait, BEAM_MS * 2.5, (g, t) => {
          const head = Math.min(1, t * 2.5);
          const fade = 1 - Math.max(0, (t - 0.4) / 0.6);
          const line = (width: number, color: number, alpha: number) =>
            g.moveTo(x, y).lineTo(x + dx * head, y + dy * head).stroke({ width: width * fade, color, alpha, cap: 'round' });
          line(38, light, 0.5);
          line(24, light, 1);
          line(7, 0xffffff, 1);
          g.circle(x + dx * head, y + dy * head, 28 * fade).fill(light).circle(x + dx * head, y + dy * head, 14 * fade).fill(0xffffff);
        });
        this.glow(wait, 200, x, y, 120, light);
        this.glow(wait + BEAM_MS, 300, centerX(target), centerY(target), 150, light);
      }
    } else if (b.type === 'laser') this.laser(b);
    else this.explode(b, x, y);
  }

  /** Two disco balls light up as they merge. The big one shoots out a rainbow laser and swivels it along every row, burning one item after another. */
  private laser({ delay, balls }: Blast) {
    const [x, y] = middleOf(balls!);
    for (const [i, ball] of balls!.entries()) this.glow(delay, 300, centerX(ball), centerY(ball), 120, discoLight(i));
    this.glow(delay + BALL_MERGE_MS, 300, x, y, 220, 0xffffff);
    void this.tweens.after(delay + BALL_MERGE_MS).then(() => this.sparkle(x, y, PINK, 24, 1.5));
    this.glow(delay + LASER_END_MS, 400, x, y, 270, 0xffffff);
    void this.tweens.after(delay + LASER_END_MS).then(() => {
      for (let i = 0; i < 6; i++) this.sparkle(x, y, discoLight(i), 7, 1.7);
    });
    this.swivel(LASER_PATH, x, y, delay + LASER_CHARGE_MS + LASER_LAG_MS);
  }

  /** A laser from the big ball at x, y that burns its way along the path. It is on the first cell at `start`. */
  private swivel(path: number[], x: number, y: number, start: number) {
    const swoosh = new Graphics({ blendMode: 'add' });
    const beam = new TilingSprite({ texture: laserTexture(), anchor: { x: 0, y: 0.5 }, height: 64, blendMode: 'add' });
    const core = new Graphics();
    const spot = new Sprite({ texture: glowTexture(), anchor: 0.5, blendMode: 'add' });
    const source = new Sprite({ texture: glowTexture(), anchor: 0.5, blendMode: 'add' });
    const light = new Container({ children: [swoosh, beam, core, source, spot], visible: false });
    this.layer.addChildAt(light, 0);
    const last = path.length - 1;
    /** Where the laser points, part of the way from one cell to the next. */
    const aim = (at: number) => {
      const n = Math.min(last, Math.max(0, at));
      const [from, to] = [path[Math.floor(n)], path[Math.ceil(n)]];
      const part = n % 1;
      return [centerX(from) + (centerX(to) - centerX(from)) * part, centerY(from) + (centerY(to) - centerY(from)) * part] as const;
    };
    const end = last * LASER_STEP_MS;
    const ms = LASER_OUT_MS + end + LASER_OUT_MS;
    let burnt = 0;
    void this.tweens
      .to(ms, (t) => {
        const now = t * ms - LASER_OUT_MS;
        const calm = this.calm();
        const out = easeOut(Math.min(1, (now + LASER_OUT_MS) / LASER_OUT_MS));
        const fade = 1 - Math.max(0, (now - end) / LASER_OUT_MS);
        const at = now / LASER_STEP_MS;
        const [tx, ty] = aim(at);
        const far = Math.hypot(tx - x, ty - y) || 1;
        // It comes out of the side of the ball that faces the item.
        const edge = Math.min(1, BALL_EDGE / far);
        const [sx, sy] = [x + (tx - x) * edge, y + (ty - y) * edge];
        const [dx, dy] = [(tx - sx) * out, (ty - sy) * out];
        const hue = discoLight(Math.max(0, Math.round(at)));
        const throb = calm ? 1 : 1 + 0.12 * Math.sin(now / 18);
        light.visible = true;
        light.alpha = fade;

        beam.position.set(sx, sy);
        beam.width = Math.max(1, Math.hypot(dx, dy));
        beam.rotation = Math.atan2(ty - y, tx - x);
        beam.scale.y = 1.35 * throb * fade;
        // The colours stream out of the ball.
        beam.tilePosition.x = calm ? 0 : now * 0.9;
        core.clear().moveTo(sx, sy).lineTo(sx + dx, sy + dy).stroke({ width: 13 * throb, color: 0xffffff, cap: 'round' })
          .circle(sx + dx, sy + dy, 19 * throb).fill(0xffffff);
        // The light it leaves behind as it turns.
        swoosh.clear();
        if (now > 0) {
          for (const [back, alpha] of [[2.4, 0.1], [1.2, 0.16]]) {
            const trail = [0, 1, 2, 3].flatMap((i) => aim(at - (back * i) / 3));
            swoosh.poly([x, y, ...trail]).fill({ color: hue, alpha });
          }
        }
        spot.position.set(sx + dx, sy + dy);
        spot.tint = hue;
        spot.setSize(250 * throb);
        source.tint = hue;
        source.position.set(sx, sy);
        source.setSize(140 * throb);
        for (; burnt <= last && at >= burnt; burnt++) this.sparkle(centerX(path[burnt]), centerY(path[burnt]), discoLight(burnt), 3, 1.1);
      }, { wait: start - LASER_OUT_MS, ease: (t) => t })
      .then(() => light.destroy({ children: true }));
  }

  /** A bright core, a ring that races outward, rays, and a shower of stars and hearts. */
  private explode(b: Blast, x: number, y: number) {
    const all = b.type === 'all';
    const size = all ? COLS * CELL * 1.2 : (b.reach + 0.5) * CELL * 1.3;
    this.glow(b.delay, 460, x, y, Math.min(size * 1.25, 650), ORANGE);
    // Kept small, so clearing the whole board doesn't flash the screen white.
    this.glow(b.delay, 260, x, y, Math.min(size * 0.75, 280), 0xffffff);
    const rays = all ? 20 : 12;
    const lean = Math.random() * Math.PI;
    this.flash(b.delay, 420, (g, t) => {
      const out = easeOut(t);
      const fade = (1 - t) ** 1.4;
      g.circle(x, y, size * out).stroke({ width: 34 * fade, color: GOLD, alpha: Math.min(0.9, fade * 1.6) });
      g.circle(x, y, size * out * 0.93).stroke({ width: 12 * fade, color: 0xffffff, alpha: Math.min(1, fade * 1.6) });
      if (this.calm()) return;
      g.circle(x, y, size * 0.72 * easeOut(Math.max(0, t * 1.25 - 0.25))).stroke({ width: 16 * fade, color: PINK, alpha: 0.9 });
      for (let i = 0; i < rays; i++) {
        const angle = lean + (i / rays) * Math.PI * 2;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        const tip = size * (i % 2 ? 1.05 : 0.8) * out;
        const root = tip * Math.min(0.9, 0.25 + t);
        const half = 11 * fade;
        // A sliver, widest near its outer end.
        const wide = root + (tip - root) * 0.7;
        g.poly([x + cos * root, y + sin * root, x + cos * wide - sin * half, y + sin * wide + cos * half, x + cos * tip, y + sin * tip, x + cos * wide + sin * half, y + sin * wide - cos * half])
          .fill({ color: i % 2 ? 0xffffff : GOLD, alpha: 0.95 });
      }
    });
    void this.tweens.after(b.delay).then(() => {
      this.sparkle(x, y, GOLD, all ? 40 : 14 + b.reach * 6, 1.5 + b.reach * 0.35);
      this.sparkle(x, y, PINK, all ? 30 : 8 + b.reach * 4, 1.2 + b.reach * 0.3, heartTexture());
    });
  }

  /** An arrow's beam. A light runs ahead of it both ways, dropping sparks. */
  private beam(b: Blast, x: number, y: number) {
    const across = b.type === 'row';
    const size = across ? COLS * CELL : ROWS * CELL;
    const from = across ? x : y;
    const thick = (b.reach * 2 + 1) * CELL * (b.heavy ? 1 : 0.62);
    let dropped = 0;
    this.glow(b.delay, 340, x, y, 150 + b.reach * 90, 0xffffff);
    this.flash(b.delay, 440, (g, t) => {
      const reach = size * Math.min(1, t * 1.9);
      const [start, end] = [Math.max(0, from - reach), Math.min(size, from + reach)];
      const half = (thick / 2) * (1 - t) ** 1.4;
      // Pointed at both ends.
      const bar = (h: number, color: number, alpha: number) => {
        const tip = Math.min(h * 1.6, (end - start) / 2);
        const corners = [[start, 0], [start + tip, -h], [end - tip, -h], [end, 0], [end - tip, h], [start + tip, h]];
        g.poly(corners.flatMap(([along, off]) => (across ? [along, y + off] : [x + off, along]))).fill({ color, alpha });
      };
      bar(half * 1.5, ORANGE, 0.35);
      bar(half, GOLD, 0.8);
      bar(half * 0.45, 0xffffff, 1);
      for (; dropped * CELL < reach; dropped++) {
        for (const at of [from - dropped * CELL, from + dropped * CELL]) {
          if (at > 0 && at < size) this.sparkle(across ? at : x, across ? y : at, GOLD, 3, 0.9);
        }
      }
    });
  }

  /** A soft light that swells and fades. */
  /** A ribbon of light from a dancer to its partner, which it reaches as that one goes. */
  ribbon(from: number, to: number, at: number, color: number) {
    const [x, y, dx, dy] = [centerX(from), centerY(from), centerX(to) - centerX(from), centerY(to) - centerY(from)];
    // It bends to one side, so it shows even along a row.
    const bend = 0.22;
    const point = (t: number) => [x + dx * t - dy * bend * Math.sin(t * Math.PI), y + dy * t + dx * bend * Math.sin(t * Math.PI)] as const;
    this.flash(Math.max(0, at - 260), 520, (g, t) => {
      const [tail, head] = [Math.max(0, t * 2 - 1), Math.min(1, t * 2)];
      g.moveTo(...point(tail));
      for (let i = 1; i <= 16; i++) g.lineTo(...point(tail + ((head - tail) * i) / 16));
      g.stroke({ color, width: 16, cap: 'round', join: 'round' });
      g.moveTo(...point(tail));
      for (let i = 1; i <= 16; i++) g.lineTo(...point(tail + ((head - tail) * i) / 16));
      g.stroke({ color: 0xffffff, width: 6, cap: 'round', join: 'round' });
    });
  }

  private glow(wait: number, ms: number, x: number, y: number, radius: number, color: number) {
    const sprite = new Sprite({ texture: glowTexture(), anchor: 0.5, x, y, tint: color, blendMode: 'add', visible: false });
    this.layer.addChildAt(sprite, 0);
    void this.tweens
      .to(ms, (t) => {
        sprite.visible = true;
        sprite.setSize(radius * 2 * (0.45 + 0.55 * easeOut(t)));
        sprite.alpha = (this.calm() ? 0.5 : 1) * (1 - t) ** 1.5;
      }, { wait, ease: (t) => t })
      .then(() => sprite.destroy());
  }

  /** The winged piece lifts off, flaps over in an arc and dives onto the item it is going to clear. */
  private fly({ cell, targets, delay, flyer }: Blast) {
    const [x0, y0, x1, y1] = [centerX(cell), centerY(cell), centerX(targets[0]), centerY(targets[0])];
    const item = flyer!;
    // The art is drawn at two texture pixels to a unit. A wing joins the body at the texture's middle.
    const left = new Sprite({ texture: wingTexture(), anchor: 0.5, x: -10, y: -2 });
    const right = new Sprite({ texture: wingTexture(), anchor: 0.5, x: 10, y: -2 });
    const body = new Sprite({ texture: textureFor(item), anchor: 0.5, scale: item.special === 'none' ? 0.32 : 0.36, y: 10 });
    const bird = new Container({ children: [left, right, body], visible: false });
    this.layer.addChild(bird);

    /** 1 is wings up, -1 is wings down. */
    const flap = (beat: number) => {
      const height = WING * (0.72 + 0.28 * beat);
      left.scale.set(WING, height);
      right.scale.set(-WING, height);
      left.rotation = -0.25 + 0.3 * beat;
      right.rotation = -left.rotation;
    };
    flap(1);

    const LIFT = 0.28;
    const lift = 60;
    const arch = 70 + Math.hypot(x1 - x0, y1 - y0) * 0.25;
    let trail = 0;
    void this.tweens
      .to(FLY_MS, (t) => {
        bird.visible = true;
        if (this.calm()) {
          bird.position.set(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
          return;
        }
        flap(Math.cos(t * Math.PI * 14));
        const rise = easeOut(Math.min(1, t / LIFT));
        const go = easeInOut(Math.max(0, (t - LIFT) / (1 - LIFT)));
        const arc = 4 * go * (1 - go);
        // Kept inside the board, so a flight along the top row stays in view.
        const y = Math.max(20, y0 - lift * rise * (1 - go) + (y1 - y0) * go - arch * arc);
        bird.position.set(x0 + (x1 - x0) * go, y);
        bird.rotation = 0.35 * arc * Math.sign(x1 - x0);
        bird.scale.set(1 + 0.45 * rise * (1 - go ** 3));
        if (go > 0 && t - trail > 0.035) {
          trail = t;
          this.sparkle(bird.x, bird.y + 20, colorOf(item.kind), 2, 0.25);
        }
      }, { wait: delay, ease: (t) => t })
      .then(() => bird.destroy({ children: true }));
  }

  /** The hammer lifts, swings down on a piece and bounces off it. */
  hammer(cell: number): Promise<void> {
    // Swung from the side with more room, turning about the end of its handle.
    const side = cell % COLS < COLS / 2 ? 1 : -1;
    const sprite = new Sprite({ texture: hammerTexture(), anchor: { x: 0.82, y: 0.849 }, scale: { x: 0.5 * side, y: 0.5 } });
    // From here, a turn of HIT brings the hammer's face down on the middle of the cell.
    const HIT = -0.61;
    sprite.position.set(centerX(cell) + 73 * side, centerY(cell) - 8);
    this.layer.addChild(sprite);
    let landed = false;
    return this.tweens
      .to(440, (t) => {
        const lift = 0.5 * easeOut(Math.min(1, t / 0.45));
        const swing = Math.min(1, Math.max(0, (t - 0.45) / 0.25)) ** 2;
        const bounce = t > 0.7 ? 0.22 * Math.sin(((t - 0.7) / 0.3) * Math.PI) : 0;
        sprite.rotation = side * (this.calm() ? HIT : lift + (HIT - lift) * swing + bounce);
        sprite.alpha = Math.min(1, t * 6);
        if (swing === 1 && !landed) {
          landed = true;
          this.burst(cell, 0xffd34d, 8);
        }
      }, { ease: (t) => t })
      .then(() => sprite.destroy());
  }

  points(cell: number, amount: number) {
    const text = new Text({
      text: `+${amount}`,
      resolution: 2,
      anchor: 0.5,
      style: { fontFamily: 'Outfit Variable, sans-serif', fontWeight: '800', fontSize: 46, fill: 0xffffff, stroke: { color: 0x5a1236, width: 10, join: 'round' } },
    });
    const x = Math.min(Math.max(centerX(cell), 80), COLS * CELL - 80);
    this.layer.addChild(text);
    void this.tweens
      .to(850, (t) => {
        text.position.set(x, centerY(cell) - (this.calm() ? 0 : 60 * t));
        text.alpha = Math.min(1, (1 - t) * 4);
      })
      .then(() => text.destroy());
  }

  /** A message across the board. It waits for the one before to go. */
  praise(word: string, onShow = () => {}): Promise<void> {
    return this.inTurn(async () => {
      onShow();
      const ms = Math.max(MESSAGE_MS, this.onMessage(word) + FADE_MS);
      const text = this.words(word);
      await this.tweens.to(ms, (t) => this.pop(text, t * ms, ms), { ease: (t) => t });
      text.destroy({ texture: true, textureSource: true });
    });
  }

  /** For big combos: lips fill the board, kiss it and fade away. The message comes after. */
  bigKiss(word: string, onShow = () => {}): Promise<void> {
    void this.inTurn(async () => {
      onShow();
      const [puckered, relaxed] = bigKissTextures().map((texture) => new Sprite({ texture, anchor: 0.5, alpha: 0 }));
      const kiss = new Container({ children: [puckered, relaxed], rotation: -0.05 });
      kiss.position.set(MIDDLE_X, MIDDLE_Y);
      this.layer.addChild(kiss);
      // The bleed round the lips goes past the sides of the board.
      const full = (COLS * CELL * 1.03) / puckered.texture.width;
      const calm = this.calm();
      let smacked = false;
      await this.tweens.to(KISS_MS, (t) => {
        const ms = t * KISS_MS;
        /** 0 to 1 over a stretch of the kiss. */
        const during = (from: number, length: number) => Math.min(1, Math.max(0, (ms - from) / length));
        const open = during(KISS_SMACK_MS, 520);
        const fade = during(KISS_FADE_MS, KISS_MS - KISS_FADE_MS);
        const grow = 0.08 + 0.86 * easeInOut(during(0, 560)) - 0.14 * Math.sin((Math.PI / 2) * during(560, 130));
        const push = 0.26 * backOut(during(690, 110)) - 0.06 * during(800, 160);
        // From 0, narrow for the kiss, to 1, as wide as the smile. It goes a little past that and comes back.
        const smile = 1 - Math.exp(-5.5 * open) * Math.cos(11 * open) * (1 - open);
        // Both pictures keep the same shape, so that one turns into the other without a jump.
        const size = grow + push;
        for (const lips of [puckered, relaxed]) {
          if (calm) lips.scale.set(full);
          else lips.scale.set(full * (size * (0.75 + 0.25 * smile) + 0.08 * fade), full * (size * (1.06 - 0.06 * smile) + 0.08 * fade));
        }
        const swap = during(KISS_SMACK_MS, 90);
        puckered.alpha = swap < 1 ? during(0, 120) : 0;
        relaxed.alpha = swap * (1 - fade);
        if (swap > 0 && !smacked) {
          smacked = true;
          this.sparkle(MIDDLE_X, MIDDLE_Y, 0xff5b8d, 36, 2.2);
        }
      }, { ease: (t) => t });
      kiss.destroy({ children: true });
    });
    return this.praise(word);
  }

  /** For the biggest combos: Cupid's arrow bursts a huge heart. The message comes after. */
  cupid(word: string, onShow = () => {}): Promise<void> {
    void this.inTurn(() => {
      onShow();
      return playCupid(this.layer, this.tweens, this.calm());
    });
    return this.praise(word);
  }

  /** The message at the end of a level. It waits for a last combo to have its moment. */
  finale(ending: Ending, onShow: () => Promise<void>): Promise<void> {
    return this.inTurn(async () => {
      this.won = await playFinale(this.layer, this.tweens, ending, this.calm(), onShow(), (x, y) => {
        this.sparkle(x, y, GOLD, 8);
        this.sparkle(x, y, PINK, 6, 1, heartTexture());
      });
    });
  }

  /** Changes the gold in the message of a level that was won. */
  pay(gold: number) {
    this.won?.pay(gold);
  }

  /** Takes that message off the board. */
  clearFinale() {
    this.won?.clear();
    this.won = null;
  }

  /** Resolves once the last message has gone. */
  get quiet(): Promise<void> {
    return this.showing;
  }

  private inTurn(show: () => Promise<void>): Promise<void> {
    this.showing = this.showing.then(show);
    return this.showing;
  }

  /** Gets a message ready to be shown later. */
  expect(word: string) {
    orderMessage(tr(word), MESSAGE_ROOM);
  }

  private words(word: string): Sprite {
    const text = messageSprite(tr(word), MESSAGE_ROOM);
    text.rotation = -0.06;
    text.position.set(MIDDLE_X, MIDDLE_Y);
    this.layer.addChild(text);
    return text;
  }

  /** Springs up at the start, and fades at the end. */
  private pop(text: Sprite, ms: number, length: number) {
    text.scale.set(this.calm() ? 1 : 0.4 + 0.6 * backOut(Math.min(1, ms / 300)));
    text.alpha = Math.min(1, (length - ms) / FADE_MS);
  }

  private flash(wait: number, ms: number, draw: (g: Graphics, t: number) => void) {
    const g = new Graphics();
    this.layer.addChildAt(g, 0);
    void this.tweens
      .to(ms, (t) => {
        g.clear();
        if (t < 1) draw(g, t);
      }, { wait, ease: (t) => t })
      .then(() => g.destroy());
  }

  private moveStars(dt: number) {
    this.stars = this.stars.filter((s) => {
      s.age += dt;
      const left = 1 - s.age / s.life;
      if (left <= 0) {
        s.sprite.removeFromParent();
        this.spare.push(s.sprite);
        return false;
      }
      s.vy += 700 * dt;
      s.sprite.x += s.vx * dt;
      s.sprite.y += s.vy * dt;
      s.sprite.rotation += s.spin * dt;
      s.sprite.scale.set(s.size * left);
      return true;
    });
  }
}
