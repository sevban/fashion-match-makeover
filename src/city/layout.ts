import { CHAPTER } from '../core/shop';
import { BLOCK, SLOPE, TILE, isPlot } from './buildings';
import { GREEN_KINDS, HOME_COLORS, HOME_HIGH, HOME_KINDS, HOME_SCALE, HOME_SORTS, SIDES, SIDE_BLOCKS, homeId } from './homes';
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
export interface Lot extends Point { scale: number; plot: boolean; high?: number }
/** A home or something green, by the name of its drawing. */
export interface Extra extends Point { what: string; scale: number }
export interface District {
  bottom: number;
  height: number;
  /** The levels, and the lots of their places, in order. */
  stops: Point[];
  lots: Lot[];
  /** The road that leads to each level from the one before. */
  roads: string[];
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
export function covers({ x, y, scale, plot, high = 140 }: Lot, p: Point, gap = 0): boolean {
  const [dx, dy] = [Math.abs(p.x - x), p.y - y];
  if (!plot) return dx < 62 * scale + gap && dy > -gap && dy < high * scale + gap;
  const [w, h] = [116 * scale + gap * 1.2, 70 * scale + gap];
  return dx / w + Math.abs(dy - 70 * scale) / h < 1;
}
const labelPoints = ({ x, y }: Point): Point[] => [[-28, 26], [0, 26], [28, 26], [-28, 0], [28, 0], [-LABEL.half, -30], [LABEL.half, -30], [-LABEL.half, -LABEL.down], [0, -LABEL.down], [LABEL.half, -LABEL.down]].map(([dx, dy]) => ({ x: x + dx, y: y + dy }));
/** Points all over a lot. */
const body = ({ x, y, scale, plot }: Lot): Point[] =>
  plot
    ? [[0, 8], [-55, 70], [0, 70], [55, 70], [-100, 70], [100, 70], [-50, 100], [50, 100], [0, 132]].map(([dx, dy]) => ({ x: x + dx * scale, y: y + dy * scale }))
    : [[-55, 5], [0, 5], [55, 5], [-55, 60], [0, 60], [55, 60], [-45, 120], [0, 135], [45, 120]].map(([dx, dy]) => ({ x: x + dx * scale, y: y + dy * scale }));

/** The lower edge of a district. */
const bottomOf = (c: number) => (c ? stops[c * CHAPTER - 1].y + ABOVE : 0);
/** Room for a street, on both sides of its middle. */
const STREET = 8;
/** How far something reaches over the streets around its block. `p` counts up from the lower edge of its district, and `from` to `to` is what it stands on. */
export function overStreet(p: Point, from: number, to: number): number {
  const [x, y] = [p.x - (WIDTH - TILE.width) / 2 - TILE.x, (p.y - TILE.y) / SLOPE];
  return [(y - x) / 2, (y + x) / 2].reduce((sum, steps) => {
    const at = ((steps % BLOCK) + BLOCK) % BLOCK;
    return sum + Math.max(0, STREET - at - from) + Math.max(0, at + to - (BLOCK - STREET));
  }, 0);
}
/** The same for a lot. A building stands on less ground than an open plot. */
export const lotOverStreet = ({ scale, plot, ...p }: Lot) => overStreet(p, (plot ? -1 : 4) * scale, (plot ? 115 : 68) * scale);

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
  const bottom = bottomOf(Math.floor(i / CHAPTER));
  let best = Infinity;
  let found: Lot | undefined;
  for (let dx = -200; dx <= 200; dx += 8) {
    if (stop.x + dx < edge || stop.x + dx > WIDTH - edge) continue;
    for (let dy = -144; dy <= 60; dy += 6) {
      const lot: Lot = { x: stop.x + dx, y: stop.y + dy, scale, plot };
      const count = (points: Point[], gap: number) => points.reduce((sum, p) => sum + (covers(lot, p, gap) ? 1 : 0), 0);
      const mine = body(lot);
      const cost = count(ways, ROAD + 3) * 150 + count(labels, 2) * 50 + others.reduce((sum, other) => sum + mine.filter((p) => covers(other, p, 4)).length + count(body(other), 4), 0) * 60 + lotOverStreet({ ...lot, y: lot.y - bottom }) * 12 + Math.hypot(dx, dy + 50) * 0.7;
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

/** How far to the left the picture for the sides is moved in a district, so that they don't all have the same one. */
export const sideShift = (c: number) => (c % (SIDES.width / TILE.width)) * TILE.width;
/** What stands near a point of a district at the sides of a wide screen. The picture starts in the middle, at the lower edge of the district. */
export const sideKindsNear = ({ x, y }: Point, c: number): number[] =>
  SIDE_BLOCKS.filter((block) =>
    [-1, 0, 1].some((over) => {
      const [bx, by] = [WIDTH / 2 + block.x - sideShift(c) + over * SIDES.width, SIDES.height - block.y];
      const up = ((((y - by) % SIDES.height) + SIDES.height * 1.5) % SIDES.height) - SIDES.height / 2;
      return Math.abs(bx - WIDTH / 2) > WIDTH / 2 && Math.hypot(bx - x, up) < 330;
    }),
  ).map(({ kind }) => kind);

/** Homes and trees for the free ground of a district. */
function fill(first: number, bottom: number, top: number): Extra[] {
  // Nothing stands between a level and its place, so it is clear which one belongs to it.
  const between = lots.slice(first, first + CHAPTER).flatMap((lot, i) => [0.2, 0.4, 0.6, 0.8].map((t) => ({ x: stops[first + i].x + (door(lot).x - stops[first + i].x) * t, y: stops[first + i].y + (door(lot).y - stops[first + i].y) * t })));
  const ways = [...road.slice(first * STEPS, (first + CHAPTER + 1) * STEPS), ...between];
  const near = lots.slice(Math.max(0, first - 2), first + CHAPTER + 2);
  const labels = stops.slice(first, first + CHAPTER).flatMap(labelPoints);
  const extras: Extra[] = [];
  const taken: Lot[] = [];
  const free = (lot: Lot, gap: number) => !ways.some((p) => covers(lot, p, ROAD + gap)) && !labels.some((p) => covers(lot, p, 1)) && ![...near, ...taken].some((other) => body(lot).some((p) => covers(other, p, 4)) || body(other).some((p) => covers(lot, p, 4)));
  /** Goes over the ground from the back, a little unevenly. */
  const spots = (across: number, up: number, edge: number) => {
    const all: (Point & { seed: number })[] = [];
    for (let y = top - 60; y > bottom + 20; y -= up) for (let x = edge; x <= WIDTH - edge; x += across) all.push({ x: x + noise(x * 3 + y) * across * 0.6, y: y + noise(x * 3 + y + 5) * up * 0.6, seed: x * 7 + y });
    return all;
  };
  // Homes stand well apart, and a kind comes back only after most others have had their turn.
  const homes: { at: Point; kind: number }[] = [];
  for (const { seed, ...p } of spots(12, 12, 40)) {
    const lot: Lot = { ...p, scale: HOME_SCALE, plot: false };
    if (lotOverStreet({ ...lot, y: p.y - bottom }) || homes.some(({ at }) => Math.hypot(at.x - p.x, (at.y - p.y) * 1.1) < 265) || !free(lot, 8)) continue;
    const recent = [...sideKindsNear({ x: p.x, y: p.y - bottom }, first / CHAPTER), ...homes.slice(-Math.ceil(HOME_KINDS * 0.6)).map(({ kind }) => kind)];
    // Never the sort of the one before it. A tall one needs more free ground behind it.
    const last = homes.length ? HOME_SORTS[homes[homes.length - 1].kind] : -1;
    const fits = (kind: number) => HOME_HIGH[kind] <= 140 || free({ ...lot, high: HOME_HIGH[kind] }, 8);
    const fresh = Array.from({ length: HOME_KINDS }, (_, kind) => kind).filter((kind) => !recent.includes(kind) && HOME_SORTS[kind] !== last && fits(kind));
    // The sorts get equal chances, though there are more kinds of home than of anything else. Few spots have room for a tall one, so it goes first there.
    const sorts = [...new Set(fresh.map((kind) => HOME_SORTS[kind]))];
    const sort = sorts.includes(1) && noise(seed + 5) < 0.6 ? 1 : sorts[Math.floor(noise(seed + 17) * sorts.length)];
    const ofSort = fresh.filter((kind) => HOME_SORTS[kind] === sort);
    const kind = ofSort[Math.floor(noise(seed) * ofSort.length)];
    lot.high = HOME_HIGH[kind];
    homes.push({ at: p, kind });
    taken.push(lot);
    extras.push({ ...p, what: homeId(kind, Math.floor(noise(seed + 3) * HOME_COLORS)), scale: HOME_SCALE });
  }
  for (const { seed, ...p } of spots(34, 30, 22)) {
    const lot: Lot = { ...p, scale: 0.24, plot: false };
    if (noise(seed + 1) < 0.25 || overStreet({ x: p.x, y: p.y - bottom }, -7, 7) || !free(lot, 2)) continue;
    taken.push(lot);
    extras.push({ ...p, what: GREEN_KINDS[Math.floor(noise(seed + 9) * GREEN_KINDS.length)], scale: 0.24 });
  }
  // What is nearer goes in front.
  return extras.sort((a, b) => b.y - a.y);
}

const n = (v: number) => Math.round(v * 10) / 10;
export const DISTRICTS: District[] = Array.from({ length: SPOTS.length / CHAPTER }, (_, c) => {
  const first = c * CHAPTER;
  const last = first + CHAPTER - 1;
  const bottom = bottomOf(c);
  const height = stops[last].y + ABOVE - bottom;
  // Heights in a drawing count down from its top.
  const inside = ({ x, y }: Point) => `${n(x)} ${n(bottom + height - y)}`;
  const roads = Array.from({ length: CHAPTER }, (_, i) => {
    const [a, b, d, e] = stretch(first + i).map(inside);
    return `M${a}C${b} ${d} ${e}`;
  });
  const local = <T extends Point>(p: T): T => ({ ...p, y: p.y - bottom });
  return { bottom, height, stops: stops.slice(first, last + 1).map(local), lots: lots.slice(first, last + 1).map(local), roads, extras: fill(first, bottom, bottom + height).map(local) };
});
/** Where the sign of a district stands above its lower edge. */
export const signAt = (c: number) => (c ? 62 : 150);
