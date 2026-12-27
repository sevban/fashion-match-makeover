import { GLASS, LIT, at, awning, box, dark, door, gable, light, n, onLeft, onRight, pine, poly, shade, times, tree, windows, type Paint } from './buildings';

/** The larger buildings and the open places of the city, beside the homes in src/city/homes.ts. Nobody visits these either, so they have no signs. */
type Draw = (paint: Paint) => string;

const spot = (a: number, b: number, z: number, art: string) => {
  const [x, y] = at(a, b, z);
  return `<g transform="translate(${n(x)} ${n(y)})">${art}</g>`;
};
const oval = (a: number, b: number, r: number, fill: string) => spot(a, b, 0, `<ellipse rx="${r}" ry="${n(r * 0.6)}" fill="${fill}"/>`);
/** A flat piece of ground with a kerb around it. */
const ground = (a: number, b: number, w: number, d: number, fill: string) => box(a, b, w, d, 0, 3, light(fill, 0.5), '', '', fill);
/** Bands of glass around a floor. */
const band = (w: number, y: number, h: number, fill = GLASS) =>
  `<rect x="3" y="${y}" width="${w - 6}" height="${h}" rx="1.500" fill="${fill}"/><path d="${times(Math.floor(w / 11) - 1, (i) => `M${(i + 1) * 11} ${y}v${h}`)}" stroke="#fff" stroke-width="1.500"/>`;
const parapet = (a: number, b: number, w: number, d: number, z: number, color: string) => box(a - 1.5, b - 1.5, w + 3, d + 3, z, 4, color);
const vent = (a: number, b: number, z: number) => box(a, b, 11, 11, z, 7, '#e9e2f0');

/** Tall buildings. */
export const TALL: Record<string, Draw> = {
  /** Flats with a balcony on every floor. */
  balconies: ({ wall, trim }) => {
    const rail = light(trim, 0.35);
    return `${shade(38, 38, 52, 52)}${box(38, 38, 52, 52, 0, 112, wall)}${onLeft(38, 38, 52, 0, `<rect x="19" y="-108" width="14" height="86" fill="${light(trim, 0.25)}"/>${door(19, 20, trim)}`)}${times(5, (i) => {
      const z = 18 + i * 19;
      return `${onLeft(38, 38, 52, z, `<rect x="5" y="-14" width="11" height="12" rx="1.500" fill="${i % 2 ? LIT : GLASS}"/><rect x="36" y="-14" width="11" height="12" rx="1.500" fill="${i % 3 ? GLASS : LIT}"/><path d="M22-13h8v9h-8z" fill="${GLASS}"/>`)}${onRight(38, 38, z, `<rect x="33" y="-14" width="12" height="12" rx="1.500" fill="${i % 2 ? GLASS : LIT}"/><rect x="9" y="-15" width="13" height="15" rx="1.500" fill="${GLASS}"/>`)}${box(32, 42, 6, 22, z - 1, 7, rail)}`;
    })}${parapet(38, 38, 52, 52, 112, trim)}${vent(62, 56, 116)}`;
  },
  /** A glass office tower with a block at each corner of its roof. */
  office: ({ trim }) => {
    const glass = '#a9dcf5';
    const post = light(trim, 0.45);
    const corner = (a: number, b: number) => box(a, b, 12, 12, 136, 9, trim);
    return `${shade(36, 36, 56, 56)}${box(36, 36, 56, 56, 0, 136, glass, `${times(9, (i) => `<path d="M0 ${-20 - i * 13}h56v5H0z" fill="#fff" opacity=".85"/>`)}<path d="M0 0v-136h8V0zM48 0v-136h8V0z" fill="${post}"/><path d="M12 0v-15h32V0z" fill="${LIT}"/><path d="M28 0v-15" stroke="#fff" stroke-width="2"/><path d="M14-26l22-98h7L21-26z" fill="#fff" opacity=".3"/>`, `${times(9, (i) => `<path d="M0 ${-20 - i * 13}h56v5H0z" fill="#fff" opacity=".6"/>`)}<path d="M0 0v-136h8V0zM48 0v-136h8V0z" fill="${dark(post, 0.17)}"/>`)}${corner(82, 82)}${vent(60, 60, 136)}${corner(82, 34)}${corner(34, 82)}${corner(34, 34)}`;
  },
  /** A tower that gets narrower twice on its way up. */
  steps: ({ wall, trim }) => {
    const white = light(wall, 0.4);
    return `${shade(36, 36, 58, 58)}${box(36, 36, 58, 58, 0, 52, white, `${windows(58, 52, 4, 2, 18)}${door(22, 18, trim)}`, windows(58, 52, 4, 3))}${box(44, 44, 42, 42, 52, 46, white, windows(42, 46, 3, 3), windows(42, 46, 3, 3), light(trim, 0.6))}${box(52, 52, 26, 26, 98, 34, white, windows(26, 34, 2, 2), windows(26, 34, 2, 2), trim)}${spot(65, 65, 132, `<path d="M0 0v-24" stroke="${trim}" stroke-width="3" stroke-linecap="round"/><circle cy="-25" r="3.500" fill="#ff7ab8"/>`)}`;
  },
  /** Two slim blocks beside each other, one taller than the other. */
  twins: ({ wall, trim }) => {
    const slab = (b: number, h: number, color: string) => `${box(38, b, 54, 24, 0, h, color, `${windows(54, h, 3, Math.round(h / 17), 16)}${door(20, 18, trim)}`, windows(24, h, 1, Math.round(h / 17), 16))}${parapet(38, b, 54, 24, h, trim)}`;
    return `${shade(38, 36, 54, 62)}${slab(74, 116, light(trim, 0.65))}${slab(36, 88, wall)}`;
  },
  /** Brick, with a fire escape and a water tank. */
  brick: ({ trim }) => {
    const brick = '#e2a896';
    return `${shade(40, 40, 48, 48)}${box(40, 40, 48, 48, 0, 86, brick, `${windows(48, 86, 3, 4, 24)}<path d="M0-22h48v3H0z" fill="#fff" opacity=".7"/>${door(17, 19, trim)}`, `${windows(48, 86, 3, 4, 24)}<path d="M0-22h48v3H0z" fill="#fff" opacity=".6"/><path d="${times(3, (i) => `M4 ${-30 - i * 16}h26M${i % 2 ? 6 : 28} ${-30 - i * 16}l${i % 2 ? 20 : -20}-16`)}" stroke="#7d5a86" stroke-width="2" fill="none"/>`)}${parapet(40, 40, 48, 48, 86, '#fbe6dc')}${spot(66, 66, 90, `<path d="M-8 0v-9M8 0v-9M0 4v-10" stroke="#8a5a6a" stroke-width="2.500"/><path d="M-11-8v-16h22v16q-11 6-22 0z" fill="#d99a72"/><path d="M-13-23L0-36l13 13q-13 6-26 0z" fill="${trim}"/>`)}`;
  },
};

/** Low buildings that are not homes. */
export const LOW: Record<string, Draw> = {
  /** A small shop on a corner, with an awning on both sides. */
  corner: ({ wall, trim }) =>
    `${shade(38, 38, 52, 52)}${box(38, 38, 52, 52, 0, 40, light(wall, 0.4), `<rect x="5" y="-20" width="25" height="15" rx="2" fill="${LIT}"/>${door(34, 21, trim)}${awning(52, -31, trim)}`, `<rect x="6" y="-20" width="40" height="15" rx="2" fill="${GLASS}"/><path d="M26-20v15" stroke="#fff" stroke-width="2"/>${awning(52, -31, trim)}`)}${parapet(38, 38, 52, 52, 40, light(trim, 0.4))}${vent(66, 58, 44)}`,
  /** A diner with a wide roof, and tables under parasols. */
  diner: ({ wall, trim }) => {
    const table = (a: number, b: number, color: string) => spot(a, b, 0, `<ellipse cy="1" rx="11" ry="5" fill="#5a1a5a" opacity=".16"/><path d="M0 0v-18" stroke="#fff" stroke-width="2"/><path d="M-12-15Q0-31 12-15 0-10-12-15z" fill="${color}"/><path d="M-4-13Q-3-24 0-23q4 0 4 10z" fill="#fff" opacity=".75"/>`);
    return `${poly('#fbeef4', [28, 28], [104, 28], [104, 104], [28, 104])}${shade(54, 54, 44, 44)}${box(54, 54, 44, 44, 0, 27, wall, band(44, -21, 14, LIT), `${band(44, -21, 14)}${door(16, 21, trim)}`)}${box(48, 48, 56, 56, 27, 8, trim, `<path d="M0-4h56" stroke="#fff" stroke-width="2"/>`, `<path d="M0-4h56" stroke="#fff" stroke-width="2" opacity=".7"/>`)}${box(66, 66, 20, 20, 35, 7, light(trim, 0.5))}${table(82, 38, trim)}${table(38, 82, trim)}${table(40, 42, '#ff9cc4')}`;
  },
  /** A chapel with a pointed bell tower. */
  chapel: ({ wall, trim }) => {
    const white = light(wall, 0.6);
    const arch = (x: number, y: number) => `<path d="M${x} ${y}v-12q0-6 5-8 5 2 5 8v12z" fill="${LIT}"/>`;
    return `${shade(36, 38, 70, 48)}${box(50, 42, 54, 42, 0, 34, white, times(3, (i) => arch(5 + i * 17, -8)))}${gable(50, 42, 54, 42, 34, 34, trim, white)}${box(34, 52, 22, 22, 0, 68, white, arch(6, -36), `${door(4, 21, dark(trim, 0.2))}${arch(6, -36)}`)}${(() => {
      const top: [number, number, number] = [45, 63, 122];
      return `${poly(trim, [32, 50, 68], [58, 50, 68], top)}${poly(dark(trim, 0.22), [32, 50, 68], [32, 76, 68], top)}`;
    })()}${spot(45, 63, 120, '<circle cy="-3" r="4" fill="#ffd34d"/>')}`;
  },
  /** A long school with an entrance under a small gable, and a clock. */
  school: ({ wall, trim }) =>
    `${shade(34, 40, 76, 44)}${box(34, 44, 76, 42, 0, 46, '#edb79f', windows(76, 46, 6, 2), windows(42, 46, 3, 2))}${parapet(34, 44, 76, 42, 46, light(wall, 0.5))}${box(58, 36, 28, 10, 0, 50, light(wall, 0.4), `<path d="M7 0v-19q0-7 7-7t7 7V0z" fill="${dark(trim, 0.2)}"/><circle cx="14" cy="-38" r="6.500" fill="#fff" stroke="${trim}" stroke-width="2"/><path d="M14-38v-4M14-38l3 1.500" stroke="#5a1a5a" stroke-width="1.500"/>`)}${poly(trim, [56, 34, 50], [88, 34, 50], [72, 34, 66])}${poly(light(trim, 0.3), [56, 34, 50], [72, 34, 66], [72, 46, 66], [56, 46, 50])}`,
  /** A workshop under a roof of slanted windows. */
  loft: ({ wall, trim }) =>
    `${shade(36, 38, 66, 50)}${box(36, 38, 66, 50, 0, 36, dark(wall, 0.06), `<path d="M6 0v-24h24V0z" fill="${light(trim, 0.4)}"/><path d="M6-6h24M6-12h24M6-18h24" stroke="#fff" stroke-width="1.500"/><rect x="38" y="-26" width="22" height="13" rx="2" fill="${GLASS}"/><path d="M49-26v13" stroke="#fff" stroke-width="2"/>`, windows(50, 36, 3, 1, 8))}${times(3, (i) => {
      const a = 80 - i * 22;
      return `${poly(light(trim, 0.35), [a, 38, 54], [a + 22, 38, 36], [a + 22, 88, 36], [a, 88, 54])}${poly('#cdefff', [a, 38, 36], [a, 88, 36], [a, 88, 54], [a, 38, 54])}${poly(trim, [a, 38, 36], [a + 22, 38, 36], [a, 38, 54])}`;
    })}`,
  /** A clinic with a heart on its front. */
  clinic: ({ trim }) => {
    const heart = (x: number, y: number) => `<path d="M${x} ${y}c-14-8-8-17 0-11 8-6 14 3 0 11z" fill="#ff5b8d"/>`;
    return `${shade(36, 36, 64, 60)}${box(36, 50, 64, 44, 0, 56, '#f4f1ff', `${band(64, -50, 11)}${band(64, -33, 11, LIT)}`, `${band(44, -50, 11)}${band(44, -33, 11)}`)}${parapet(36, 50, 64, 44, 56, light(trim, 0.3))}${box(48, 36, 40, 16, 0, 28, '#ffffff', `${heart(20, -14)}<path d="M5 0v-9h30V0z" fill="${GLASS}"/><path d="M20 0v-9" stroke="#fff" stroke-width="2"/>`, '', light(trim, 0.5))}${vent(74, 70, 60)}`;
  },
  /** A white villa with a pool. */
  villa: ({ wall, trim }) =>
    `${ground(30, 30, 76, 76, '#c5ecc9')}${shade(62, 48, 40, 50)}${box(62, 46, 40, 54, 3, 24, light(wall, 0.7), `<rect x="5" y="-19" width="28" height="14" rx="2" fill="${LIT}"/><path d="M19-19v14" stroke="#fff" stroke-width="2"/>`, `${band(54, -19, 13)}`)}${box(74, 62, 30, 40, 27, 21, light(wall, 0.45), windows(30, 21, 2, 1), windows(40, 21, 2, 1), trim)}${poly('#fff', [35, 42, 3], [56, 42, 3], [56, 98, 3], [35, 98, 3])}${poly('#7fd4f2', [38, 45, 3], [53, 45, 3], [53, 95, 3], [38, 95, 3])}${poly('#b9ebfb', [38, 45, 3], [53, 45, 3], [53, 52, 3], [38, 52, 3])}${tree(94, 38, 0.6)}`,
};

/** Open places, with little or nothing built on them. */
export const OPEN: Record<string, Draw> = {
  /** A round pond between trees. */
  pond: () =>
    `${ground(28, 28, 80, 80, '#b5e6b8')}${oval(66, 66, 33, '#f7f0dc')}${oval(66, 66, 28, '#8fdaf3')}${spot(66, 66, 0, '<path d="M-16-3q6-5 13 0M1 6q6-5 13 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="9" cy="-6" rx="5" ry="2.500" fill="#7fce92"/><circle cx="10" cy="-8" r="2" fill="#ff8fc0"/>')}${tree(98, 98, 0.8)}${pine(100, 62, 0.8)}${tree(60, 100, 0.75, '#8fdc7a')}${tree(94, 36, 0.7, '#ffa9cf')}${tree(36, 94, 0.8)}${tree(38, 46, 0.6, '#8fdc7a')}`,
  /** A court with a hoop at both ends. */
  court: ({ trim }) => {
    const line = (...dots: [number, number][]) => `<path d="M${dots.map(([a, b]) => at(a, b, 3).map(n).join(' ')).join('L')}" stroke="#fff" stroke-width="2" fill="none" stroke-linejoin="round"/>`;
    const hoop = (a: number, b: number) => spot(a, b, 3, `<path d="M0 0v-32" stroke="#8a5a96" stroke-width="3" stroke-linecap="round"/><rect x="-10" y="-46" width="20" height="15" rx="2" fill="#fff"/><path d="M-4-36h8" stroke="#ff5b8d" stroke-width="2.500"/>`);
    return `${ground(28, 28, 82, 82, '#b5e6b8')}${poly('#f0a37c', [34, 36, 3], [104, 36, 3], [104, 102, 3], [34, 102, 3])}${line([38, 40], [100, 40], [100, 98], [38, 98], [38, 40], [38, 69], [100, 69])}${spot(69, 69, 3, '<ellipse rx="11" ry="6.600" fill="none" stroke="#fff" stroke-width="2"/>')}${line([54, 40], [54, 53], [84, 53], [84, 40])}${line([54, 98], [54, 85], [84, 85], [84, 98])}${hoop(69, 100)}${tree(104, 32, 0.6)}${hoop(69, 38)}${spot(48, 58, 3, `<circle cy="-4" r="4" fill="${trim}"/>`)}`;
  },
  /** A lawn with a wind turbine. */
  turbine: () =>
    `${ground(30, 30, 76, 76, '#c2ebb8')}${pine(98, 80, 0.7)}${tree(88, 98, 0.65, '#8fdc7a')}${spot(68, 68, 3, `<ellipse rx="10" ry="5" fill="#5a1a5a" opacity=".16"/><path d="M-3.500 0L-1.500-92h3L3.500 0z" fill="#fff"/><path d="M.5 0L0-92h1.500L3.500 0z" fill="#dcd3ea"/>${times(3, (i) => `<path transform="translate(0 -92) rotate(${20 + i * 120})" d="M-2.500 0Q-6-18 0-46 4-18 2.500 0z" fill="#fff" stroke="#d6c8e6" stroke-width="1"/>`)}<circle cy="-92" r="4.500" fill="#ff9cc4"/>`)}${tree(94, 40, 0.6)}${tree(38, 92, 0.7)}${tree(42, 42, 0.5, '#ffa9cf')}`,
  /** A playground with a slide and swings. */
  playground: ({ trim }) =>
    `${ground(28, 28, 80, 80, '#fbe3b4')}${tree(100, 98, 0.75)}${tree(100, 60, 0.7, '#8fdc7a')}${spot(80, 86, 3, `<path d="M-20 3l7-32 7 32M14-7l7-32 7 32" stroke="${trim}" stroke-width="3.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M-13-29l34-10" stroke="${trim}" stroke-width="3.500"/><path d="M-3-32v22M4-34v22" stroke="#8a5a96" stroke-width="1.500"/><path d="M-5-10h11" stroke="#ff5b8d" stroke-width="3.500" stroke-linecap="round"/>`)}${box(58, 44, 16, 16, 3, 24, '#ffd97a')}${poly('#ff7ab8', [74, 44, 27], [58, 44, 27], [66, 52, 46])}${poly('#d95a9a', [58, 44, 27], [58, 60, 27], [66, 52, 46])}${poly('#7fc8f0', [58, 47, 25], [58, 57, 25], [34, 57, 4], [34, 47, 4])}${poly('#b9e4fa', [58, 50, 25], [58, 54, 25], [34, 54, 4], [34, 50, 4])}${oval(44, 86, 12, '#f3cf8e')}${tree(94, 34, 0.55, '#ffa9cf')}`,
  /** A building that is not finished, with a crane beside it. */
  site: ({ trim }) => {
    const floor = (z: number) => `${box(48, 52, 50, 46, z, 4, '#e6dcea')}${[[98, 98], [98, 52], [48, 98], [48, 52]].map(([a, b]) => spot(a - (a > 90 ? 4 : 0), b - (b > 90 ? 4 : 0), z + 4, '<path d="M-2 0v-17h4V0z" fill="#cbbdd6"/>')).join('')}`;
    return `${ground(28, 28, 82, 82, '#f3dcc0')}${floor(3)}${floor(24)}${box(48, 52, 50, 46, 45, 4, '#e6dcea')}${box(74, 74, 20, 20, 49, 13, light(trim, 0.4))}${spot(38, 84, 3, '<path d="M-5 0v-112M5 0v-112" stroke="#f2b134" stroke-width="2.500"/><path d="M-5 0l10-12-10-12 10-12-10-12 10-12-10-12 10-12-10-12 10-12" stroke="#f2b134" stroke-width="1.800" fill="none"/><path d="M-62-100L18-118" stroke="#f2b134" stroke-width="5" stroke-linecap="round"/><path d="M0-126l-40 21M0-126l16 8" stroke="#8a5a96" stroke-width="1.500"/><path d="M0-112v-14" stroke="#f2b134" stroke-width="3"/><path d="M12-117l8-2v10l-8 2z" fill="#8a5a96"/><path d="M-52-101v34" stroke="#8a5a96" stroke-width="1.500"/><path d="M-59-67h14v9h-14z" fill="#ff8fb8"/>')}${times(4, (i) => box(34 + i * 13, 32, 8, 3, 3, 8, i % 2 ? '#ffffff' : '#ff9a6a'))}`;
  },
  /** A small square with a fountain. */
  fountain: ({ trim }) =>
    `${ground(28, 28, 80, 80, '#f6e6ef')}${poly('#fff6fa', [36, 36, 3], [100, 36, 3], [100, 100, 3], [36, 100, 3])}${tree(100, 100, 0.65)}${tree(98, 40, 0.65, '#8fdc7a')}${tree(40, 98, 0.65, '#8fdc7a')}${oval(68, 68, 27, light(trim, 0.3))}${spot(68, 68, 5, '<ellipse rx="23" ry="13.500" fill="#8fdaf3"/><path d="M-4 0v-18h8V0z" fill="#fff"/><ellipse cy="-18" rx="12" ry="5" fill="#fff"/><ellipse cy="-19" rx="9" ry="3.500" fill="#8fdaf3"/><path d="M0-20v-14M0-32q-10 0-11 13M0-32q10 0 11 13M0-34q-17 4-18 32M0-34q17 4 18 32" stroke="#c9f0ff" stroke-width="2" fill="none" stroke-linecap="round"/>')}${box(48, 34, 20, 6, 3, 6, '#d98a5a')}${tree(38, 38, 0.5, '#ffa9cf')}`,
};
