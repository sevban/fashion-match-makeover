import { CanvasSource, Sprite, Texture } from 'pixi.js';
import { CASING, FATTEN, glaze, type Glass } from './glassLetters';

export const PINK_GLASS: Glass = { top: [255, 140, 200], middle: [250, 40, 140], bottom: [196, 0, 98], glow: [255, 150, 205], dark: [74, 8, 48], pale: [255, 205, 228] };
/** For a lost level. */
export const PURPLE_GLASS: Glass = { top: [205, 165, 240], middle: [138, 84, 200], bottom: [82, 34, 140], glow: [205, 165, 250], dark: [40, 14, 70], pale: [232, 214, 250] };

/** Texture pixels for each unit of the board. */
const SHARPNESS = 1.5;
/** The sheet a line is painted on, in parts of the font size: the room at each end for swashes, its height, and where the letters stand. */
const MARGIN = 0.45;
const TALL = 1.6;
const BASELINE = 1.08;
/** From the baseline up to the middle of a line. */
const MIDDLE = 0.33;
const LINE_GAP = 0.95;
const MESSAGE_SIZE = 180;

type Ctx = CanvasRenderingContext2D;
type Work<T> = Generator<void, T>;

/** A sheet measured in units of the board. */
function sheet(width: number, height: number): Ctx {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * SHARPNESS);
  canvas.height = Math.ceil(height * SHARPNESS);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(SHARPNESS, SHARPNESS);
  return ctx;
}

/** Gives the memory of a finished sheet back at once. Phones can be slow to do it. */
const discard = ({ canvas }: Ctx) => void (canvas.width = canvas.height = 0);

const textureOf = (ctx: Ctx) => new Texture({ source: new CanvasSource({ resource: ctx.canvas, resolution: SHARPNESS }) });

const fontOf = (size: number) => `${size}px Lobster, serif`;

let ruler: Ctx | undefined;

interface Placed {
  letter: string;
  /** Its left end and its width, from the left end of the line. */
  x: number;
  width: number;
}

/**
 * Where each letter of a line goes. They are measured and drawn one by one, because Lobster draws some pairs, such as
 * "of", as one narrower shape.
 */
function place(line: string, size: number): { width: number; letters: Placed[] } {
  ruler ??= sheet(1, 1);
  ruler.font = fontOf(size);
  let end = 0;
  const letters = [...line].map((letter) => {
    const width = ruler!.measureText(letter).width;
    end += width;
    return { letter, x: end - width, width };
  });
  return { width: end, letters: letters.filter(({ letter }) => letter !== ' ') };
}

/** The largest size, up to `largest`, at which every line fits in `room`. */
export const fit = (lines: string[], largest: number, room: number) => Math.min(largest, ...lines.map((line) => (largest * room) / place(line, largest).width));

function* paintLine(line: string, size: number, glass: Glass): Work<Ctx> {
  const { width, letters } = place(line, size);
  const ctx = sheet(width + MARGIN * 2 * size, TALL * size);
  ctx.font = fontOf(size);
  for (const { letter, x } of letters) ctx.fillText(letter, MARGIN * size + x, BASELINE * size);
  const image = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  yield;
  yield* glaze(image, size * SHARPNESS, BASELINE * size * SHARPNESS, glass);
  ctx.putImageData(image, 0, 0);
  return ctx;
}

/** A whole message on one texture, wrapped to fit `room`, and smaller if one word is still too long. */
function* paintMessage(message: string, room: number): Work<Texture> {
  const words = message.split(' ');
  const size = fit(words, MESSAGE_SIZE, room);
  const lines: string[] = [];
  for (const word of words) {
    const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && place(longer, size).width <= room) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  const widest = Math.max(...lines.map((line) => place(line, size).width));
  const height = (TALL + (lines.length - 1) * LINE_GAP) * size;
  const ctx = sheet(widest + MARGIN * 2 * size, height);
  ctx.shadowColor = 'rgba(40, 4, 30, .6)';
  ctx.shadowBlur = 0.1 * size * SHARPNESS;
  ctx.shadowOffsetY = 0.05 * size * SHARPNESS;
  for (const [l, line] of lines.entries()) {
    const painted = yield* paintLine(line, size, PINK_GLASS);
    const width = painted.canvas.width / SHARPNESS;
    // The middle of the lines falls on the middle of the sheet.
    const y = height / 2 + (l - (lines.length - 1) / 2) * LINE_GAP * size - (BASELINE - MIDDLE) * size;
    ctx.drawImage(painted.canvas, (widest + MARGIN * 2 * size - width) / 2, y, width, painted.canvas.height / SHARPNESS);
    discard(painted);
    yield;
  }
  return textureOf(ctx);
}

/** One letter cut out of a line. */
interface Cut {
  texture: Texture;
  /** From the middle of the line to the middle of the letter. */
  x: number;
}

/**
 * The letters of a line, each on its own texture so that they can move. They are cut from one piece of glass and
 * overlap a little, so once they are side by side the joins don't show.
 */
function* paintLetters(line: string, size: number, glass: Glass): Work<Cut[]> {
  const whole = yield* paintLine(line, size, glass);
  const { width, letters } = place(line, size);
  const cuts: Cut[] = [];
  for (const { letter, x, width: own } of letters) {
    const ctx = sheet(own + MARGIN * 2 * size, TALL * size);
    ctx.font = fontOf(size);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2 * (CASING + FATTEN) * size + 4 / SHARPNESS;
    ctx.fillText(letter, MARGIN * size, BASELINE * size);
    ctx.strokeText(letter, MARGIN * size, BASELINE * size);
    ctx.globalCompositeOperation = 'source-in';
    // Pixel for pixel, or the glass would blur.
    const left = Math.round(x * SHARPNESS) / SHARPNESS;
    ctx.drawImage(whole.canvas, -left, 0, whole.canvas.width / SHARPNESS, whole.canvas.height / SHARPNESS);
    cuts.push({ texture: textureOf(ctx), x: left + ctx.canvas.width / SHARPNESS / 2 - MARGIN * size - width / 2 });
    yield;
  }
  discard(whole);
  return cuts;
}

/** Things being painted, or painted and waiting to be used, in the order they were asked for. */
const jobs = new Map<string, { work: Work<unknown>; made?: unknown }>();

function order<T>(name: string, start: () => Work<T>) {
  if (!jobs.has(name)) jobs.set(name, { work: start() });
}

function step(job: { work: Work<unknown>; made?: unknown }): boolean {
  const { done, value } = job.work.next();
  if (done) job.made = value;
  return !done;
}

/** Finishes a job at once, if there wasn't time to do it before. */
function finish<T>(name: string, start: () => Work<T>): T {
  order(name, start);
  const job = jobs.get(name)!;
  while (job.made === undefined && step(job));
  return job.made as T;
}

/** Forgets what has been asked for and not finished, because the language has changed. */
export function dropUnpainted() {
  for (const [name, job] of jobs) if (job.made === undefined) jobs.delete(name);
}

/** Spends about `ms` on what has been asked for ahead of time. */
export function paintAhead(ms: number) {
  const until = performance.now() + ms;
  for (const job of jobs.values()) {
    while (job.made === undefined) {
      if (performance.now() >= until) return;
      step(job);
    }
  }
}

export const orderMessage = (message: string, room: number) => order(message, () => paintMessage(message, room));

/** The message, centred on 0,0. Its texture is its own, and goes with it. */
export function messageSprite(message: string, room: number): Sprite {
  const texture = finish(message, () => paintMessage(message, room));
  jobs.delete(message);
  return new Sprite({ texture, anchor: 0.5 });
}

export const orderLetters = (line: string, size: number, glass: Glass) => order(`${line} ${size}`, () => paintLetters(line, size, glass));

/** The letters of a line. Their textures are kept for the next time. */
export const letterSprites = (line: string, size: number, glass: Glass): { sprite: Sprite; x: number }[] =>
  finish(`${line} ${size}`, () => paintLetters(line, size, glass)).map(({ texture, x }) => ({
    // Turns and grows about the middle of the letter, not of its texture.
    sprite: new Sprite({ texture, anchor: { x: 0.5, y: (BASELINE - MIDDLE) / TALL } }),
    x,
  }));
