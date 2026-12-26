import type { Graphics } from 'pixi.js';

type Point = [x: number, y: number];

/** The left half of a mouth, with 0,0 in the middle. The right half mirrors it. */
interface Shape {
  /** Corner to peak to the dip of the upper lip: two curves. */
  upper: Point[];
  /** Corner to the bottom of the lower lip. */
  lower: Point[];
  /** The gap between the lips: its corner, then a curve over the top and one under the bottom. */
  gap: Point;
  over: Point[];
  under: Point[];
}

const RELAXED: Shape = {
  upper: [[-47, -3], [-34, -12], [-23, -27], [-12, -27], [-6, -27], [-3, -21], [0, -21]],
  lower: [[-47, -3], [-38, 15], [-22, 28], [0, 28]],
  gap: [-44, -3],
  over: [[-28, 0], [-10, -5], [0, -1]],
  under: [[-28, 3], [-10, -1], [0, 3]],
};
const PUCKERED: Shape = {
  upper: [[-32, 0], [-27, -8], [-22, -27], [-11, -27], [-5, -27], [-3, -20], [0, -20]],
  lower: [[-32, 0], [-27, 13], [-19, 29], [0, 29]],
  gap: [-8, 2],
  over: [[-8, -2], [-4, -4], [0, -3]],
  under: [[-8, 6], [-4, 8], [0, 8]],
};

/** Red lips, about 94 by 55 times `size`. `pucker` is 1 for a kiss and 0 for a closed smile. It can overshoot either a little. */
export function drawLips(g: Graphics, pucker: number, size: number) {
  const mix = (a: Point, b: Point): Point => [(a[0] + (b[0] - a[0]) * pucker) * size, (a[1] + (b[1] - a[1]) * pucker) * size];
  const blend = (part: 'upper' | 'lower' | 'over' | 'under') => RELAXED[part].map((p, i) => mix(p, PUCKERED[part][i]));
  const [upper, lower, over, under] = [blend('upper'), blend('lower'), blend('over'), blend('under')];
  const gap = mix(RELAXED.gap, PUCKERED.gap);

  /** Follow curves given as control, control, end. */
  const along = (points: Point[]) => {
    for (let i = 0; i < points.length; i += 3) g.bezierCurveTo(...points[i], ...points[i + 1], ...points[i + 2]);
  };
  /** The mirror image of a half, from the middle out to the right corner. */
  const back = (half: Point[]) => half.slice(0, -1).reverse().map(([x, y]): Point => [-x, y]);
  /** Left to right along one half and its mirror image. */
  const across = (half: Point[]) => along([...half.slice(1), ...back(half)]);
  /** Right to left, to close a shape. */
  const returning = (half: Point[]) => along([...half.slice(1).map(([x, y]): Point => [-x, y]), ...half.slice(0, -1).reverse()]);

  const outline = () => {
    g.moveTo(...upper[0]);
    across(upper);
    returning(lower);
    return g.closePath();
  };
  outline().stroke({ width: 5 * size, color: 0xfff0f3, join: 'round' });
  outline().fill(0xe8264f);
  // The upper lip catches less light.
  g.moveTo(...upper[0]);
  across(upper);
  g.lineTo(-gap[0], gap[1]);
  returning([gap, ...over]);
  g.closePath().fill(0xc41640);

  // Creases gather round a pucker and smooth out as the lips relax.
  for (let i = 0; i < 18; i++) {
    const angle = ((i + 0.5) / 18) * Math.PI * 2;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const [from, to] = [i % 2 ? 1.25 : 1.4, i % 2 ? 1.95 : 2.4];
    const at = (far: number): Point => [cos * 10 * far * size, (sin * 9 * far + 2) * size];
    g.moveTo(...at(from)).lineTo(...at(to)).stroke({ width: 1.3 * size, color: 0x8a0c2e, alpha: 0.6 * Math.max(0, pucker), cap: 'round' });
  }

  g.moveTo(...gap);
  across([gap, ...over]);
  returning([gap, ...under]);
  g.closePath().fill(0x5e0a24);

  const shine = (a: Point, bend: Point, b: Point, width: number) =>
    g.moveTo(...a).quadraticCurveTo(...bend, ...b).stroke({ width: width * size, color: 0xffb3c4, alpha: 0.9, cap: 'round' });
  shine(mix([-21, 13], [-15, 17]), mix([-13, 19], [-12, 23]), mix([-3, 19], [-5, 25]), 4);
  shine(mix([5, 19], [2, 26]), mix([7, 19], [3, 26]), mix([8, 18.5], [4, 25.5]), 4);
  shine(mix([-24, -14], [-18, -17]), mix([-18, -20], [-16, -23]), mix([-13, -21], [-11, -25]), 3);
}
