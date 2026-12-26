import { Container, Graphics, Sprite, Text, type Ticker } from 'pixi.js';
import { FLY_MS } from '../core/board';
import { COLS, ROWS, colOf, rowOf, type Blast } from '../core/types';
import { flyerTexture, kissTexture, starTexture } from './art';
import { backOut, easeInOut, easeOut, type Tweens } from './tween';

export const CELL = 100;
export const centerX = (cell: number) => (colOf(cell) + 0.5) * CELL;
export const centerY = (cell: number) => (rowOf(cell) + 0.5) * CELL;

const GOLD = 0xffd34d;
const MAX_STARS = 260;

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

  constructor(ticker: Ticker, private tweens: Tweens, private calm: () => boolean) {
    ticker.add((t) => this.moveStars(Math.min(t.deltaMS, 50) / 1000));
  }

  burst(cell: number, color: number, count = 7) {
    if (this.calm()) return;
    for (let i = 0; i < count && this.stars.length < MAX_STARS; i++) {
      const sprite = this.spare.pop() ?? new Sprite({ texture: starTexture(), anchor: 0.5 });
      const angle = Math.random() * Math.PI * 2;
      const speed = 120 + Math.random() * 280;
      sprite.position.set(centerX(cell), centerY(cell));
      sprite.tint = i % 3 ? color : 0xffffff;
      this.layer.addChild(sprite);
      this.stars.push({
        sprite,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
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
      this.fly(b.cell, b.targets[0], b.delay);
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

  /** Wings loop up and over to the item they are going to clear. */
  private fly(from: number, to: number, wait: number) {
    const sprite = new Sprite({ texture: flyerTexture(), anchor: 0.5, visible: false });
    this.layer.addChild(sprite);
    const [x0, y0, x1, y1] = [centerX(from), centerY(from), centerX(to), centerY(to)];
    const lift = 130 + Math.hypot(x1 - x0, y1 - y0) * 0.3;
    void this.tweens
      .to(FLY_MS, (t) => {
        sprite.visible = true;
        const arc = this.calm() ? 0 : 4 * t * (1 - t);
        sprite.position.set(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - lift * arc);
        sprite.rotation = arc * 0.25 * Math.sign(x1 - x0);
        // Narrowing and widening reads as flapping.
        sprite.scale.set(0.5 * (1 + 0.35 * arc) * (this.calm() ? 1 : 0.85 + 0.15 * Math.cos(t * 28)), 0.5 * (1 + 0.35 * arc));
      }, { wait, ease: easeInOut })
      .then(() => sprite.destroy());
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

  praise(word: string) {
    const text = new Text({
      text: word,
      resolution: 2,
      anchor: 0.5,
      style: { fontFamily: 'Shrikhand, serif', fontSize: 104, fill: GOLD, stroke: { color: 0x5a1236, width: 20, join: 'round' }, padding: 24 },
    });
    text.position.set((COLS * CELL) / 2, (ROWS * CELL) / 2);
    this.layer.addChild(text);
    void this.tweens
      .to(1000, (t) => {
        text.scale.set(this.calm() ? 1 : 0.4 + 0.6 * backOut(Math.min(1, t * 3.3)));
        text.rotation = -0.06;
        text.alpha = Math.min(1, (1 - t) * 4);
      }, { ease: (t) => t })
      .then(() => text.destroy());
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
