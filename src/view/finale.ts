import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { COLS, ROWS } from '../core/types';
import { coinTexture, emptyStarTexture, goldStarTexture, heartTexture } from './art';
import { CELL } from './grid';
import { t, type Words } from '../lang';
import { backOut, easeOut, type Tweens } from './tween';
import { PINK_GLASS, PURPLE_GLASS, fit, letterSprites, orderLetters } from './glassText';

/** How a level ended. Each line of the message is short enough to fill the board. */
export interface Ending {
  lines: string[];
  /** Stars earned, from 1 to 3, or null when the level was lost. */
  stars: number | null;
  /** Gold earned, shown under the stars. */
  gold?: number;
}

/** The message of a level that was won. It stays on the board until it is cleared. */
export interface Won {
  /** Changes the gold under the stars, with a little hop. */
  pay: (gold: number) => void;
  clear: () => void;
}

/** What the board can say. The line ends at the bar. */
export const ENDINGS = {
  level: 'Level|complete!',
  chapter: 'Chapter|complete!',
  moves: 'Out of|moves!',
  love: 'Out of|love!',
  alarm: 'An alarm|rang!',
} satisfies Record<string, Words>;
export const linesOf = (ending: keyof typeof ENDINGS) => t(ENDINGS[ending]).split('|');

const WIDTH = COLS * CELL;
const HEIGHT = ROWS * CELL;
const LETTERS_AT = 250;
const LETTER_GAP = 45;
const LETTER_MS = 420;
export const STAR_GAP = 220;
const STAR_MS = 380;
const GOLD_MS = 380;
const LEAVE_MS = 220;
/** How long the message of a lost level stays, from first to last. */
const LOST_MS = 3000;
const FONT_SIZE = 210;
const LINE_HEIGHT = 185;
const HEARTS = 22;
/** The longest a heart waits to set off, and the slowest it floats, in units a millisecond. */
const HEART_WAIT_MS = 1300;
const HEART_SPEED = 0.3;
/** By then the last heart has left the board. */
const HEARTS_MS = HEART_WAIT_MS + (HEIGHT + 60) / HEART_SPEED;
const HEART_COLORS = [0xff5fae, 0xe0284f, 0xffb3d1, 0xfff4ec];

/** When the first star starts to land, just before the last letter settles. */
export const starsAt = ({ lines }: Ending) => LETTERS_AT + lines.join('').length * LETTER_GAP + LETTER_MS * 0.6;
/** When the gold starts to land, after the last star. */
const goldAt = (ending: Ending) => starsAt(ending) + (ending.stars ?? 0) * STAR_GAP + 120;
/** When everything has landed, or a lost level's message has been read. */
const lengthOf = (ending: Ending) => (ending.stars === null ? LOST_MS - LEAVE_MS : goldAt(ending) + GOLD_MS);

const part = (ms: number, from: number, length: number) => Math.min(1, Math.max(0, (ms - from) / length));

/**
 * The end of a level: the board dims and the message lands on it letter by letter. After a win, the stars follow and
 * hearts float up behind, and all of it stays on the board. It is over early if `skip` resolves.
 */
export async function playFinale(layer: Container, tweens: Tweens, ending: Ending, calm: boolean, skip: Promise<void>, onStar: (x: number, y: number) => void): Promise<Won | null> {
  const { stars } = ending;
  const won = stars !== null;
  const scene = new Container();
  const veil = new Graphics().rect(-CELL, -CELL, WIDTH + CELL * 2, HEIGHT + CELL * 2).fill(0x2f0820);
  scene.addChild(veil);
  layer.addChild(scene);

  const hearts = won && !calm ? Array.from({ length: HEARTS }, (_, i) => floatingHeart(scene, i)) : [];
  const letters = spell(scene, ending.lines, won);
  const row = won ? starRow(scene, stars) : [];
  const purse = ending.gold ? goldRow(scene, ending.gold) : null;
  const firstStar = starsAt(ending);
  const firstGold = goldAt(ending);
  const total = lengthOf(ending);
  let landed = 0;
  let over = false;

  const draw = (ms: number) => {
    veil.alpha = 0.66 * part(ms, 0, 300);
    for (const [i, { sprite, x, y }] of letters.entries()) {
      const t = part(ms, LETTERS_AT + (calm ? 0 : i * LETTER_GAP), LETTER_MS);
      sprite.alpha = Math.min(1, t * 4);
      if (calm) continue;
      // Once they have all landed after a win, a wave runs through the letters.
      const wave = won ? Math.sin(Math.PI * part(ms, firstStar + i * LETTER_GAP, 320)) : 0;
      sprite.position.set(x, y - (won ? 0 : 260 * (1 - backOut(t))) - 22 * wave);
      if (won) sprite.scale.set(Math.max(0.001, backOut(t)));
      sprite.rotation = (won ? 0.5 : 0.25) * (1 - easeOut(t)) * (i % 2 ? 1 : -1);
    }
    for (const [i, star] of row.entries()) {
      const t = part(ms, firstStar + i * STAR_GAP, STAR_MS);
      star.alpha = Math.min(1, t * 4);
      if (!calm) {
        star.scale.set(Math.max(0.001, 2 - backOut(t)));
        star.rotation = -0.8 * (1 - easeOut(t));
      }
      if (t > 0.4 && landed === i) {
        landed++;
        onStar(star.x, star.y);
      }
    }
    if (purse) {
      const t = part(ms, firstGold, GOLD_MS);
      purse.row.alpha = Math.min(1, t * 4);
      if (!calm) purse.row.scale.set(Math.max(0.001, backOut(t)));
    }
  };
  draw(0);
  if (hearts.length) void tweens.to(HEARTS_MS, (t) => {
    if (!scene.destroyed) for (const heart of hearts) heart(t * HEARTS_MS);
  }, { ease: (t) => t });
  const played = tweens.to(total, (t) => {
    if (!over) draw(t * total);
  }, { ease: (t) => t });
  await Promise.race([played, skip]);
  if (won) {
    if (!over) draw(total);
    over = true;
    return {
      pay: (gold) => {
        if (!purse || scene.destroyed) return;
        purse.show(gold);
        onStar(purse.row.x, purse.row.y);
        if (!calm) void tweens.to(GOLD_MS, (t) => {
          if (!scene.destroyed) purse.row.scale.set(1 + 0.25 * Math.sin(Math.PI * t));
        });
      },
      clear: () => {
        if (!scene.destroyed) scene.destroy({ children: true });
      },
    };
  }
  over = true;
  // The dialog can open while this fades away under it.
  void tweens.to(LEAVE_MS, (t) => (scene.alpha = 1 - t)).then(() => scene.destroy({ children: true }));
  return null;
}

const sizeOf = (lines: string[]) => fit(lines, FONT_SIZE, WIDTH - 70);

/** Asks for every ending to be painted ahead of time, the likeliest first. */
export function orderEndings() {
  for (const ending of Object.keys(ENDINGS) as (keyof typeof ENDINGS)[]) {
    const lines = linesOf(ending);
    const glass = ending === 'level' || ending === 'chapter' ? PINK_GLASS : PURPLE_GLASS;
    for (const line of lines) orderLetters(line, sizeOf(lines), glass);
  }
}

/** The letters of the message, each on its own. */
function spell(scene: Container, lines: string[], won: boolean) {
  const size = sizeOf(lines);
  const middle = HEIGHT / 2 - (won ? 100 : 0);
  return lines.flatMap((line, l) => {
    const y = middle + (l - (lines.length - 1) / 2) * LINE_HEIGHT;
    return letterSprites(line, size, won ? PINK_GLASS : PURPLE_GLASS).map(({ sprite, x: along }) => {
      const x = WIDTH / 2 + along;
      sprite.position.set(x, y);
      scene.addChild(sprite);
      return { sprite, x, y };
    });
  });
}

/** Three stars under the message. The ones not earned stay dark. */
function starRow(scene: Container, earned: number) {
  return [0, 1, 2].map((i) => {
    const on = i < earned;
    const picture = new Sprite({ texture: on ? goldStarTexture() : emptyStarTexture(), anchor: 0.5 });
    // The star fills 100 of the texture's 120 units.
    picture.setSize(130 * 1.2);
    const star = new Container({ children: [picture] });
    star.position.set(WIDTH / 2 + (i - 1) * 145, HEIGHT / 2 + (i === 1 ? 185 : 165));
    return scene.addChild(star);
  });
}

/** The gold earned, under the stars: a coin and the amount, centred together. */
function goldRow(scene: Container, gold: number) {
  const coin = new Sprite({ texture: coinTexture(), anchor: 0.5 });
  // The coin fills 100 of the texture's 120 units.
  coin.setSize(76 * 1.2);
  const amount = new Text({
    text: '',
    resolution: 2,
    anchor: { x: 0, y: 0.5 },
    style: { fontFamily: 'Outfit Variable, sans-serif', fontWeight: '800', fontSize: 80, fill: 0xffe27a, stroke: { color: 0x5a1236, width: 12, join: 'round' } },
  });
  const row = scene.addChild(new Container({ children: [coin, amount] }));
  row.position.set(WIDTH / 2, HEIGHT / 2 + 318);
  const show = (n: number) => {
    amount.text = `+${n}`;
    const wide = 76 + 8 + amount.width;
    coin.x = 38 - wide / 2;
    amount.x = 84 - wide / 2;
  };
  show(gold);
  return { row, show };
}

/** A heart that drifts up the board. Returns what moves it. */
function floatingHeart(scene: Container, i: number) {
  const size = 0.7 + Math.random() * 1.3;
  const heart = new Sprite({ texture: heartTexture(), anchor: 0.5, tint: HEART_COLORS[i % HEART_COLORS.length], scale: size, alpha: 0 });
  scene.addChild(heart);
  // Spread evenly, with a little chance, so no part of the board is left empty.
  const x = ((((i * 7) % HEARTS) + Math.random()) / HEARTS) * WIDTH;
  const wait = 200 + Math.random() * (HEART_WAIT_MS - 200);
  const speed = HEART_SPEED + Math.random() * 0.25;
  const sway = Math.random() * Math.PI * 2;
  return (ms: number) => {
    const age = Math.max(0, ms - wait);
    const y = HEIGHT + 60 - age * speed;
    heart.position.set(x + 26 * Math.sin(age / 380 + sway), y);
    heart.rotation = 0.25 * Math.sin(age / 300 + sway);
    heart.alpha = 0.85 * part(y, 0, 200);
  };
}
