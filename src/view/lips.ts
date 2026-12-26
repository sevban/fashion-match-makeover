import { FillGradient, type Graphics } from 'pixi.js';

/** Sevban's kiss animation, on a 300x220 drawing with the mouth in the middle. */
const MIDDLE = { x: 150, y: 118 };
export const LIPS_WIDTH = 220;

const shade = (...stops: [offset: number, color: string][]) =>
  new FillGradient({ type: 'linear', start: { x: 0, y: 0 }, end: { x: 0, y: 1 }, textureSpace: 'local', colorStops: stops.map(([offset, color]) => ({ offset, color })) });

const UPPER = shade([0, '#ff1a1a'], [0.55, '#d90000'], [1, '#9e0000']);
const LOWER = shade([0, '#b80000'], [0.45, '#ff0d0d'], [0.85, '#d60000'], [1, '#8a0000']);
const LOWER_GLOSS = shade([0, 'rgba(255,154,154,.25)'], [0.65, 'rgba(255,229,229,.72)'], [1, 'rgba(255,255,255,.88)']);
const UPPER_GLOSS = shade([0, 'rgba(255,255,255,.55)'], [1, 'rgba(255,122,122,.1)']);

/** Each part puckered and relaxed, back to front: a start point, then curves as control, control, end. */
const PARTS: [fill: FillGradient | number, puckered: number[], relaxed: number[]][] = [
  // Where the lips press together. Without it the board shows through beside the mouth.
  [
    0x6e0000,
    [92, 112, 112, 100, 130, 96, 150, 96, 170, 96, 188, 100, 208, 112, 188, 124, 170, 130, 150, 130, 130, 130, 112, 124, 92, 112],
    [40, 115, 72, 104, 112, 102, 150, 102, 188, 102, 228, 104, 260, 115, 228, 122, 188, 126, 150, 126, 112, 126, 72, 122, 40, 115],
  ],
  // The open mouth.
  [
    0x140000,
    [134, 112, 134, 102, 141, 98, 150, 98, 159, 98, 166, 102, 166, 112, 166, 122, 159, 126, 150, 126, 141, 126, 134, 122, 134, 112],
    [114, 114, 126, 108, 138, 106, 150, 106, 162, 106, 174, 108, 186, 114, 174, 119, 162, 121, 150, 121, 138, 121, 126, 119, 114, 114],
  ],
  [
    LOWER,
    [92, 112, 102, 154, 124, 182, 150, 182, 176, 182, 198, 154, 208, 112, 188, 120, 170, 126, 150, 126, 130, 126, 112, 120, 92, 112],
    [40, 115, 68, 158, 106, 184, 150, 184, 194, 184, 232, 158, 260, 115, 228, 118, 188, 122, 150, 122, 112, 122, 72, 118, 40, 115],
  ],
  [
    UPPER,
    [92, 112, 100, 72, 115, 52, 128, 52, 138, 52, 144, 65, 150, 68, 156, 65, 162, 52, 172, 52, 185, 52, 200, 72, 208, 112, 190, 104, 170, 100, 150, 100, 130, 100, 110, 104, 92, 112],
    [40, 115, 62, 78, 92, 58, 112, 58, 130, 58, 142, 72, 150, 74, 158, 72, 170, 58, 188, 58, 208, 58, 238, 78, 260, 115, 232, 108, 192, 106, 150, 106, 108, 106, 68, 108, 40, 115],
  ],
  [
    LOWER_GLOSS,
    [116, 144, 128, 150, 172, 150, 184, 144, 190, 154, 180, 170, 150, 172, 120, 170, 110, 154, 116, 144],
    [92, 146, 112, 152, 188, 152, 208, 146, 216, 152, 204, 170, 150, 172, 96, 170, 84, 152, 92, 146],
  ],
  [
    UPPER_GLOSS,
    [106, 84, 114, 68, 122, 59, 130, 60, 123, 68, 114, 76, 106, 84],
    [72, 88, 86, 72, 102, 64, 118, 65, 106, 72, 88, 80, 72, 88],
  ],
  [
    UPPER_GLOSS,
    [194, 84, 186, 68, 178, 59, 170, 60, 177, 68, 186, 76, 194, 84],
    [228, 88, 214, 72, 198, 64, 182, 65, 194, 72, 212, 80, 228, 88],
  ],
];

/** `pucker` is 1 for a kiss and 0 for relaxed lips, and can overshoot either a little. */
export function drawLips(g: Graphics, pucker: number, scale: number) {
  for (const [fill, puckered, relaxed] of PARTS) {
    const p = relaxed.map((to, i) => (to + (puckered[i] - to) * pucker - (i % 2 ? MIDDLE.y : MIDDLE.x)) * scale);
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 6) g.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]);
    g.closePath().fill(fill);
  }
}
