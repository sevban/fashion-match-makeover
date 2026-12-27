import { Texture } from 'pixi.js';
import { CAKE_SLICES } from '../core/board';
import { BALLOON, BOUQUET, CAKE, DOOR, IVY, RIVAL, WALL, KINDS, coverOf, isDiary, type KindName, type Obstacle, type Piece, type Special } from '../core/types';
import { GOLD_EVERY, JUMP_EVERY } from '../core/portals';
import { WHEEL_EVERY } from '../core/wheels';
import { icon, loadIcon, loadImage, markup, shift, type Art } from './icons';
import { PUCKERED, RELAXED } from './lips';

/**
 * Everything on the board, drawn on a 100x100 square with 10 units of bleed on every side.
 * Finished icons are images in `icons/`. What is still drawn here as SVG is placeholder art.
 */
export const TEXTURE_UNITS = 120;
const TEXTURE_PX = 240;

/** A heart centred on 0,0, about 2 units wide. */
const HEART = 'M0 .95C-1.25 .1-1.05-.85-.5-.85-.2-.85 0-.62 0-.4 0-.62 .2-.85 .5-.85 1.05-.85 1.25 .1 0 .95z';
const heart = (x: number, y: number, size: number, attrs: string) =>
  `<path transform="translate(${x} ${y}) scale(${size})" d="${HEART}" ${attrs}/>`;

/** One rose seen from above. */
const roseHead = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})"><circle r="23" fill="#c4183f"/><path d="M-22-4a22 22 0 0 1 44 0c-4 16-40 16-44 0z" fill="#f5365c"/>
  <path d="M-20 6c8 10 32 10 40 0" stroke="#8f0d2c" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M-11-3c0-12 20-13 21-1 0 9-13 10-14 2 0-5 6-6 7-2" stroke="#8f0d2c" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <path d="M-16-8c2-5 6-8 10-9" stroke="#ff9db3" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>`;

/** Flat drawings of the items, for the story's drawn scenes. */
export const DRAWN: Record<KindName, string> = {
  rose: `<path d="M34 54Q8 52 6 74q22 10 34-2zM36 26Q36 6 50 4q14 2 14 22z" fill="#35b765"/><path d="M66 54q26-2 28 20-22 10-34-2z" fill="#259a52"/>
      ${roseHead(27, 33)}${roseHead(73, 33)}${roseHead(50, 67)}`,
  coffee: `<path d="M70 42c20-5 20 22-1 20" stroke="#1668d6" stroke-width="9" fill="none"/>
      <path d="M10 28h64v32c0 16-6 27-20 27H30C16 87 10 76 10 60z" fill="#3fa4ff"/>
      <path d="M60 28h14v32c0 16-6 27-20 27h-8c10-8 14-30 14-59z" fill="#1f7de6"/>
      <ellipse cx="42" cy="28" rx="32" ry="12" fill="#d5ecff"/><ellipse cx="42" cy="29" rx="26" ry="8.5" fill="#c8925c"/>
      <path d="M42 36c-14-4-12-11-6-11 3 0 5 1 6 3 1-2 3-3 6-3 6 0 8 7-6 11z" fill="#fff6e8"/>
      <path d="M17 46v16" stroke="#c4e4ff" stroke-width="5" stroke-linecap="round"/>`,
  letter: `<rect x="8" y="20" width="84" height="62" rx="8" fill="#ffd045"/>
      <path d="M10 79l32-30h16l32 30q-2 3-6 3H16q-4 0-6-3z" fill="#ffe07d"/>
      <path d="M92 28v46q0 8-8 8h-9q10-20 9-60 8 0 8 6z" fill="#eda50f" fill-opacity=".55"/>
      <path d="M9 25q2-5 7-5h68q5 0 7 5L56 55q-6 5-12 0z" fill="#ffe99f"/>
      <path d="M9 25l35 30q6 5 12 0l35-30" stroke="#d18a06" stroke-width="3.5" fill="none" stroke-linejoin="round"/>
      ${heart(50, 53, 14, 'fill="#e0284f"')}${heart(46, 48, 3, 'fill="#ff9db3"')}`,
  chocolates: `${heart(50, 53, 43, 'fill="#6a2bbd"')}${heart(50, 48, 42, 'fill="#a765ff"')}
      <path d="M50 88C75 71 92 54 89 34 87 18 74 11 64 13c14 14 6 50-14 75z" fill="#8443e0"/>
      <path d="M14 47C35 58 65 58 87 45" stroke="#ffd34d" stroke-width="9" fill="none"/>
      <path d="M50 52C34 34 24 44 28 52s16 6 22 0zM50 52c16-18 26-8 22 0s-16 6-22 0z" fill="#ffe07d" stroke="#d18a06" stroke-width="2.5"/>
      <circle cx="50" cy="52" r="6" fill="#ffc21f" stroke="#d18a06" stroke-width="2.5"/>
      <path d="M19 33c1-7 5-11 11-12" stroke="#e2cbff" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  teddy: `<circle cx="22" cy="25" r="15" fill="#e8731a"/><circle cx="78" cy="25" r="15" fill="#c9590c"/><circle cx="22" cy="25" r="8" fill="#ffd0a3"/><circle cx="78" cy="25" r="8" fill="#f5b683"/>
      <circle cx="50" cy="54" r="36" fill="#ff9440"/><path d="M66 22a36 36 0 0 1-32 64c30 2 44-34 32-64z" fill="#e8731a"/>
      <ellipse cx="50" cy="67" rx="18" ry="14" fill="#ffe3c7"/><path d="M43 59h14q1 7-7 8-8-1-7-8z" fill="#5a2410"/>
      <path d="M50 67v4M42 72q8 6 16 0" stroke="#5a2410" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="35" cy="48" r="5.5" fill="#5a2410"/><circle cx="65" cy="48" r="5.5" fill="#5a2410"/><circle cx="33.5" cy="46" r="1.8" fill="#fff"/><circle cx="63.5" cy="46" r="1.8" fill="#fff"/>
      <path d="M24 42c3-7 8-11 14-13" stroke="#ffc899" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
  ticket: `<path d="M3 25h94v16a9 9 0 0 0 0 18v16H3V59a9 9 0 0 0 0-18z" fill="#2fc27a"/>
      <path d="M3 66h94v9H3z" fill="#1c9c5d"/><path d="M70 25h27v16a9 9 0 0 0 0 18v16H70z" fill="#5fdf9f"/><path d="M70 66h27v9H70z" fill="#37bd7c"/>
      <path d="M70 29v43" stroke="#0f7a48" stroke-width="3.5" stroke-dasharray="5 4.5"/>
      <path d="M40 32l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffe07d"/>
      <path d="M8 31h14" stroke="#c4ffe0" stroke-width="4" stroke-linecap="round"/>${heart(83, 49, 7, 'fill="#fff"')}`,
};

/** The colour of each item's particles and blasts. */
const COLORS: Record<KindName, number> = { rose: 0xe8323a, coffee: 0x2fa8ea, letter: 0xffe08a, chocolates: 0x9a55ea, teddy: 0xdd7a2c, ticket: 0xf0a81c };

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** A love lock, and the chain it holds across an item. */
const LOCK: Art = ['<path d="M-1 12L101 88" stroke="#33203a" stroke-width="13" stroke-linecap="round"/><path d="M-1 12L101 88" stroke="#dfe6f2" stroke-width="8" stroke-linecap="round" stroke-dasharray="11 10"/>', icon('lock', 64, 72, 70)];

/** An alarm clock with the moves left on its face. It turns red for the last three. */
const clockArt = (left: number | string) => {
  const late = typeof left === 'number' && left <= 3;
  return `<path d="M28 84l-9 12M72 84l9 12" stroke="#4a1030" stroke-width="10" stroke-linecap="round"/><path d="M8 34A20 20 0 0 1 38 9zM92 34A20 20 0 0 0 62 9z" fill="#ffc21f" stroke="#4a1030" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="50" cy="54" r="42" fill="${late ? '#e0284f' : '#1fa7b8'}" stroke="#4a1030" stroke-width="5"/><circle cx="50" cy="54" r="34" fill="${late ? '#ffe3ea' : '#fff'}"/>
    ${left === '' ? '<path d="M50 34v21l14 8" stroke="#4a1030" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : `<text x="50" y="71" text-anchor="middle" font-family="system-ui, sans-serif" font-size="${String(left).length > 1 ? 48 : 54}" font-weight="800" fill="${late ? '#b3123a' : '#4a1030'}">${left}</text>`}`;
};
/** The highest number a clock can show. Bought moves can take it further. */
const CLOCK_MAX = 40;

/** The badge on each pair of dance partners. They differ in shape as well as colour. */
const PARTNER_FACES = [
  ['#ff3d6e', heart(50, 53, 27, 'fill="#fff"')],
  ['#1f7ae0', '<path d="M50 21l8.500 18 19.500 2.700-14.200 13.700 3.500 19.600L50 65.600 32.700 75l3.500-19.600L22 41.700 41.500 39z" fill="#fff"/>'],
  ['#259a52', '<path d="M42 68V30l28-6v36" stroke="#fff" stroke-width="7" fill="none" stroke-linejoin="round"/><circle cx="35" cy="68" r="10" fill="#fff"/><circle cx="63" cy="61" r="10" fill="#fff"/>'],
];
export const PARTNER_COLORS = [0xff3d6e, 0x1f7ae0, 0x259a52];
const partnerArt = (pair: number) => `<circle cx="50" cy="50" r="42" fill="${PARTNER_FACES[pair - 1][0]}" stroke="#fff" stroke-width="6"/><circle cx="50" cy="50" r="46" fill="none" stroke="#4a1030" stroke-width="4"/>${PARTNER_FACES[pair - 1][1]}`;

/** A smooth rival in dark glasses and a sharp suit, with a heart for each hit left. */
const rivalArt = (left: number) => `<path d="M6 98q0-26 24-31h40q24 5 24 31z" fill="#23233f" stroke="#120f24" stroke-width="4" stroke-linejoin="round"/><path d="M36 66l14 24 14-24z" fill="#fff"/><path d="M46 70h8l3 18-7 8-7-8z" fill="#e0284f"/>
  <path d="M30 66l-8 10 20 14 8-12zM70 66l8 10-20 14-8-12z" fill="#3b3b66" stroke="#120f24" stroke-width="2.500" stroke-linejoin="round"/>
  <path d="M25 34q-6 0-6 9t8 10M75 34q6 0 6 9t-8 10" fill="#e8a878" stroke="#5a2a1a" stroke-width="3"/><path d="M25 26q0-14 25-14t25 14v22q0 24-25 24T25 48z" fill="#f2b98c" stroke="#5a2a1a" stroke-width="3.500"/>
  <path d="M21 36Q14 6 44 1q34-6 38 18 1 9-3 17-3-13-12-16-20 7-38 1-5 5-8 15z" fill="#2b1a3a" stroke="#120f24" stroke-width="3.500" stroke-linejoin="round"/><path d="M32 12q12-7 28-5" stroke="#7a5aa0" stroke-width="4.500" fill="none" stroke-linecap="round"/>
  <path d="M26 34h48l-2 9q-2 7-10 7t-10-9h-4q-2 9-10 9t-10-7z" fill="#120f24"/><path d="M32 38l7 6M57 38l7 6" stroke="#8fb8ff" stroke-width="3.500" stroke-linecap="round"/>
  <path d="M50 54q-5-4-9 0-4 4-9 1 5 7 12 6 4 0 6-3 2 3 6 3 7 1 12-6-5 3-9-1-4-4-9 0z" fill="#2b1a3a"/><path d="M44 65q8 3 13-2" stroke="#5a2a1a" stroke-width="3" fill="none" stroke-linecap="round"/>
  ${Array.from({ length: left }, (_, i) => heart(50 + (i - (left - 1) / 2) * 30, 88, 15, 'fill="#ff3d6e" stroke="#fff" stroke-width=".28"')).join('')}`;

/** A potion bottle, with whatever is in it. */
const potionArt = (inside: Art): Art => [`<path d="M37 4h26v16c20 6 35 21 35 42 0 22-20 36-48 36S2 84 2 62c0-21 15-36 35-42z" fill="#fff" stroke="#4a1030" stroke-width="5" stroke-linejoin="round"/>
  <path d="M8 58c0-6 1-11 4-16h76c3 5 4 10 4 16 0 22-16 34-42 34S8 80 8 58z" fill="#ffb8dc"/><rect x="33" y="1" width="34" height="13" rx="5" fill="#b0703a" stroke="#4a1030" stroke-width="4"/>`, ...shift(inside, 19, 27, 0.62)];

/** A shut diary with a strap, and an item on its cover. */
const diaryArt = (item: Art): Art => [`<path d="M14 6h70a10 10 0 0 1 10 10v72a8 8 0 0 1-8 8H14z" fill="#fff6e6" stroke="#3a1a5e" stroke-width="4"/><path d="M24 90h66" stroke="#d9c3a5" stroke-width="4"/>
  <path d="M14 2h70a10 10 0 0 1 10 10v66a8 8 0 0 1-8 8H16q-4 0-4 5 0 4 4 5-10 0-10-10V12A10 10 0 0 1 14 2z" fill="#7a3fc0" stroke="#3a1a5e" stroke-width="4"/><path d="M8 12a8 8 0 0 1 8-8h4v82h-5q-5 0-7 3z" fill="#5a2a96"/>
  <circle cx="53" cy="43" r="37" fill="#ffe9f3" stroke="#ffc21f" stroke-width="4"/>`, ...shift(item, 18.5, 8.5, 0.69),
  `<path d="M86 36h10a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H86z" fill="#ffc21f" stroke="#3a1a5e" stroke-width="3.500"/>`];

/** A round cake on a plate, seen from above, with some of its slices left. */
function cakeArt(slices: number): string {
  const at = (r: number, turn: number) => `${(50 + r * Math.sin((turn * 2 * Math.PI) / CAKE_SLICES)).toFixed(1)} ${(50 - r * Math.cos((turn * 2 * Math.PI) / CAKE_SLICES)).toFixed(1)}`;
  const slice = Array.from({ length: slices }, (_, i) => {
    const berry = at(27, i + 0.5).split(' ');
    return `<path d="M50 50L${at(41, i)}A41 41 0 0 1 ${at(41, i + 1)}z" fill="${i % 2 ? '#ffb3d1' : '#ffe3ee'}" stroke="#8a1552" stroke-width="2.200" stroke-linejoin="round"/>
      <path d="M${at(35, i + 0.12)}A35 35 0 0 1 ${at(35, i + 0.88)}" stroke="#fff" stroke-width="4" stroke-dasharray="1 6.500" fill="none" stroke-linecap="round"/>
      <circle cx="${berry[0]}" cy="${berry[1]}" r="5.500" fill="#e0284f" stroke="#8a1552" stroke-width="2"/><circle cx="${+berry[0] - 2}" cy="${+berry[1] - 2}" r="1.600" fill="#ffc4d4"/>`;
  }).join('');
  return `<circle cx="50" cy="50" r="49" fill="#8d7cc4"/><circle cx="50" cy="50" r="47" fill="#fff"/><circle cx="50" cy="50" r="41" fill="#e9e2f7"/>
    ${slice}${slices ? heart(50, 50, 12, 'fill="#8a1552"') + heart(50, 50, 9, 'fill="#ffc21f"') : ''}`;
}

/** Behind the key an item carries, which would be lost against anything gold. */
const KEY_BADGE = '<circle cx="74" cy="74" r="29" fill="#4a1030" stroke="#ffd34d" stroke-width="3.500"/>';

/** A square with its light off. It covers whatever is on it. */
const DARK = `<rect width="100" height="100" rx="14" fill="#1b1033"/><path d="M5 22Q5 5 22 5h56q17 0 17 17-6-8-18-8H23Q11 14 5 22z" fill="#3a2a63"/>
  <path d="M50 24a24 24 0 0 0-14 43q4 4 4 9h20q0-5 4-9a24 24 0 0 0-14-43z" fill="#33255a" stroke="#8d7cc4" stroke-width="4.500" stroke-linejoin="round"/>
  <path d="M42 82h16M45 89h10M43 54l7 6 7-6M50 60v15" stroke="#8d7cc4" stroke-width="4.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

/** A gift box round an item. It starts closed, then the paper tears open in two steps until the item is free. */
const INSIDE = '<rect x="6" y="6" width="88" height="88" rx="8" fill="#7a1048"/>';
function giftArt(item: Art, layers: number): Art {
  if (layers === 3) return [icon('gift')];
  return layers === 2 ? [INSIDE, ...shift(item, 24, 24, 0.52), icon('gift-torn')] : [INSIDE, ...shift(item, 17, 17, 0.66), icon('gift-open')];
}

/** A square of a sushi belt that runs to the right: rails, and arrows that show past the item on top. */
const BELT = `<rect x="-2" y="3" width="104" height="94" fill="#2b3a5c"/><path d="M-2 8h104M-2 92h104" stroke="#c9d6ee" stroke-width="6"/>
  <path d="M6 30l16 20L6 70M42 30l16 20-16 20M78 30l16 20-16 20" fill="none" stroke="#6f8cc9" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
/** The floor of a wheel, seen from the front: a rim with lights, and spokes that show between the items. */
const WHEEL = (() => {
  const round = (n: number, r: number, draw: (x: number, y: number, i: number) => string) =>
    Array.from({ length: n }, (_, i) => draw(50 + r * Math.cos((i * 2 * Math.PI) / n), 50 + r * Math.sin((i * 2 * Math.PI) / n), i)).join('');
  return `<rect width="100" height="100" rx="8" fill="#1d5c72"/><circle cx="50" cy="50" r="47" fill="#2c8aa3" stroke="#ffd34d" stroke-width="3.500"/><circle cx="50" cy="50" r="24" fill="none" stroke="#ffd34d" stroke-width="2"/>
    ${round(8, 45, (x, y) => `<path d="M50 50L${x.toFixed(1)} ${y.toFixed(1)}" stroke="#ffd34d" stroke-width="2"/>`)}${round(16, 47, (x, y, i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.900" fill="${i % 2 ? '#fff' : '#ff5b8d'}"/>`)}`;
})();
/** The hub of a wheel, with the moves left until it turns. */
const hubArt = (left: number) => `<circle cx="50" cy="50" r="44" fill="${left === 1 ? '#e0284f' : '#ffd34d'}" stroke="#4a1030" stroke-width="7"/><path d="M20 40a32 32 0 0 1 52-14M74 10v18H56" fill="none" stroke="${left === 1 ? '#fff' : '#a86400'}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="50" y="74" text-anchor="middle" font-family="system-ui, sans-serif" font-size="50" font-weight="800" fill="${left === 1 ? '#fff' : '#4a1030'}">${left}</text>`;
/** A wheel by itself, as the help shows it. */
export const wheelSvg = (px = TEXTURE_PX) => wrap(shadowed(`${WHEEL}<g transform="translate(29 29) scale(.42)">${hubArt(WHEEL_EVERY)}</g>`), px);

/** A square of ice, with light on it and marks from skates. */
const ICE = `<rect x="-2" y="-2" width="104" height="104" fill="#9fdcf5"/><path d="M-2 62L62-2H96L-2 96z" fill="#c9f0fd"/><path d="M8 -2h12L-2 20V8z" fill="#fff"/>
  <path d="M58 90q22-6 34-28M12 40q14-2 22-12M72 98q14-6 22-18" stroke="#fff" stroke-width="4.500" fill="none" stroke-linecap="round"/><rect x="-2" y="-2" width="104" height="104" fill="none" stroke="#6fbfe3" stroke-width="3"/>`;
/** Ice by itself, as the help shows it. */
export const iceSvg = (px = TEXTURE_PX) => wrap(shadowed(ICE), px);
/** The love meter's heart. */
export const loveSvg = (px = TEXTURE_PX) => picture([icon('heart')], px);
/** A portal with its countdown, as the help shows moving ones. */
export const movingSvg = (px = TEXTURE_PX) => picture([...portalArt(), ...shift([hubArt(JUMP_EVERY)], 56, 52, 0.46)], px);
/** A belt by itself, as the help shows it. */
export const beltSvg = (px = TEXTURE_PX) => wrap(shadowed(BELT), px);

export const bouquetSvg = (px = TEXTURE_PX) => picture([icon('bouquet')], px);
/** Marks the end of a route, where bouquets are handed over. */
const DOORSTEP = '<path d="M4 91h92v7q0 3-4 3H8q-4 0-4-3z" fill="#ffd34d" stroke="#5a1236" stroke-width="2.500"/><path d="M41 93l9 5 9-5" fill="none" stroke="#5a1236" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>';

/** An obstacle by itself, as goals show it. */
export function obstacleSvg(type: Obstacle, px = TEXTURE_PX): string {
  const alone: Record<Obstacle, string | Art> = {
    // A little blue inside, or it would hardly show on a light panel.
    bubble: ['<circle cx="50" cy="50" r="46" fill="#5fb8f5" fill-opacity=".5"/>', icon('bubble')],
    lock: [icon('lock')],
    wall: [icon('wall')],
    gift: [icon('gift')],
    ivy: [icon('ivy')],
    dark: DARK,
    door: [icon('door')],
    cake: cakeArt(CAKE_SLICES),
    balloon: [icon('balloon')],
    rival: rivalArt(3),
    clock: clockArt(''),
    partner: `<g transform="translate(-2 -2) scale(.62)">${partnerArt(1)}</g><g transform="translate(40 40) scale(.62)">${partnerArt(1)}</g>`,
    potion: potionArt([icon('heart', 90)]),
    diary: diaryArt([icon('heart', 90)]),
  };
  return picture([alone[type]].flat(), px);
}

/** One for each pair of portals. They differ in brightness as well as hue. */
export const PORTAL_COLORS = [0x35dcff, 0xffa526, 0xb6ff5c];
const PORTAL_ICONS = ['portal-1', 'portal-2', 'portal-3'] as const;

export const GOLD = 0xffd34d;

/** The light a portal throws on its square, under the item. */
const portalGlow = (color: number, out: boolean) =>
  `<linearGradient id="p" x1="0" x2="0" y1="${out ? 0 : 1}" y2="${out ? 1 : 0}"><stop offset="0" stop-color="${hex(color)}"/><stop offset=".8" stop-color="${hex(color)}" stop-opacity=".15"/></linearGradient>
    <rect x="2" y="2" width="96" height="96" rx="18" fill="url(#p)"/>`;

/** One end of a portal, over the item. The way in is a dark hole at the foot of the square, and the way out a bright one at the top. */
function portalRim(pair: number, out: boolean): Art {
  const y = out ? 10 : 90;
  const ring = icon(PORTAL_ICONS[pair], 106, 50, y, 0, 0.6);
  // The arrow and the light in the hole tell the two ends apart.
  return [ring, `${out ? `<ellipse cx="50" cy="${y - 1}" rx="37" ry="6.500" fill="#fff"/>` : ''}<path d="M40 ${y - 4}l10 6 10-6" fill="none" stroke="${out ? '#2a0420' : hex(PORTAL_COLORS[pair])}" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>`];
}

/** A golden portal, over the item. It counts down the moves until it is ready, and then shows a star. */
function goldenRim(left: number): Art {
  const badge = left
    ? `<text x="50" y="30" text-anchor="middle" font-family="system-ui, sans-serif" font-size="25" font-weight="800" fill="#4a1030">${left}</text>`
    : '<path transform="translate(50 21.500) scale(1.150)" d="M0-11l3.200 6.800 7.300 1-5.300 5.100 1.300 7.300L0 5.700l-6.500 3.500 1.300-7.300-5.300-5.100 7.300-1z" fill="#e0284f"/>';
  return [icon('golden', 108, 50, 14, 0, 0.8), badge];
}

/** The golden portal in the help. */
export const goldenSvg = (px = TEXTURE_PX) => picture(shift(goldenRim(0), 0, 36, 1), px);

/** A portal by itself, as goals show it: a heart on its way through. */
export const portalSvg = (px = TEXTURE_PX) => picture(portalArt(), px);
const portalArt = (): Art => [icon('portal-1', 104, 50, 70), icon('heart', 56, 50, 38)];

/** An item, or a special piece made from it. */
function pieceArt(kind: number, special: Special): Art {
  if (special === 'ball') return [icon('ball', 108)];
  const item = icon(KINDS[kind]);
  switch (special) {
    case 'none': return [item];
    // Cupid's arrow lies across the item, with a heart at each end to show which way it clears.
    case 'row': return [item, icon('arrow', 118)];
    case 'col': return [item, icon('arrow', 118, 50, 50, 90)];
    case 'wings': return [icon('wings', 120, 50, 40), ...shift([item], 19, 27, 0.62)];
    case 'firework': return [icon('firework', 120), ...shift([item], 21, 21, 0.58)];
  }
}
export const pieceSvg = (kind: number, special: Special, px = TEXTURE_PX) => picture(pieceArt(kind, special), px);

let shadows = 0;
/** A soft shadow under the whole piece. Each has its own id, as icons share one page. */
export function shadowed(body: string): string {
  const id = `shadow${shadows++}`;
  return `<filter id="${id}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="2.5" flood-color="#2a0420" flood-opacity=".7"/></filter><g filter="url(#${id})">${body}</g>`;
}

export const wrap = (body: string, px: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="-10 -10 120 120">${body}</svg>`;

/** A drawing with its shadow, for the page. */
export const picture = (art: Art, px = TEXTURE_PX) => wrap(shadowed(markup(art)), px);

const STAR = '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><path d="M24 2l5 17 17 5-17 5-5 17-5-17-17-5 17-5z" fill="#fff"/></svg>';

const SPARK_HEART = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">${heart(24, 23, 20, 'fill="#fff"')}</svg>`;
/** A soft round light, tinted and added over the board. */
const GLOW = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><radialGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#fff" stop-opacity=".62"/><stop offset=".65" stop-color="#fff" stop-opacity=".17"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><circle cx="64" cy="64" r="64" fill="url(#g)"/></svg>';

const textures = new Map<string, Texture>();
const key = (kind: number, special: Special) => (special === 'ball' ? 'ball' : `${kind}-${special}`);

export const textureFor = ({ kind, special, layers, gift, key: carries }: Pick<Piece, 'kind' | 'special' | 'layers' | 'gift' | 'key'>) =>
  textures.get(kind === BOUQUET ? 'bouquet' : kind === IVY ? 'ivy' : kind === DOOR ? 'door' : kind === CAKE ? 'nothing' : kind === BALLOON ? 'balloon' : kind === RIVAL ? `rival-${layers}` : isDiary(kind) ? `diary-${coverOf(kind)}` : carries ? `${kind}-key` : kind === WALL ? `wall-${layers}` : gift ? `${kind}-gift-${layers}` : layers ? `${kind}-locked` : key(kind, special))!;
export const portalTexture = (pair: number, end: 'in' | 'out', part: 'glow' | 'rim') => textures.get(`portal-${pair}-${end}-${part}`)!;
export const goldenTexture = (part: 'glow' | number) => textures.get(`golden-${part}`)!;
export const clockTexture = (left: number) => textures.get(`clock-${Math.min(left, CLOCK_MAX)}`)!;
export const wheelTexture = () => textures.get('wheel')!;
export const hubTexture = (left: number) => textures.get(`hub-${left}`)!;
export const iceTexture = () => textures.get('ice')!;
export const partnerTexture = (pair: number) => textures.get(`partner-${pair}`)!;
/** The bottle on an item that turns into `next`. */
export const potionTexture = (next: number) => textures.get(`potion-${next}`)!;
export const beltTexture = () => textures.get('belt')!;
export const doorstepTexture = () => textures.get('doorstep')!;
export const cakeTexture = (slices: number) => textures.get(`cake-${slices}`)!;
export const darkTexture = () => textures.get('dark')!;
export const bubbleTexture = () => textures.get('bubble')!;
/** A star earned at the end of a level. */
export const goldStarTexture = () => textures.get('gold-star')!;
export const starTexture = () => textures.get('star')!;
export const heartTexture = () => textures.get('heart')!;
export const glowTexture = () => textures.get('glow')!;
export const wingTexture = () => textures.get('wing')!;
export const hammerTexture = () => textures.get('hammer')!;
export const bigKissTextures = () => ['puckered', 'relaxed'].map((name) => textures.get(name)!);
export const colorOf = (kind: number) => (kind < 0 ? 0xffffff : COLORS[KINDS[kind]]);

function canvasOf(px: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

const loadSvg = (svg: string) => loadImage(`data:image/svg+xml,${encodeURIComponent(svg)}`);

async function rasterise(svg: string): Promise<Texture> {
  const image = await loadSvg(svg);
  const { canvas, ctx } = canvasOf(image.width);
  canvas.height = image.height;
  ctx.drawImage(image, 0, 0);
  return textureOf(canvas);
}

/** Icons go onto the canvas one by one, because Safari can leave out an image that is inside an SVG. */
async function paint(art: Art, px: number, shadow: boolean): Promise<Texture> {
  const images = await Promise.all(art.map((layer) => (typeof layer === 'string' ? loadSvg(wrap(layer, px)) : loadIcon(layer.icon))));
  const unit = px / TEXTURE_UNITS;
  const { canvas, ctx } = canvasOf(px);
  for (const [i, layer] of art.entries()) {
    if (typeof layer === 'string') {
      ctx.drawImage(images[i], 0, 0);
      continue;
    }
    const half = (layer.size * unit) / 2;
    ctx.save();
    ctx.translate((layer.x + 10) * unit + half, (layer.y + 10) * unit + half);
    ctx.rotate((layer.turn * Math.PI) / 180);
    ctx.scale(1, layer.flat);
    ctx.drawImage(images[i], -half, -half, half * 2, half * 2);
    ctx.restore();
  }
  if (!shadow) return textureOf(canvas);
  // The same shadow as `shadowed`. A canvas blurs by half of the number it is given.
  const cast = canvasOf(px);
  cast.ctx.shadowColor = 'rgba(42, 4, 32, .7)';
  cast.ctx.shadowOffsetY = 6 * unit;
  cast.ctx.shadowBlur = 5 * unit;
  cast.ctx.drawImage(canvas, 0, 0);
  return textureOf(cast.canvas);
}

function textureOf(canvas: HTMLCanvasElement): Texture {
  const texture = Texture.from(canvas);
  texture.source.autoGenerateMipmaps = true;
  texture.source.updateMipmaps();
  return texture;
}

export async function loadTextures() {
  const jobs: [string, string][] = [
    ['star', STAR],
    ['heart', SPARK_HEART],
    ['glow', GLOW],
    ['puckered', PUCKERED],
    ['relaxed', RELAXED],
    ['belt', wrap(BELT, TEXTURE_PX)],
    ['ice', wrap(ICE, TEXTURE_PX)],
    ['wheel', wrap(WHEEL, TEXTURE_PX * 2)],
    ...Array.from({ length: WHEEL_EVERY }, (_, i): [string, string] => [`hub-${i + 1}`, wrap(hubArt(i + 1), TEXTURE_PX / 2)]),
    ['doorstep', wrap(DOORSTEP, TEXTURE_PX)],
    ['golden-glow', wrap(portalGlow(GOLD, true), TEXTURE_PX)],
    ...PORTAL_COLORS.flatMap((color, pair) =>
      (['in', 'out'] as const).flatMap((end): [string, string][] => [
        [`portal-${pair}-${end}-glow`, wrap(portalGlow(color, end === 'out'), TEXTURE_PX)],
      ]),
    ),
    // The quarters of a cake show nothing themselves. One picture covers all four.
    ['nothing', wrap('', 8)],
    ...Array.from({ length: CAKE_SLICES }, (_, i): [string, string] => [`cake-${i + 1}`, wrap(cakeArt(i + 1), TEXTURE_PX * 2)]),
    ...[1, 2, 3].map((left): [string, string] => [`rival-${left}`, wrap(shadowed(rivalArt(left)), TEXTURE_PX)]),
    // Drawn at half the size of a piece.
    ...PARTNER_FACES.map((_, i): [string, string] => [`partner-${i + 1}`, wrap(partnerArt(i + 1), TEXTURE_PX / 2)]),
    ...Array.from({ length: CLOCK_MAX + 1 }, (_, left): [string, string] => [`clock-${left}`, wrap(clockArt(left), TEXTURE_PX / 2)]),
    ['dark', wrap(DARK, TEXTURE_PX)],
  ];
  /** Anything with an icon in it. */
  const painted: [name: string, art: Art, px?: number, shadow?: boolean][] = [
    ['hammer', [icon('hammer')]],
    ['gold-star', [icon('star')]],
    ['balloon', [icon('balloon')]],
    ['bouquet', [icon('bouquet')]],
    ['ivy', [icon('ivy')]],
    ['door', [icon('door')]],
    ['wall-1', [icon('wall-cracked')]],
    ['wall-2', [icon('wall')]],
    ['bubble', [icon('bubble')], TEXTURE_PX, false],
    // The left wing, with its joint in the middle. The right one is its mirror image.
    ['wing', [icon('wing', 66, 26, 36)], TEXTURE_PX, false],
    ...Array.from({ length: GOLD_EVERY + 1 }, (_, left): (typeof painted)[number] => [`golden-${left}`, goldenRim(left), TEXTURE_PX, false]),
    ...PORTAL_COLORS.flatMap((_, pair) => (['in', 'out'] as const).map((end): (typeof painted)[number] => [`portal-${pair}-${end}-rim`, portalRim(pair, end === 'out'), TEXTURE_PX, false])),
    ['ball', pieceArt(-1, 'ball')],
    ...KINDS.flatMap((name, kind): typeof painted => {
      const item = icon(name);
      return [
        ...(['none', 'row', 'col', 'firework', 'wings'] as const).map((s): (typeof painted)[number] => [key(kind, s), pieceArt(kind, s)]),
        ...[1, 2, 3].map((n): (typeof painted)[number] => [`${kind}-gift-${n}`, giftArt([item], n)]),
        [`${kind}-locked`, [item, ...LOCK]],
        [`${kind}-key`, [item, KEY_BADGE, icon('key', 48, 74, 74)]],
        [`diary-${kind}`, diaryArt([item])],
        [`potion-${kind}`, potionArt([item]), TEXTURE_PX / 2, false],
      ];
    }),
  ];
  await Promise.all([
    ...jobs.map(async ([name, svg]) => textures.set(name, await rasterise(svg))),
    ...painted.map(async ([name, art, px = TEXTURE_PX, shadow = true]) => textures.set(name, await paint(art, px, shadow))),
  ]);
}
