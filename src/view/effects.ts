import { Container, Graphics, Sprite, Text, type Ticker } from 'pixi.js';
import { FLY_MS } from '../core/board';
import { COLS, ROWS, colOf, rowOf, type Blast } from '../core/types';
import { colorOf, kissTexture, starTexture, textureFor, wingTexture } from './art';
import { drawLips } from './lips';
import { backOut, easeInOut, easeOut, type Tweens } from './tween';

export const CELL = 100;
export const centerX = (cell: number) => (colOf(cell) + 0.5) * CELL;
export const centerY = (cell: number) => (rowOf(cell) + 0.5) * CELL;

const GOLD = 0xffd34d;
/** The big kiss: puckered lips grow until the smack, relax, wait a little and fade. Then the message shows. */
export const KISS_SMACK_MS = 750;
const KISS_RELAX_MS = 260;
const KISS_FADE_MS = 1350;
export const KISS_MS = 1700;
const MIDDLE_X = (COLS * CELL) / 2;
const MIDDLE_Y = (ROWS * CELL) / 2;
const MAX_STARS = 260;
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
  private stars: Star[] = [];
  private spare: Sprite[] = [];
  /** Messages share the middle of the board, so they take turns. */
  private showing = Promise.resolve();

  constructor(ticker: Ticker, private tweens: Tweens, private calm: () => boolean) {
    ticker.add((t) => this.moveStars(Math.min(t.deltaMS, 50) / 1000));
  }

  burst(cell: number, color: number, count = 7) {
    this.sparkle(centerX(cell), centerY(cell), color, count);
  }

  private sparkle(x: number, y: number, color: number, count: number, force = 1) {
    if (this.calm()) return;
    for (let i = 0; i < count && this.stars.length < MAX_STARS; i++) {
      const sprite = this.spare.pop() ?? new Sprite({ texture: starTexture(), anchor: 0.5 });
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
    if (b.type === 'row' || b.type === 'col') {
      const across = b.type === 'row';
      const size = across ? COLS * CELL : ROWS * CELL;
      const thick = (b.reach * 2 + 1) * CELL * 0.62;
      this.flash(b.delay, 420, (g, t) => {
        const reach = size * Math.min(1, t * 1.7);
        const start = Math.max(0, (across ? x : y) - reach);
        const end = Math.min(size, (across ? x : y) + reach);
        const half = (thick / 2) * (1 - t);
        const bar = (h: number, color: number, alpha: number) =>
          (across ? g.rect(start, y - h, end - start, h * 2) : g.rect(x - h, start, h * 2, end - start)).fill({ color, alpha });
        bar(half, GOLD, 0.75);
        bar(half * 0.45, 0xffffff, 1);
      });
    } else if (b.type === 'wings') {
      this.flash(b.delay, 300, (g, t) => {
        // The plus shape that clears before take-off.
        const [half, thick] = [CELL * 1.5 * easeOut(t), CELL * 0.3 * (1 - t)];
        g.rect(x - half, y - thick, half * 2, thick * 2).rect(x - thick, y - half, thick * 2, half * 2).fill({ color: 0xffffff, alpha: 0.9 });
      });
      this.fly(b);
    } else if (b.type === 'ball') {
      for (const [i, target] of b.targets.entries()) {
        this.flash(b.delay + i * 22, 380, (g, t) => {
          const head = Math.min(1, t * 2);
          const tail = Math.max(0, t * 2 - 1);
          const dx = centerX(target) - x;
          const dy = centerY(target) - y;
          g.moveTo(x + dx * tail, y + dy * tail)
            .lineTo(x + dx * head, y + dy * head)
            .stroke({ width: 12, color: 0xffffff, cap: 'round' })
            .circle(x + dx * head, y + dy * head, 26 * (1 - tail))
            .fill(GOLD);
        });
      }
    } else {
      const size = b.type === 'all' ? COLS * CELL * 1.3 : (b.reach + 0.5) * CELL * 1.15;
      this.flash(b.delay, 380, (g, t) => {
        g.circle(x, y, size * easeOut(t)).fill({ color: 0xffffff, alpha: 0.55 * (1 - t) });
        g.circle(x, y, size * easeOut(t)).stroke({ width: 26 * (1 - t), color: GOLD });
      });
    }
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

  /** A lipstick mark stamped on an item, just before it clears. */
  kiss(cell: number): Promise<void> {
    const sprite = new Sprite({ texture: kissTexture(), anchor: 0.5 });
    sprite.position.set(centerX(cell), centerY(cell));
    this.layer.addChild(sprite);
    return this.tweens
      .to(340, (t) => {
        const press = Math.min(1, t * 2);
        sprite.scale.set(this.calm() ? 0.45 : 0.45 + 0.6 * (1 - press) ** 2);
        sprite.alpha = Math.min(1, t * 5);
        sprite.rotation = -0.15;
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
      const text = this.words(word);
      await this.tweens.to(1000, (t) => this.pop(text, t, 0.3), { ease: (t) => t });
      text.destroy();
    });
  }

  /** For big combos: puckered lips grow to fill the board, kiss, relax and fade away. The message comes after. */
  bigKiss(word: string, onShow = () => {}): Promise<void> {
    void this.inTurn(async () => {
      onShow();
      const lips = new Graphics({ alpha: 0, rotation: -0.08 });
      lips.position.set(MIDDLE_X, MIDDLE_Y);
      this.layer.addChild(lips);
      // Wide enough for the relaxed lips to nearly span the board.
      const size = (COLS * CELL) / 106;
      let smacked = false;
      let drawn = -1;
      await this.tweens.to(KISS_MS, (t) => {
        const ms = t * KISS_MS;
        const grow = Math.min(1, ms / KISS_SMACK_MS);
        const relax = Math.min(1, Math.max(0, (ms - KISS_SMACK_MS) / KISS_RELAX_MS));
        const fade = Math.max(0, (ms - KISS_FADE_MS) / (KISS_MS - KISS_FADE_MS));
        const pucker = this.calm() ? 0 : 1 - backOut(relax);
        if (pucker !== drawn) {
          drawn = pucker;
          drawLips(lips.clear(), pucker, size);
        }
        // A last squeeze just before the smack.
        const squeeze = 0.08 * Math.sin(Math.PI * Math.max(0, (grow - 0.8) / 0.2));
        lips.scale.set(this.calm() ? 1 : 0.08 + 0.92 * easeInOut(grow) - squeeze + 0.12 * fade);
        lips.alpha = Math.min(1, ms / 120) * (1 - fade);
        if (relax > 0 && !smacked) {
          smacked = true;
          this.sparkle(MIDDLE_X, MIDDLE_Y, 0xff5b8d, 36, 2.2);
        }
      }, { ease: (t) => t });
      lips.destroy();
    });
    return this.praise(word);
  }

  /** Resolves once the last message has gone. */
  get quiet(): Promise<void> {
    return this.showing;
  }

  private inTurn(show: () => Promise<void>): Promise<void> {
    this.showing = this.showing.then(show);
    return this.showing;
  }

  private words(word: string): Text {
    const text = new Text({
      text: word,
      resolution: 2,
      anchor: 0.5,
      rotation: -0.06,
      style: {
        fontFamily: 'Shrikhand, serif', fontSize: 104, lineHeight: 108, align: 'center', wordWrap: true, wordWrapWidth: COLS * CELL - 60,
        fill: GOLD, stroke: { color: 0x5a1236, width: 20, join: 'round' }, padding: 24,
      },
    });
    text.position.set(MIDDLE_X, MIDDLE_Y);
    this.layer.addChild(text);
    return text;
  }

  /** Springs up over the first `grow` of the time, and fades at the end. */
  private pop(text: Text, t: number, grow: number) {
    text.scale.set(this.calm() ? 1 : 0.4 + 0.6 * backOut(Math.min(1, t / grow)));
    text.alpha = Math.min(1, (1 - t) * 4);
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
