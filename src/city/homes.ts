import { LOW, OPEN, TALL } from './blocks';
import { BUILDINGS, FRONT, GLASS, LIT, TILE, at, box, dark, door, drum, gable, light, n, onRight, pine, poly, shade, svg, times, tree, windows, type Paint } from './buildings';

/** What fills the city between the places in the story: homes, and the buildings of src/city/blocks.ts. Nobody visits them, so their colours are quiet and the places stand out. */
type Draw = (paint: Paint) => string;

const window = (x: number, y: number, w: number, h: number, fill = GLASS) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill}"/><path d="M${x + w / 2} ${y}v${h}" stroke="#fff" stroke-width="2"/>`;

/** A roof that slopes up to one point from all sides. */
function hip(a: number, b: number, w: number, d: number, z: number, rise: number, roof: string): string {
  const top: [number, number, number] = [a + w / 2, b + d / 2, z + rise];
  const under = poly(light(roof, 0.12), [a - 4, b - 4, z], [a + w + 4, b - 4, z], [a + w + 4, b + d + 4, z], [a - 4, b + d + 4, z]);
  return `${under}${poly(roof, [a - 4, b - 4, z], [a + w + 4, b - 4, z], top)}${poly(dark(roof, 0.22), [a - 4, b - 4, z], [a - 4, b + d + 4, z], top)}`;
}

const HOMES: Record<string, Draw> = {
  cottage: BUILDINGS.house,
  /** Two floors under a pointed roof. */
  townhouse: ({ wall, trim }) =>
    `${shade(40, 40, 48, 48)}${box(40, 40, 48, 48, 0, 27, wall, `${window(5, -22, 15, 14, LIT)}${door(29, 24, trim)}`, `${window(6, -22, 14, 14)}${window(28, -22, 14, 14)}`)}${box(38, 38, 52, 52, 27, 3, light(trim, 0.5))}${box(40, 40, 48, 48, 30, 26, wall, `${window(5, -21, 15, 15)}${window(28, -21, 15, 15, LIT)}`, `${window(6, -21, 14, 15, LIT)}${window(28, -21, 14, 15)}`)}${hip(40, 40, 48, 48, 56, 30, trim)}`,
  /** Three narrow homes, wall to wall, each in its own colour. */
  row: ({ wall, trim }) =>
    `${shade(37, 40, 66, 42)}${times(3, (i) => {
      const k = 2 - i;
      const [color, h] = [[wall, light(trim, 0.45), light(wall, 0.55)][k], [44, 54, 48][k]];
      return `${box(37 + k * 22, 40, 22, 42, 0, h, color, `${window(5, -h + 7, 12, 13, k % 2 ? LIT : GLASS)}${door(4, 23, dark(trim, 0.15 * k))}`, k ? '' : `${window(7, -37, 11, 13)}${window(25, -37, 11, 13, LIT)}${window(7, -18, 11, 11, LIT)}${window(25, -18, 11, 11)}`)}${box(37 + k * 22, 40, 22, 42, h, 4, trim)}`;
    })}`,
  /** A steep roof that reaches down to the ground. */
  cabin: ({ wall, trim }) =>
    `${shade(40, 40, 54, 48)}${gable(40, 40, 54, 48, 5, 62, trim, light(wall, 0.3))}${onRight(40, 40, 0, `<path d="M17 -4v-17q0-7 7-7t7 7v17z" fill="${dark(trim, 0.3)}"/><circle cx="24" cy="-39" r="5.500" fill="${LIT}"/>`)}`,
  /** Two white boxes with large windows, and a terrace on the lower one. */
  modern: ({ wall, trim }) =>
    `${shade(37, 37, 64, 56)}${box(37, 37, 64, 56, 0, 27, light(wall, 0.55), `<rect x="6" y="-22" width="30" height="17" rx="2" fill="${GLASS}"/><path d="M16-22v17M26-22v17" stroke="#fff" stroke-width="2"/>${door(44, 23, trim)}`, `<rect x="8" y="-21" width="38" height="13" rx="2" fill="${LIT}"/><path d="M27-21v13" stroke="#fff" stroke-width="2"/>`, light(trim, 0.7))}${box(59, 51, 42, 42, 27, 26, wall, `<rect x="6" y="-21" width="30" height="15" rx="2" fill="${LIT}"/><path d="M21-21v15" stroke="#fff" stroke-width="2"/>`, `<rect x="7" y="-21" width="26" height="15" rx="2" fill="${GLASS}"/>`)}${box(57, 49, 46, 46, 53, 4, trim)}`,
  /** A house with a garage in front of it. */
  garage: ({ wall, trim }) =>
    `${shade(37, 37, 64, 58)}${box(62, 45, 40, 50, 0, 38, wall, window(10, -29, 20, 16, LIT), '', trim)}${gable(62, 45, 40, 50, 38, 25, trim, wall)}${box(37, 37, 27, 42, 0, 25, light(wall, 0.5), `<path d="M4 0v-19h19V0z" fill="${light(trim, 0.35)}"/><path d="M4-5h19M4-10h19M4-15h19" stroke="#fff" stroke-width="1.500"/>`, window(10, -19, 20, 11), light(trim, 0.35))}`,
  /** Flats, with a plant on the roof. */
  flats: ({ wall, trim }) =>
    `${shade(42, 42, 44, 44)}${times(4, (i) => box(42, 42, 44, 44, i * 21, 18.5, wall, i ? windows(44, 19, 3, 1) : door(15, 17, trim), windows(44, 19, 3, 1)) + box(40, 40, 48, 48, i * 21 + 18.5, 2.5, light(trim, 0.45)))}${box(42, 42, 44, 44, 84, 4, trim)}${box(62, 60, 14, 14, 88, 10, light(wall, 0.4))}`,
  /** A house with a round tower at its corner. */
  tower: ({ wall, trim }) => {
    const [x, y] = at(48, 48, 60);
    return `${shade(38, 38, 62, 54)}${box(48, 44, 52, 48, 0, 34, wall, window(24, -27, 18, 15, LIT), window(20, -26, 18, 14), trim)}${gable(48, 44, 52, 48, 34, 25, trim, wall)}${drum(48, 48, 16, 0, 60, light(wall, 0.35))}<path d="M${n(x - 5)} ${n(y + 48)}v-8q0-6 5-6t5 6v8z" fill="${LIT}"/><path d="M${n(x - 20)} ${n(y)}Q${n(x)} ${n(y + 22)} ${n(x + 20)} ${n(y)}L${n(x)} ${n(y - 40)}z" fill="${trim}"/><path d="M${n(x + 5)} ${n(y + 10.5)}Q${n(x + 14)} ${n(y + 8)} ${n(x + 20)} ${n(y)}L${n(x)} ${n(y - 40)}z" fill="${dark(trim, 0.2)}"/>`;
  },
  /** One low floor with an awning over the whole front. */
  bungalow: ({ wall, trim }) =>
    `${shade(37, 37, 66, 50)}${box(37, 37, 66, 50, 0, 28, wall, `${window(7, -20, 16, 13, LIT)}${door(42, 20, trim)}`, window(14, -21, 22, 13))}${hip(37, 37, 66, 50, 28, 19, trim)}${box(76, 66, 8, 8, 34, 17, '#e8a08a')}`,
};

const WALLS = ['#f7dfe8', '#fdebcf', '#dff0fb', '#e8defa', '#dcf3e4', '#fff5da', '#fbded4'];
const ROOFS = ['#d98aa6', '#e9a878', '#8fb9e2', '#ab95dc', '#7fc3a2', '#dcb765', '#c98a94', '#7fb8c4'];
/** Every building in three sets of colours. */
const PAINTED = 3;
const DRAWINGS: Record<string, Draw> = { ...HOMES, ...TALL, ...LOW, ...OPEN };
const kinds = Object.keys(DRAWINGS);
/** What each kind belongs to, so that two of a sort don't stand side by side. */
export const HOME_SORTS = [HOMES, TALL, LOW, OPEN].flatMap((sort, i) => Object.keys(sort).map((kind) => (kind === 'flats' ? 1 : i)));
/** How far up each kind reaches in its drawing, from its front corner. */
export const HOME_HIGH = kinds.map((kind) => (kind in TALL || kind === 'flats' || kind === 'site' ? 225 : kind === 'turbine' || kind === 'chapel' ? 200 : 140));
const paint = (kind: number, set: number): Paint => ({ wall: WALLS[(kind * 2 + set * 3) % WALLS.length], trim: ROOFS[(kind * 3 + set * 3 + 1) % ROOFS.length] });

/** How many kinds there are, and how large they are drawn. */
export const HOME_KINDS = kinds.length;
export const HOME_COLORS = PAINTED;
export const HOME_SCALE = 0.56;
export const homeId = (kind: number, set: number) => `home${kind}-${set}`;

const bush = (size: number, flowers: string) =>
  `<g transform="scale(${size})"><ellipse rx="16" ry="6" fill="#5a1a5a" opacity=".14"/><path d="M-15 0q-4-12 7-13 3-9 12-5 11-1 10 9 4 6-1 9-14 5-28 0z" fill="#5bc48a"/><path d="M-12-3q-2-8 6-8 3-7 10-4" fill="none" stroke="#9be0b4" stroke-width="3" stroke-linecap="round"/>${[[-7, -5], [2, -10], [8, -4], [0, -2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.200" fill="${flowers}"/>`).join('')}</g>`;
/** What grows between the homes, by name. */
const GREENS: Record<string, string> = {
  tree0: tree(0, 0, 0.8),
  tree1: tree(0, 0, 0.7, '#8fdc7a'),
  tree2: tree(0, 0, 0.72, '#ffa9cf'),
  pine: pine(0, 0, 0.72),
  bush0: bush(0.8, '#fff'),
  bush1: bush(0.72, '#ff7ab8'),
};
export const GREEN_KINDS = Object.keys(GREENS);

/** Homes and trees to fill the city with, drawn once and used many times. Each has its front at 0,0. */
export const extrasHtml = (used: Set<string>): string => {
  const homes = kinds.flatMap((kind, k) => Array.from({ length: PAINTED }, (_, set) => (used.has(homeId(k, set)) ? `<g id="${homeId(k, set)}" transform="scale(${HOME_SCALE}) translate(0 ${FRONT})">${DRAWINGS[kind](paint(k, set))}</g>` : '')));
  const greens = Object.entries(GREENS).map(([id, art]) => `<g id="${id}">${art}</g>`);
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${homes.join('')}${greens.join('')}</defs></svg>`;
};

/** The blocks at both sides of the city, which show on a wide screen. This picture is as many tiles wide and high as this. */
const ACROSS = 4;
const UP = 5;
export const SIDES = { width: TILE.width * ACROSS, height: TILE.height * UP };
/** The kinds for the blocks at the sides, row by row. The sorts take turns, and a kind comes back only once the others of its sort have been. */
export const sideKinds = (count: number): number[] => {
  const sorts = [0, 1, 2, 3].map((sort) => kinds.map((_, k) => k).filter((k) => HOME_SORTS[k] === sort));
  const next = [0, 0, 0, 0];
  // How much further along the sorts each row starts, so that all the neighbours of a block are of other sorts.
  const starts = [0, 1, 3, 0, 2, 3, 1, 2, 0, 1];
  return Array.from({ length: count }, (_, i) => {
    const sort = ((i % ACROSS) + starts[Math.floor(i / ACROSS) % starts.length]) % 4;
    return sorts[sort][(next[sort]++ * (sort ? 1 : 3)) % sorts[sort].length];
  });
};
/** The blocks of that picture: where the front of each is, from its top left corner, and what stands there. */
export const SIDE_BLOCKS = sideKinds(ACROSS * UP * 2).map((kind, i) => {
  const [row, col] = [Math.floor(i / ACROSS), i % ACROSS];
  // Just behind the crossing at the front of the block.
  return { kind, x: 90 + (row % 2 ? 0 : 180) + col * 360, y: 54 + row * 108 };
});
export const homesUrl = (): string => {
  const { width: w, height: h } = SIDES;
  const blocks = SIDE_BLOCKS.map(({ kind, x, y }, i) => {
    const trees = HOME_SORTS[kind] === 3 ? '' : i % 3 ? tree(118, 52, 1, i % 2 ? '#8fdc7a' : undefined) : pine(52, 118, 1.1);
    return { x, y, art: `${trees}${DRAWINGS[kinds[kind]](paint(kind, i % PAINTED))}` };
  });
  // What sticks out at one edge comes back in at the other. From the back to the front.
  const all = blocks.flatMap(({ x, y, art }) => [-w, 0, w].flatMap((dx) => [0, h].map((dy) => ({ x: x + dx, y: y + dy, art })))).filter(({ x, y }) => x > -90 && x < w + 90 && y < h + 190).sort((a, b) => a.y - b.y);
  return svg(w, h, `0 0 ${w} ${h}`, all.map(({ x, y, art }) => `<g transform="translate(${x} ${y}) scale(.7)">${art}</g>`).join(''));
};
