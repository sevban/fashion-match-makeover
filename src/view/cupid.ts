import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { COLS, ROWS } from '../core/types';
import { cupidTextures, glowTexture } from './art';
import { ARROW_HEIGHT, ARROW_LENGTH } from './cupidArt';
import { CELL } from './grid';
import { backOut, easeInOut, easeOut, type Tweens } from './tween';

/** How much faster everything here plays than the times below say. */
const SPEED = 1.2;

/** The big heart swells up, beats twice, is hit by Cupid's arrow and bursts into little hearts. The message shows after that. */
const BEATS_MS = [430, 730];
/** When the arrow leaves, and when its point meets the heart. */
const ARROW_MS = 1000;
const HIT_MS = 1130;
const BURST_MS = 1580;
const CUPID_MS = 1720;
/** The little hearts are still falling while the message is up. */
const RAIN_MS = 1500;
/** When each part really happens, in milliseconds from the start, for its sounds. */
export const CUPID_CUES = {
  beats: BEATS_MS.map((at) => at / SPEED),
  arrow: ARROW_MS / SPEED,
  burst: BURST_MS / SPEED,
  message: CUPID_MS / SPEED,
};
/** Without motion, the picture only fades in and out. */
const CALM_FADE_MS = 200;

const WIDTH = COLS * CELL;
const HEIGHT = ROWS * CELL;
const HEART = 570;
/** The arrow flies up to the right. */
const AIM = -0.62;
/** Along the arrow's path from the middle of the heart: where it goes in, where its middle comes to rest, and where that starts. */
const WOUND = -130;
const REST = 62;
const START = -1250;
const BITS = 64;

const part = (ms: number, from: number, length: number) => Math.min(1, Math.max(0, (ms - from) / length));

/** Plays it in the middle of the board. Resolves when the message can show. */
export async function playCupid(layer: Container, tweens: Tweens, calm: boolean) {
  const scene = new Container();
  scene.position.set(WIDTH / 2, HEIGHT / 2);
  layer.addChild(scene);
  const { heart: heartTexture, arrow: arrowTexture, bits } = cupidTextures();

  const glow = new Sprite({ texture: glowTexture(), anchor: 0.5, tint: 0xff5b8d, blendMode: 'add', alpha: 0 });
  const rings = new Graphics();
  const heart = new Sprite({ texture: heartTexture, anchor: 0.5 });
  const size = HEART / heartTexture.width;
  // The arrow is drawn twice: behind the heart, and in front of it as far as the place where it goes in.
  const behind = arrowSprite(arrowTexture);
  const before = arrowSprite(arrowTexture);
  const outside = new Graphics().rect(START * 2, -ARROW_HEIGHT, WOUND - START * 2, ARROW_HEIGHT * 2).fill(0xffffff);
  const wound = new Graphics().ellipse(WOUND, 0, 9, 21).fill({ color: 0x6d0526, alpha: 0.85 });
  const back = new Container({ children: [behind], rotation: AIM });
  const front = new Container({ children: [wound, before, outside], rotation: AIM });
  before.mask = outside;
  // The heart and its arrow shake as one.
  const target = new Container({ children: [back, heart, front] });
  scene.addChild(glow, rings, target);

  if (calm) {
    heart.scale.set(size);
    behind.x = before.x = REST;
    await tweens.to(CUPID_MS / SPEED, (t) => {
      const ms = t * CUPID_MS;
      scene.alpha = part(ms, 0, CALM_FADE_MS) * (1 - part(ms, CUPID_MS - CALM_FADE_MS, CALM_FADE_MS));
    }, { ease: (t) => t });
    scene.destroy({ children: true });
    return;
  }

  const draw = (ms: number) => {
    const beat = BEATS_MS.reduce((sum, at) => sum + thump(ms - at), 0);
    const flight = part(ms, ARROW_MS, HIT_MS - ARROW_MS);
    // The point meets the heart at HIT_MS. The arrow then drives on through and shudders to a stop.
    const reach = WOUND - ARROW_LENGTH / 2;
    const through = easeOut(part(ms, HIT_MS, 110));
    const since = Math.max(0, ms - HIT_MS);
    const shudder = since ? Math.exp(-since / 110) * Math.sin(since / 17) : 0;
    behind.x = before.x = START + (reach - START) * flight + (REST - reach) * through;
    behind.visible = before.visible = ms >= ARROW_MS;
    behind.rotation = before.rotation = 0.03 * shudder;
    wound.visible = ms >= HIT_MS;

    const jolt = 46 * Math.exp(-since / 130) * Math.sin(Math.min(Math.PI, since / 60)) * (since ? 1 : 0);
    target.position.set(jolt * Math.cos(AIM), jolt * Math.sin(AIM));
    target.rotation = 0.05 * shudder;
    // It draws itself in, then swells until it bursts.
    const strain = part(ms, BURST_MS - 230, 230);
    const swell = -0.1 * Math.sin(Math.PI * Math.min(1, strain * 1.6)) + 0.24 * strain ** 3;
    const grow = Math.max(0.001, backOut(part(ms, 0, 380)));
    target.scale.set(grow * (1 + 0.13 * beat + swell));
    heart.scale.set(size * (1 + 0.07 * shudder), size * (1 - 0.07 * shudder));
    target.alpha = part(ms, 0, 90);

    glow.setSize(HEART * (1.55 + 0.5 * beat + strain));
    glow.alpha = 0.75 * easeInOut(part(ms, 0, 300)) + 0.25 * strain;
    rings.clear();
    for (const at of BEATS_MS) ring(rings, part(ms, at, 420), 330, 430, 9);
    ring(rings, part(ms, HIT_MS, 300), 260, 400, 14);
  };
  draw(0);
  await tweens.to(BURST_MS / SPEED, (t) => draw(t * BURST_MS), { ease: (t) => t });

  target.destroy({ children: true });
  const rain = Array.from({ length: BITS }, (_, i) => fallingHeart(scene, bits[i % bits.length], i));
  // It goes on under the message, so nothing waits for it.
  void tweens
    .to(RAIN_MS / SPEED, (t) => {
      const ms = t * RAIN_MS;
      for (const bit of rain) bit(ms);
      glow.setSize(HEART * (2.5 + easeOut(part(ms, 0, 260))));
      glow.alpha = 1 - part(ms, 0, 300);
      rings.clear();
      ring(rings, part(ms, 0, 420), 200, 620, 26);
      ring(rings, part(ms, 90, 420), 120, 520, 12);
    }, { ease: (t) => t })
    .then(() => scene.destroy({ children: true }));
  await tweens.after((CUPID_MS - BURST_MS) / SPEED);
}

/** One heartbeat: a hard push and a softer one after it. */
function thump(ms: number) {
  const push = (from: number, length: number) => Math.sin(Math.PI * easeOut(part(ms, from, length)));
  return push(0, 150) + 0.5 * push(130, 170);
}

function arrowSprite(texture: Texture) {
  const sprite = new Sprite({ texture, anchor: 0.5 });
  sprite.setSize(ARROW_LENGTH, ARROW_HEIGHT);
  return sprite;
}

function ring(g: Graphics, t: number, from: number, to: number, width: number) {
  if (t > 0 && t < 1) g.circle(0, 0, from + (to - from) * easeOut(t)).stroke({ width: width * (1 - t) + 1, color: 0xffd3e4, alpha: 0.9 * (1 - t) });
}

/** A piece of the big heart, thrown out in its own direction and then falling. Returns what moves it. */
function fallingHeart(scene: Container, texture: Texture, i: number) {
  const across = 34 + Math.random() ** 2 * 80;
  const bit = new Sprite({ texture, anchor: 0.5 });
  bit.setSize(across);
  const full = bit.scale.x;
  scene.addChild(bit);
  // Round the circle in even steps, with a little chance, so that they fly to every side.
  const angle = ((i + Math.random()) / BITS) * Math.PI * 2;
  const start = Math.random() * HEART * 0.3;
  const speed = 0.35 + Math.random() * 0.95;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const spin = (Math.random() - 0.5) * 0.006;
  const lean = (Math.random() - 0.5) * 0.8;
  const life = RAIN_MS * (0.6 + 0.4 * Math.random());
  return (ms: number) => {
    // Air slows them down, and then they drift to the ground.
    const out = start + speed * 330 * (1 - Math.exp(-ms / 330));
    bit.position.set(cos * out, sin * out - 0.16 * ms + 0.00042 * ms * ms);
    bit.rotation = lean + spin * ms;
    bit.scale.set(full * (0.5 + 0.5 * easeOut(part(ms, 0, 160))) * (1 - 0.4 * part(ms, life - 350, 350)));
    bit.alpha = 1 - part(ms, life - 350, 350);
  };
}
