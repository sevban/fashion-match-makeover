/** Comic-book drawing tools: ink lines that swell and taper, and hard-edged shadows. */
export const INK = '#1c0a22';
export type Point = [number, number];

/** Mix two #rrggbb colours. */
export function mix(a: string, b: string, t: number): string {
  const channel = (i: number) => {
    const [x, y] = [a, b].map((c) => parseInt(c.slice(i, i + 2), 16));
    return Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
  };
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

/** The outline of a brush stroke that runs through `points`, with the width given at each of them. */
export function stroke(points: Point[], widths: number[]): string {
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  const steps = 7;
  const spine: [number, number, number][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    for (let s = i ? 1 : 0; s <= steps; s++) {
      const t = s / steps;
      const curve = (k: 0 | 1) => {
        const [a, b, c, d] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]];
        return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
      };
      spine.push([curve(0), curve(1), widths[i] + (widths[i + 1] - widths[i]) * t]);
    }
  }
  const side = (sign: number) =>
    spine.map(([x, y, w], i) => {
      const [px, py] = spine[Math.max(0, i - 1)];
      const [nx, ny] = spine[Math.min(spine.length - 1, i + 1)];
      const length = Math.hypot(nx - px, ny - py) || 1;
      return `${(x - (sign * w * (ny - py)) / length / 2).toFixed(1)} ${(y + (sign * w * (nx - px)) / length / 2).toFixed(1)}`;
    });
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}z`;
}

/** A coloured stroke with an ink edge, such as a lock of hair or an arm. */
export const inked = (points: Point[], widths: number[], fill: string, edge = 1.6) =>
  `<path d="${stroke(points, widths)}" fill="${fill}" stroke="${INK}" stroke-width="${edge}" stroke-linejoin="round"/>`;
/** A stroke with no edge: ink lines, shadows and shine. */
export const brush = (points: Point[], widths: number[], fill = INK) => `<path d="${stroke(points, widths)}" fill="${fill}"/>`;

export const mirrored = (points: Point[]): Point[] => points.map(([x, y]) => [-x, y]);
