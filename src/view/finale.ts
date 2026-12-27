import { CanvasTextMetrics, Container, Graphics, Sprite, Text, TextStyle } from 'pixi.js';
import { COLS, ROWS } from '../core/types';
import { goldStarTexture, heartTexture } from './art';
import { CELL } from './grid';
import { backOut, easeOut, type Tweens } from './tween';

/** How a level ended. Each line of the message is short enough to fill the board. */
export interface Ending {
  lines: [string, string];
  /** Stars earned, from 1 to 3, or null when the level was lost. */
  stars: number | null;
}

const WIDTH = COLS * CELL;
const HEIGHT = ROWS * CELL;
const LETTERS_AT = 250;
const LETTER_GAP = 45;
const LETTER_MS = 420;
export const STAR_GAP = 220;
const STAR_MS = 380;
/** Time to read the message once everything has landed. */
const HOLD_MS = 900;
const LEAVE_MS = 220;
const FONT_SIZE = 180;
const LINE_HEIGHT = 158;
const HEARTS = 22;
const HEART_COLORS = [0xff5fae, 0xe0284f, 0xffb3d1, 0xfff4ec];
const COLORS = { won: { fill: 0xfff4ec, edge: 0xe0284f }, lost: { fill: 0xf0d3e4, edge: 0x6b2a58 } };

/** When the first star starts to land, just before the last letter settles. */
export const starsAt = ({ lines }: Ending) => LETTERS_AT + lines.join('').length * LETTER_GAP + LETTER_MS * 0.6;
const lengthOf = (ending: Ending) => starsAt(ending) + (ending.stars ?? 0) * STAR_GAP + HOLD_MS;

const part = (ms: number, from: number, length: number) => Math.min(1, Math.max(0, (ms - from) / length));

/**
 * The end of a level: the board dims and the message lands on it letter by letter. After a win, the stars follow and
 * hearts float up behind. It is over early if `skip` resolves.
 */
export async function playFinale(layer: Container, tweens: Tweens, ending: Ending, calm: boolean, skip: Promise<void>, onStar: (x: number, y: number) => void) {
  const { stars } = ending;
  const won = stars !== null;
  const scene = new Container();
  const veil = new Graphics().rect(-CELL, -CELL, WIDTH + CELL * 2, HEIGHT + CELL * 2).fill(0x2f0820);
  scene.addChild(veil);
  layer.addChild(scene);

  const hearts = won && !calm ? Array.from({ length: HEARTS }, (_, i) => floatingHeart(scene, i)) : [];
  const letters = spell(scene, ending.lines, won);
  const row = won ? starRow(scene, stars) : [];
  const firstStar = starsAt(ending);
  const total = lengthOf(ending);
  let landed = 0;
  let over = false;

  const draw = (ms: number) => {
    veil.alpha = 0.66 * part(ms, 0, 300);
    for (const heart of hearts) heart(ms);
    for (const [i, { parts, x, y }] of letters.entries()) {
      const t = part(ms, LETTERS_AT + (calm ? 0 : i * LETTER_GAP), LETTER_MS);
      // Once they have all landed after a win, a wave runs through the letters.
      const wave = won && !calm ? Math.sin(Math.PI * part(ms, firstStar + i * LETTER_GAP, 320)) : 0;
      for (const text of parts) {
        text.alpha = Math.min(1, t * 4);
        if (calm) continue;
        text.position.set(x, y - (won ? 0 : 260 * (1 - backOut(t))) - 22 * wave);
        if (won) text.scale.set(Math.max(0.001, backOut(t)));
        text.rotation = (won ? 0.5 : 0.25) * (1 - easeOut(t)) * (i % 2 ? 1 : -1);
      }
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
  };
  draw(0);
  const played = tweens.to(total, (t) => {
    if (!over) draw(t * total);
  }, { ease: (t) => t });
  await Promise.race([played, skip]);
  over = true;
  // The dialog can open while this fades away under it.
  void tweens.to(LEAVE_MS, (t) => (scene.alpha = 1 - t)).then(() => scene.destroy({ children: true }));
}

/** One text for each letter. The edges all lie under the fills, so no letter's edge cuts into the one beside it. */
function spell(scene: Container, lines: string[], won: boolean) {
  const { fill, edge } = won ? COLORS.won : COLORS.lost;
  const base = { fontFamily: 'Lobster, serif', padding: 30 };
  // Added up letter by letter, because Lobster draws some pairs, such as "of", as one narrower shape and the letters here are apart.
  const widthOf = (text: string, fontSize: number) => [...text].reduce((sum, letter) => sum + CanvasTextMetrics.measureText(letter, new TextStyle({ ...base, fontSize })).width, 0);
  const fontSize = Math.min(FONT_SIZE, ...lines.map((line) => (FONT_SIZE * (WIDTH - 70)) / widthOf(line, FONT_SIZE)));
  const [edges, fills] = [scene.addChild(new Container()), scene.addChild(new Container())];
  const middle = HEIGHT / 2 - (won ? 70 : 0);
  return lines.flatMap((line, l) => {
    const left = (WIDTH - widthOf(line, fontSize)) / 2;
    const y = middle + (l - (lines.length - 1) / 2) * LINE_HEIGHT;
    return [...line].flatMap((letter, i) => {
      if (letter === ' ') return [];
      const x = left + widthOf(line.slice(0, i + 1), fontSize) - widthOf(letter, fontSize) / 2;
      const make = (style: Partial<TextStyle>) => new Text({ text: letter, resolution: 2, anchor: 0.5, x, y, style: { ...base, fontSize, ...style } });
      const parts = [
        edges.addChild(make({ fill: edge, stroke: { color: edge, width: 28, join: 'round' } })),
        fills.addChild(make({ fill })),
      ];
      return [{ parts, x, y }];
    });
  });
}

/** Three stars under the message. The ones not earned stay dark. */
function starRow(scene: Container, earned: number) {
  return [0, 1, 2].map((i) => {
    const on = i < earned;
    const star = new Container();
    if (on) {
      const gold = new Sprite({ texture: goldStarTexture(), anchor: 0.5 });
      // The star fills 100 of the texture's 120 units.
      gold.setSize(130 * 1.2);
      star.addChild(gold);
    } else star.addChild(new Graphics().star(0, 0, 5, 58, 28).fill(0x7a4468).stroke({ color: 0xa8779a, width: 8, join: 'round' }));
    star.position.set(WIDTH / 2 + (i - 1) * 145, HEIGHT / 2 + (i === 1 ? 185 : 165));
    return scene.addChild(star);
  });
}

/** A heart that drifts up the board. Returns what moves it. */
function floatingHeart(scene: Container, i: number) {
  const size = 0.7 + Math.random() * 1.3;
  const heart = new Sprite({ texture: heartTexture(), anchor: 0.5, tint: HEART_COLORS[i % HEART_COLORS.length], scale: size, alpha: 0 });
  scene.addChild(heart);
  // Spread evenly, with a little chance, so no part of the board is left empty.
  const x = ((((i * 7) % HEARTS) + Math.random()) / HEARTS) * WIDTH;
  const wait = 200 + Math.random() * 1100;
  const speed = 0.3 + Math.random() * 0.25;
  const sway = Math.random() * Math.PI * 2;
  return (ms: number) => {
    const age = Math.max(0, ms - wait);
    const y = HEIGHT + 60 - age * speed;
    heart.position.set(x + 26 * Math.sin(age / 380 + sway), y);
    heart.rotation = 0.25 * Math.sin(age / 300 + sway);
    heart.alpha = 0.85 * part(y, 0, 200);
  };
}
