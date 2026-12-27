/** Colours as red, green and blue, from 0 to 255. */
type Rgb = readonly [number, number, number];

/** The colours of glass letters. */
export interface Glass {
  /** The filling, from top to bottom. */
  top: Rgb;
  middle: Rgb;
  bottom: Rgb;
  /** Light that comes back out through the lower side of a stroke. */
  glow: Rgb;
  /** The dark and the pale parts of the clear glass around the filling. */
  dark: Rgb;
  pale: Rgb;
}

/** All in parts of the font size. */
export const FATTEN = 0.014;
const ROUND = 0.075;
/** How far the clear glass reaches past the filling. */
export const CASING = 0.052;
/** Rows worked out between pauses. */
const ROWS_AT_ONCE = 12;
const FAR = 1e10;

/** Where the light comes from: above, a little to the left, and in front. Then a fainter one from below. */
const KEY = [-0.4, -0.72, 0.57];
const FILL = [0.45, 0.76, 0.47];

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (from: number, to: number, v: number) => {
  const t = clamp((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** Squared distances along one row or column, after Felzenszwalb and Huttenlocher. Works in place. */
function spread(grid: Float32Array, start: number, step: number, n: number, f: Float32Array, v: Int32Array, z: Float32Array) {
  for (let q = 0; q < n; q++) f[q] = grid[start + q * step];
  v[0] = 0;
  z[0] = -FAR;
  z[1] = FAR;
  for (let q = 1, k = 0; q < n; q++) {
    let s: number;
    do {
      const r = v[k];
      s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2;
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = FAR;
  }
  for (let q = 0, k = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    grid[start + q * step] = f[v[k]] + (q - v[k]) ** 2;
  }
}

function* distances(grid: Float32Array, width: number, height: number) {
  const n = Math.max(width, height);
  const [f, v, z] = [new Float32Array(n), new Int32Array(n), new Float32Array(n + 1)];
  for (let x = 0; x < width; x++) {
    spread(grid, x, width, height, f, v, z);
    if (x % 24 === 23) yield;
  }
  for (let y = 0; y < height; y++) {
    spread(grid, y * width, 1, width, f, v, z);
    if (y % 24 === 23) yield;
  }
}

/** Averages each pixel with its neighbours, so that light runs evenly along the middle of a stroke. */
function* soften(grid: Float32Array, width: number, height: number, reach: number) {
  const line = new Float32Array(Math.max(width, height));
  const pass = (start: number, step: number, n: number) => {
    let sum = 0;
    const at = (i: number) => grid[start + Math.min(n - 1, Math.max(0, i)) * step];
    for (let i = -reach; i <= reach; i++) sum += at(i);
    for (let i = 0; i < n; i++) {
      line[i] = sum / (reach * 2 + 1);
      sum += at(i + reach + 1) - at(i - reach);
    }
    for (let i = 0; i < n; i++) grid[start + i * step] = line[i];
  };
  for (let y = 0; y < height; y++) pass(y * width, 1, width);
  yield;
  for (let x = 0; x < width; x++) pass(x, width, height);
  yield;
}

/**
 * Turns flat black letters into glass: a rounded, coloured filling inside a clear casing, lit from above.
 * `size` is the font size and `baseline` the line the letters stand on, both in pixels.
 * It pauses often, so that it can be spread over many frames.
 */
export function* glaze(image: ImageData, size: number, baseline: number, glass: Glass): Generator<void, void> {
  const { width, height, data } = image;
  const count = width * height;
  const outside = new Float32Array(count);
  const inside = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = data[i * 4 + 3] / 255;
    outside[i] = a === 0 ? FAR : Math.max(0, 0.5 - a) ** 2;
    inside[i] = a === 1 ? FAR : Math.max(0, a - 0.5) ** 2;
  }
  yield;
  yield* distances(outside, width, height);
  yield* distances(inside, width, height);
  // How deep inside the filling a pixel is, or how far outside when it is negative, in parts of the font size.
  const deep = inside;
  for (let i = 0; i < count; i++) deep[i] = (Math.sqrt(inside[i]) - Math.sqrt(outside[i])) / size + FATTEN;
  yield* soften(deep, width, height, 1);
  const even = deep.slice();
  const reach = Math.max(1, Math.round(size * 0.012));
  yield* soften(even, width, height, reach);
  yield* soften(even, width, height, reach);
  yield* soften(even, width, height, reach);

  const pixel = 1 / size;
  for (let y = 0; y < height; y++) {
    const up = Math.max(0, y - 1) * width;
    const down = Math.min(height - 1, y + 1) * width;
    // From 0 at the top of a capital to 1 at the baseline.
    const fall = clamp((y - baseline) / (size * 0.78) + 1);
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const d = deep[i];
      const alpha = clamp((d + CASING) / pixel + 0.5);
      data[i * 4 + 3] = alpha * 255;
      if (!alpha) continue;
      // The way out of the stroke. It shrinks to nothing along the middle, where the glass lies flat.
      const gx = (even[y * width + Math.max(0, x - 1)] - even[y * width + Math.min(width - 1, x + 1)]) / (2 * pixel);
      const gy = (even[up + x] - even[down + x]) / (2 * pixel);
      const filled = clamp(d / pixel + 0.5);
      for (let c = 0; c < 3; c++) data[i * 4 + c] = 0;

      if (filled > 0) {
        const tilt = 1 - clamp(even[i] / ROUND);
        const [nx, ny] = [gx * tilt, gy * tilt];
        const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        const key = nx * KEY[0] + ny * KEY[1] + nz * KEY[2];
        const fill = nx * FILL[0] + ny * FILL[1] + nz * FILL[2];
        // A clear-cut reflection of the sky over the upper part, like the one on the game's buttons.
        const horizon = 0.5 + 0.07 * Math.sin((x / size) * 2.6 + 0.6) - 0.16 * nx;
        const sky = 0.2 * (1 - smooth(horizon - 0.012, horizon + 0.012, fall)) * (0.45 + 0.55 * (1 - fall));
        const shade = 0.62 * smooth(0.5, 1, tilt) * (1 - smooth(0.2, 0.8, fill));
        const glow = 0.75 * smooth(0.55, 0.98, fill);
        const shine = Math.max(smooth(0.9, 0.95, key) * smooth(0.22, 0.4, tilt), 0.3 * smooth(0.7, 0.95, key));
        for (let c = 0; c < 3; c++) {
          let v = fall < 0.5 ? glass.top[c] + (glass.middle[c] - glass.top[c]) * fall * 2 : glass.middle[c] + (glass.bottom[c] - glass.middle[c]) * (fall * 2 - 1);
          v += (255 - v) * sky;
          v += (glass.dark[c] - v) * shade;
          v += (glass.glow[c] - v) * glow;
          v += (255 - v) * shine;
          data[i * 4 + c] = v * filled;
        }
      }
      if (filled < 1) {
        // The casing is a round bead of glass that runs along the edge.
        const across = clamp(-d / CASING) * 2 - 1;
        const nx = gx * across;
        const ny = gy * across;
        const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        const key = nx * KEY[0] + ny * KEY[1] + nz * KEY[2];
        const lit = Math.max(smooth(0.62, 0.86, key), 0.75 * smooth(0.72, 0.9, nx * FILL[0] + ny * FILL[1] + nz * FILL[2]));
        // Clear glass is pale nearly all over, with one dark line where it turns away from the light.
        const pale = 1 - 0.85 * smooth(-0.35, -0.05, key) * (1 - smooth(0.12, 0.5, key));
        for (let c = 0; c < 3; c++) {
          let v = glass.dark[c] + (glass.pale[c] - glass.dark[c]) * pale;
          v += (255 - v) * lit;
          data[i * 4 + c] += v * (1 - filled);
        }
      }
    }
    if (y % ROWS_AT_ONCE === ROWS_AT_ONCE - 1) yield;
  }
}
