import { CHAPTER } from '../core/shop';
import { isPlot } from './buildings';
import { SPOTS } from './places';

/** The city is this wide on a phone. Its heights count up from the bottom, where the first level is. */
export const WIDTH = 400;
/** How far below its first level a district starts, and how far above its last one it ends. The sign with the girl's name stands in between. */
const BELOW = 165;
const ABOVE = 150;
/** Extra room under the first level of all, for the Continue button. */
const START = 110;

export interface Point { x: number; y: number }
/** The middle of the front of a building, and what it takes up. */
export interface Lot extends Point { scale: number; plot: boolean }
export interface Extra extends Point { what: 'home0' | 'home1' | 'home2' | 'tree0' | 'tree1' | 'pine' }
export interface District {
  bottom: number;
  height: number;
  /** The levels, and the lots of their places, in order. */
  stops: Point[];
  lots: Lot[];
  /** The road that leads to each level from the one before. */
  roads: string[];
  /** The path from the road to each place. */
  paths: string[];
  extras: Extra[];
}

/** The shapes the road takes, as how far across each level is and how far up from the one before. Every other time a shape comes back, it is mirrored. */
const ROADS: [x: number, up: number][][] = [
  // Wide, slow bends.
  [[130, 0], [92, 112], [88, 118], [128, 112], [205, 104], [275, 104], [312, 116], [312, 124], [268, 116], [205, 112], [142, 108], [98, 114], [92, 122], [135, 118], [200, 124]],
  // Straight up a long avenue, then round a big loop.
  [[200, 0], [204, 124], [200, 126], [196, 124], [240, 116], [304, 104], [318, 124], [270, 118], [190, 100], [110, 104], [82, 122], [96, 124], [160, 112], [200, 118], [200, 126]],
  // Along one side, across, and back up the other.
  [[300, 0], [318, 120], [312, 124], [318, 122], [282, 118], [206, 100], [124, 100], [84, 118], [90, 124], [82, 122], [100, 120], [168, 108], [240, 108], [296, 118], [270, 126]],
  // A gentle wave up the middle, then one sharp hook.
  [[200, 0], [236, 118], [224, 124], [172, 118], [160, 124], [200, 118], [236, 120], [300, 110], [316, 122], [262, 112], [176, 98], [96, 104], [84, 124], [130, 118], [190, 120]],
];

/** Makes the road longer than its shapes, to leave more room between places. */
const STRETCH = 1.14;

const stops: Point[] = [];
{
  let y = START + BELOW;
  for (let c = 0; c * CHAPTER < SPOTS.length; c++) {
    const mirrored = Math.floor(c / ROADS.length) % 2 === 1;
    for (const [x, up] of ROADS[c % ROADS.length]) stops.push({ x: mirrored ? WIDTH - x : x, y: (y += up * STRETCH) });
    y += ABOVE + BELOW;
  }
}

/** A smooth curve through every level, as four points for each stretch of it. */
const stretch = (i: number): Point[] => {
  const at = (k: number): Point => (k < 0 ? { x: WIDTH - stops[0].x, y: stops[0].y + k * 200 } : k >= stops.length ? { x: 200, y: stops[stops.length - 1].y + 200 } : stops[k]);
  const [a, b, c, d] = [at(i - 2), at(i - 1), at(i), at(i + 1)];
  return [b, { x: b.x + (c.x - a.x) / 5.5, y: b.y + (c.y - a.y) / 5.5 }, { x: c.x - (d.x - b.x) / 5.5, y: c.y - (d.y - b.y) / 5.5 }, c];
};
const along = ([a, b, c, d]: Point[], t: number): Point => {
  const s = 1 - t;
  const mix = (k: 'x' | 'y') => s ** 3 * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t ** 3 * d[k];
  return { x: mix('x'), y: mix('y') };
};
const STEPS = 14;
/** Points along the road, in order. */
const road = [...stops, null].flatMap((_, i) => Array.from({ length: STEPS }, (_, k) => along(stretch(i), k / STEPS)));

/** Half the width of the road, and what a level's number and the name under it take up. */
const ROAD = 17;
const LABEL = { half: 62, up: 28, down: 54 };

/** Whether a point is on a lot, or closer to it than `gap`. */
export function covers({ x, y, scale, plot }: Lot, p: Point, gap = 0): boolean {
  const [dx, dy] = [Math.abs(p.x - x), p.y - y];
  if (!plot) return dx < 62 * scale + gap && dy > -gap && dy < 140 * scale + gap;
  const [w, h] = [116 * scale + gap * 1.2, 70 * scale + gap];
  return dx / w + Math.abs(dy - 70 * scale) / h < 1;
}
const labelPoints = ({ x, y }: Point): Point[] => [[-28, 26], [0, 26], [28, 26], [-28, 0], [28, 0], [-LABEL.half, -30], [LABEL.half, -30], [-LABEL.half, -LABEL.down], [0, -LABEL.down], [LABEL.half, -LABEL.down]].map(([dx, dy]) => ({ x: x + dx, y: y + dy }));
/** Points all over a lot. */
const body = ({ x, y, scale, plot }: Lot): Point[] =>
  plot
    ? [[0, 8], [-55, 70], [0, 70], [55, 70], [-100, 70], [100, 70], [-50, 100], [50, 100], [0, 132]].map(([dx, dy]) => ({ x: x + dx * scale, y: y + dy * scale }))
    : [[-55, 5], [0, 5], [55, 5], [-55, 60], [0, 60], [55, 60], [-45, 120], [0, 135], [45, 120]].map(([dx, dy]) => ({ x: x + dx * scale, y: y + dy * scale }));

export const nearRoad = (i: number, count = 2) => road.slice(Math.max(0, (i - count) * STEPS), (i + count + 1) * STEPS);

/** Finds each place the nearest free spot beside its level: off the road, and clear of other levels and places. */
const lots: Lot[] = [];
for (const [i, stop] of stops.entries()) {
  const plot = isPlot(SPOTS[i].kind);
  const scale = plot ? 0.72 : 0.84;
  const ways = nearRoad(i);
  const labels = stops.slice(Math.max(0, i - 2), i + 3).flatMap(labelPoints);
  const others = lots.slice(-4);
  const edge = plot ? 76 : 52;
  let best = Infinity;
  let found: Lot | undefined;
  for (let dx = -200; dx <= 200; dx += 10) {
    if (stop.x + dx < edge || stop.x + dx > WIDTH - edge) continue;
    for (let dy = -120; dy <= 40; dy += 10) {
      const lot: Lot = { x: stop.x + dx, y: stop.y + dy, scale, plot };
      const count = (points: Point[], gap: number) => points.reduce((sum, p) => sum + (covers(lot, p, gap) ? 1 : 0), 0);
      const mine = body(lot);
      const cost = count(ways, ROAD + 3) * 60 + count(labels, 2) * 50 + others.reduce((sum, other) => sum + mine.filter((p) => covers(other, p)).length + count(body(other), 0), 0) * 25 + Math.hypot(dx, dy + 50) * 0.4;
      if (cost < best) [best, found] = [cost, lot];
    }
  }
  lots.push(found!);
}

/** The way from a level to the door of its place, or to the middle of open ground. */
const door = ({ x, y, scale, plot }: Lot): Point => ({ x, y: y + (plot ? 60 * scale : 12) });

/** A steady stand-in for chance, so the city is the same every time. */
const noise = (i: number) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Homes and trees for the free ground of a district. */
function fill(first: number, bottom: number, top: number): Extra[] {
  const paths = lots.slice(first, first + CHAPTER).flatMap((lot, i) => [0.2, 0.4, 0.6, 0.8].map((t) => ({ x: stops[first + i].x + (door(lot).x - stops[first + i].x) * t, y: stops[first + i].y + (door(lot).y - stops[first + i].y) * t })));
  const ways = [...road.slice(first * STEPS, (first + CHAPTER + 1) * STEPS), ...paths];
  const near = lots.slice(Math.max(0, first - 2), first + CHAPTER + 2);
  const labels = stops.slice(first, first + CHAPTER).flatMap(labelPoints);
  const extras: Extra[] = [];
  const taken: Lot[] = [];
  const free = (lot: Lot) => !ways.some((p) => covers(lot, p, ROAD + 2)) && !labels.some((p) => covers(lot, p, 1)) && ![...near, ...taken].some((other) => body(lot).some((p) => covers(other, p, 3)) || body(other).some((p) => covers(lot, p, 3)));
  const place = (scale: number, edge: number, across: number, up: number, kinds: Extra['what'][]) => {
    for (let y = top - 60; y > bottom + 20; y -= up) {
      for (let x = edge; x <= WIDTH - edge; x += across) {
        const seed = x * 3 + y;
        const lot: Lot = { x: x + noise(seed) * 10, y: y + noise(seed + 5) * 10, scale, plot: false };
        if (!free(lot)) continue;
        taken.push(lot);
        extras.push({ x: lot.x, y: lot.y, what: kinds[Math.floor(noise(seed + 9) * kinds.length)] });
      }
    }
  };
  place(0.52, 48, 24, 24, ['home0', 'home1', 'home2']);
  place(0.24, 28, 26, 22, ['tree0', 'tree1', 'tree0', 'pine']);
  // What is nearer goes in front.
  return extras.sort((a, b) => b.y - a.y);
}

const n = (v: number) => Math.round(v * 10) / 10;
export const DISTRICTS: District[] = Array.from({ length: SPOTS.length / CHAPTER }, (_, c) => {
  const first = c * CHAPTER;
  const last = first + CHAPTER - 1;
  const bottom = c ? stops[first - 1].y + ABOVE : 0;
  const height = stops[last].y + ABOVE - bottom;
  // Heights in a drawing count down from its top.
  const inside = ({ x, y }: Point) => `${n(x)} ${n(bottom + height - y)}`;
  const roads = Array.from({ length: CHAPTER }, (_, i) => {
    const [a, b, d, e] = stretch(first + i).map(inside);
    return `M${a}C${b} ${d} ${e}`;
  });
  const paths = roads.map((_, i) => `M${inside(stops[first + i])}L${inside(door(lots[first + i]))}`);
  const local = <T extends Point>(p: T): T => ({ ...p, y: p.y - bottom });
  return { bottom, height, stops: stops.slice(first, last + 1).map(local), lots: lots.slice(first, last + 1).map(local), roads, paths, extras: fill(first, bottom, bottom + height).map(local) };
});
/** Where the sign of a district stands above its lower edge. */
export const signAt = (c: number) => (c ? 62 : 150);
