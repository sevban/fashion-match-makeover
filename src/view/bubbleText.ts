import { CanvasSource, Container, Sprite, Texture } from 'pixi.js';

/** The font of the big messages on the board. */
export const BUBBLE_FONT = 'Chewy';

/** The colours of a message, as CSS colours. */
export interface Candy {
  /** The face of the letters, from top to bottom. */
  top: string;
  middle: string;
  bottom: string;
  /** Light that catches the upper edge, and shade along the lower one. */
  light: string;
  shade: string;
  /** The thin line around the face, and the thick side under it. */
  rim: string;
  side: string;
  /** The font size its letters are painted at, in units of the board. */
  size: number;
}

interface Glyph {
  letter: string;
  /** Its middle, and the baseline it stands on. */
  x: number;
  y: number;
}

export const GOLD_CANDY: Candy = { top: '#fff3a0', middle: '#ffc928', bottom: '#ff8a1c', light: '#fffbe0', shade: '#d9480f', rim: '#fff6e0', side: '#7d1048', size: 150 };
export const PINK_CANDY: Candy = { top: '#ffb3dc', middle: '#ff5cae', bottom: '#e81f7c', light: '#fff0f8', shade: '#a80850', rim: '#ffffff', side: '#7a0f58', size: 190 };
/** For a lost level. */
export const MAUVE_CANDY: Candy = { top: '#e9d3f5', middle: '#b48ad0', bottom: '#8255a8', light: '#fbf2ff', shade: '#4d2673', rim: '#f3e4fb', side: '#431a55', size: 200 };

/** All in parts of the font size. */
const PUFF = 0.03;
const RIM = 0.1;
const SIDE = 0.23;
const DEPTH = 0.075;
/** Room a letter needs around it for its edges and shadow. */
const BLEED = 0.32;
/** From the baseline up to the middle of a letter, and the height of a line's sheet. */
const MIDDLE = 0.34;
const TALL = 1.7;
/** Room between letters, so that their puffy faces only just touch. */
const SPACING = 0.07;
/** From one line of a message to the next. */
const LINE_GAP = 1.02;
/** Texture pixels for each unit of the board. */
const SHARPNESS = 1.5;
/** Blurs are slow to draw, and look the same on a sheet with half the pixels each way. */
const SOFT = SHARPNESS / 2;

type Ctx = CanvasRenderingContext2D;

function sheet(width: number, height: number, sharpness = SHARPNESS): Ctx {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * sharpness);
  canvas.height = Math.ceil(height * sharpness);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(sharpness, sharpness);
  return ctx;
}

const textureOf = (ctx: Ctx) => new Texture({ source: new CanvasSource({ resource: ctx.canvas, resolution: SHARPNESS }) });

const fontOf = (size: number) => `${size}px ${BUBBLE_FONT}, sans-serif`;

let ruler: Ctx | undefined;
function widthOf(letter: string, size: number): number {
  ruler ??= sheet(1, 1);
  ruler.font = fontOf(size);
  return ruler.measureText(letter).width + SPACING * size;
}

/** The letters of a line in order, with where the middle of each lies from the line's left end. Spaces are left out. */
export function setLine(line: string, size: number): { width: number; letters: { letter: string; x: number }[] } {
  let width = 0;
  const letters = [...line].map((letter) => {
    const own = widthOf(letter, size);
    width += own;
    return { letter, x: width - own / 2 };
  });
  return { width, letters: letters.filter(({ letter }) => letter !== ' ') };
}

/** Draws the letter, made fatter all round by `grow` parts of the font size. A negative one makes it thinner. */
function write(ctx: Ctx, { letter, x, y }: Glyph, size: number, color: string | CanvasGradient, grow: number, dy = 0) {
  ctx.save();
  ctx.font = fontOf(size);
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineWidth = Math.abs(grow) * 2 * size;
  ctx.fillText(letter, x, y + dy * size);
  if (grow < 0) ctx.globalCompositeOperation = 'destination-out';
  if (grow) ctx.strokeText(letter, x, y + dy * size);
  ctx.restore();
}

/** Lays one sheet over another of the same shape. */
function lay(onto: Ctx, from: Ctx, how: GlobalCompositeOperation = 'source-over', alpha = 1) {
  onto.save();
  onto.setTransform(1, 0, 0, 1, 0, 0);
  onto.globalCompositeOperation = how;
  onto.globalAlpha = alpha;
  onto.drawImage(from.canvas, 0, 0, onto.canvas.width, onto.canvas.height);
  onto.restore();
}

/** Gives the memory of finished sheets back at once. Phones can be slow to do it. */
function discard(...sheets: Ctx[]) {
  for (const { canvas } of sheets) canvas.width = canvas.height = 0;
}

/** Lays a blurred, coloured copy of a soft sheet over another. The lengths are in units of the board. */
function blur(onto: Ctx, from: Ctx, color: string, spread: number, dy: number) {
  onto.save();
  onto.shadowColor = color;
  onto.shadowBlur = spread * SOFT;
  onto.shadowOffsetY = dy * SOFT;
  lay(onto, from);
  onto.restore();
}

/** What lies behind the faces: a soft shadow, the thick side and the rim. */
function paintEdges(glyph: Glyph, size: number, width: number, height: number, { rim, side }: Candy): Ctx {
  const ctx = sheet(width, height);
  // Each copy is a little higher than the last, and together they make the side.
  for (let i = 3; i >= 0; i--) write(ctx, glyph, size, side, SIDE / 2, (DEPTH * i) / 3);
  const [shape, shadow] = [sheet(width, height, SOFT), sheet(width, height, SOFT)];
  lay(shape, ctx);
  blur(shadow, shape, 'rgba(40, 4, 30, .5)', 0.09 * size, 0.05 * size);
  write(ctx, glyph, size, rim, RIM / 2);
  lay(ctx, shadow, 'destination-over');
  discard(shape, shadow);
  return ctx;
}

/** The puffy faces: lit from above, shaded below, with a gleam near the top of every stroke. */
function paintFaces(glyph: Glyph, size: number, width: number, height: number, candy: Candy): Ctx {
  const ctx = sheet(width, height);
  const fill = ctx.createLinearGradient(0, glyph.y - 0.78 * size, 0, glyph.y + 0.06 * size);
  fill.addColorStop(0, candy.top);
  fill.addColorStop(0.5, candy.middle);
  fill.addColorStop(1, candy.bottom);
  write(ctx, glyph, size, fill, PUFF);

  // Everything but the letters. Its shadow falls inside them, which is what rounds their edges off.
  const around = sheet(width, height, SOFT);
  around.fillRect(0, 0, width, height);
  lay(around, ctx, 'destination-out');
  const relief = sheet(width, height, SOFT);
  blur(relief, around, candy.shade, 0.11 * size, -0.075 * size);
  blur(relief, around, candy.shade, 0.035 * size, -0.03 * size);
  blur(relief, around, candy.light, 0.045 * size, 0.035 * size);
  blur(relief, around, candy.light, 0.015 * size, 0.012 * size);
  // The sheet's own black surroundings go, and only the shadows inside the letters stay.
  lay(relief, around, 'destination-out');
  lay(ctx, relief, 'source-atop');

  // A thinner copy of the letters, less the same copy a little lower, leaves a gleam along the top of each stroke.
  const gleam = sheet(width, height);
  write(gleam, glyph, size, '#fff', -0.028);
  const lower = sheet(width, height);
  write(lower, glyph, size, '#fff', -0.012, 0.052);
  lay(gleam, lower, 'destination-out');
  lay(ctx, gleam, 'source-atop', 0.9);
  discard(around, relief, gleam, lower);
  return ctx;
}

/** One letter, as an edge to put under all its neighbours and a face to put over them. Both are centred on the letter. */
interface Bubble {
  edge: Texture;
  face: Texture;
}

const painted = new Map<string, Bubble>();
const nameOf = (letter: string, candy: Candy) => candy.middle + letter;

/** Each letter is painted once and kept, because painting is slow and messages repeat. */
function bubble(letter: string, candy: Candy): Bubble {
  const name = nameOf(letter, candy);
  let made = painted.get(name);
  if (!made) {
    const size = candy.size;
    const width = widthOf(letter, size) + BLEED * 2 * size;
    const height = TALL * size;
    const glyph = { letter, x: width / 2, y: height / 2 + MIDDLE * size };
    made = { edge: textureOf(paintEdges(glyph, size, width, height, candy)), face: textureOf(paintFaces(glyph, size, width, height, candy)) };
    painted.set(name, made);
  }
  return made;
}

/** Paints one letter that `text` will need, ahead of time. Returns false when there was nothing left to paint. */
export function paintAhead(text: string, candy: Candy): boolean {
  const letter = [...text].find((l) => l !== ' ' && !painted.has(nameOf(l, candy)));
  if (letter) bubble(letter, candy);
  return letter !== undefined;
}

export function letterSprites(letter: string, size: number, candy: Candy): { edge: Sprite; face: Sprite } {
  const { edge, face } = bubble(letter, candy);
  const make = (texture: Texture) => {
    const sprite = new Sprite({ texture, anchor: 0.5 });
    sprite.scale.set(size / candy.size);
    return sprite;
  };
  return { edge: make(edge), face: make(face) };
}

/**
 * A whole message centred on 0,0, wrapped to fit `room`, and smaller if one word is still too long.
 * Its letters lean a little, each its own way.
 */
export function bubbleMessage(message: string, room: number, candy: Candy): Container {
  const words = message.split(' ');
  const size = Math.min(candy.size, ...words.map((word) => (candy.size * room) / setLine(word, candy.size).width));
  const lines: string[] = [];
  for (const word of words) {
    const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && setLine(longer, size).width <= room) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  const [edges, faces] = [new Container(), new Container()];
  for (const [l, line] of lines.entries()) {
    const { width, letters } = setLine(line, size);
    for (const [i, { letter, x }] of letters.entries()) {
      const { edge, face } = letterSprites(letter, size, candy);
      const lean = i % 2 ? 1 : -1;
      for (const sprite of [edge, face]) {
        sprite.position.set(x - width / 2, ((l - (lines.length - 1) / 2) * LINE_GAP + 0.02 * lean) * size);
        sprite.rotation = 0.045 * lean;
      }
      edges.addChild(edge);
      faces.addChild(face);
    }
  }
  const whole = new Container({ children: [edges, faces] });
  // As one picture, it fades without its letters showing through each other.
  whole.cacheAsTexture({ resolution: SHARPNESS, antialias: true });
  return whole;
}
