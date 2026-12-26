import { Texture } from 'pixi.js';
import { CAKE_SLICES } from '../core/board';
import { BALLOON, BOUQUET, CAKE, DOOR, IVY, RIVAL, WALL, KINDS, coverOf, isDiary, type KindName, type Obstacle, type Piece, type Special } from '../core/types';
import { GOLD_EVERY, JUMP_EVERY } from '../core/portals';
import { WHEEL_EVERY } from '../core/wheels';
import { PUCKERED, RELAXED } from './lips';

/**
 * Placeholder art, drawn as SVG on a 100x100 square with 10 units of bleed on every side.
 * To use final art, replace the entries of ITEMS (or load images in `loadTextures`).
 */
export const TEXTURE_UNITS = 120;
const TEXTURE_PX = 240;

interface Item {
  /** Used for particles and blasts. */
  color: number;
  art: string;
}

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

export const ITEMS: Record<KindName, Item> = {
  rose: {
    color: 0xf5365c,
    art: `<path d="M34 54Q8 52 6 74q22 10 34-2zM36 26Q36 6 50 4q14 2 14 22z" fill="#35b765"/><path d="M66 54q26-2 28 20-22 10-34-2z" fill="#259a52"/>
      ${roseHead(27, 33)}${roseHead(73, 33)}${roseHead(50, 67)}`,
  },
  coffee: {
    color: 0x2f9bff,
    art: `<path d="M70 42c20-5 20 22-1 20" stroke="#1668d6" stroke-width="9" fill="none"/>
      <path d="M10 28h64v32c0 16-6 27-20 27H30C16 87 10 76 10 60z" fill="#3fa4ff"/>
      <path d="M60 28h14v32c0 16-6 27-20 27h-8c10-8 14-30 14-59z" fill="#1f7de6"/>
      <ellipse cx="42" cy="28" rx="32" ry="12" fill="#d5ecff"/><ellipse cx="42" cy="29" rx="26" ry="8.5" fill="#c8925c"/>
      <path d="M42 36c-14-4-12-11-6-11 3 0 5 1 6 3 1-2 3-3 6-3 6 0 8 7-6 11z" fill="#fff6e8"/>
      <path d="M17 46v16" stroke="#c4e4ff" stroke-width="5" stroke-linecap="round"/>`,
  },
  letter: {
    color: 0xffc533,
    art: `<rect x="8" y="20" width="84" height="62" rx="8" fill="#ffd045"/>
      <path d="M10 79l32-30h16l32 30q-2 3-6 3H16q-4 0-6-3z" fill="#ffe07d"/>
      <path d="M92 28v46q0 8-8 8h-9q10-20 9-60 8 0 8 6z" fill="#eda50f" fill-opacity=".55"/>
      <path d="M9 25q2-5 7-5h68q5 0 7 5L56 55q-6 5-12 0z" fill="#ffe99f"/>
      <path d="M9 25l35 30q6 5 12 0l35-30" stroke="#d18a06" stroke-width="3.5" fill="none" stroke-linejoin="round"/>
      ${heart(50, 53, 14, 'fill="#e0284f"')}${heart(46, 48, 3, 'fill="#ff9db3"')}`,
  },
  chocolates: {
    color: 0xa45cff,
    art: `${heart(50, 53, 43, 'fill="#6a2bbd"')}${heart(50, 48, 42, 'fill="#a765ff"')}
      <path d="M50 88C75 71 92 54 89 34 87 18 74 11 64 13c14 14 6 50-14 75z" fill="#8443e0"/>
      <path d="M14 47C35 58 65 58 87 45" stroke="#ffd34d" stroke-width="9" fill="none"/>
      <path d="M50 52C34 34 24 44 28 52s16 6 22 0zM50 52c16-18 26-8 22 0s-16 6-22 0z" fill="#ffe07d" stroke="#d18a06" stroke-width="2.5"/>
      <circle cx="50" cy="52" r="6" fill="#ffc21f" stroke="#d18a06" stroke-width="2.5"/>
      <path d="M19 33c1-7 5-11 11-12" stroke="#e2cbff" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  },
  teddy: {
    color: 0xff8a2b,
    art: `<circle cx="22" cy="25" r="15" fill="#e8731a"/><circle cx="78" cy="25" r="15" fill="#c9590c"/><circle cx="22" cy="25" r="8" fill="#ffd0a3"/><circle cx="78" cy="25" r="8" fill="#f5b683"/>
      <circle cx="50" cy="54" r="36" fill="#ff9440"/><path d="M66 22a36 36 0 0 1-32 64c30 2 44-34 32-64z" fill="#e8731a"/>
      <ellipse cx="50" cy="67" rx="18" ry="14" fill="#ffe3c7"/><path d="M43 59h14q1 7-7 8-8-1-7-8z" fill="#5a2410"/>
      <path d="M50 67v4M42 72q8 6 16 0" stroke="#5a2410" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="35" cy="48" r="5.5" fill="#5a2410"/><circle cx="65" cy="48" r="5.5" fill="#5a2410"/><circle cx="33.5" cy="46" r="1.8" fill="#fff"/><circle cx="63.5" cy="46" r="1.8" fill="#fff"/>
      <path d="M24 42c3-7 8-11 14-13" stroke="#ffc899" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
  },
  ticket: {
    color: 0x2fc27a,
    art: `<path d="M3 25h94v16a9 9 0 0 0 0 18v16H3V59a9 9 0 0 0 0-18z" fill="#2fc27a"/>
      <path d="M3 66h94v9H3z" fill="#1c9c5d"/><path d="M70 25h27v16a9 9 0 0 0 0 18v16H70z" fill="#5fdf9f"/><path d="M70 66h27v9H70z" fill="#37bd7c"/>
      <path d="M70 29v43" stroke="#0f7a48" stroke-width="3.5" stroke-dasharray="5 4.5"/>
      <path d="M40 32l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffe07d"/>
      <path d="M8 31h14" stroke="#c4ffe0" stroke-width="4" stroke-linecap="round"/>${heart(83, 49, 7, 'fill="#fff"')}`,
  },
};

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** Cupid's arrow across the item, with a heart at each end to show which way it clears. */
const ARROW = `<path d="M6 50h88" stroke="#5a1236" stroke-width="15" stroke-linecap="round"/><path d="M6 50h88" stroke="#ffd34d" stroke-width="7" stroke-linecap="round"/>
  <g fill="#ff3d6e" stroke="#5a1236" stroke-width=".2"><path transform="translate(3 50) rotate(90) scale(14)" d="${HEART}"/><path transform="translate(97 50) rotate(-90) scale(14)" d="${HEART}"/></g>`;

/** The firework: a spiky burst with sparks flying off it and the item in the middle. */
const spikes = (points: number, outer: number, inner: number) =>
  `M${Array.from({ length: points * 2 }, (_, i) => {
    const [r, angle] = [i % 2 ? inner : outer, (i * Math.PI) / points];
    return `${(50 + r * Math.sin(angle)).toFixed(1)} ${(50 - r * Math.cos(angle)).toFixed(1)}`;
  }).join('L')}z`;
const BURST = spikes(8, 59, 33);
const SPARKS = Array.from({ length: 8 }, (_, i) => {
  const angle = ((i + 0.5) * Math.PI) / 4;
  return `<circle cx="${(50 + 49 * Math.sin(angle)).toFixed(1)}" cy="${(50 - 49 * Math.cos(angle)).toFixed(1)}" r="5" fill="${i % 2 ? '#ff3d6e' : '#ffd34d'}"/>`;
}).join('');

/** The left wing. The right one is its mirror image. */
const wing = `<path d="M46 60C30 66 14 60 8 50c6 1 9 0 11-2C6 44-4 32-5 16c8 7 14 8 19 7C8 17 6 8 8-1 18 18 42 20 50 46z" fill="#fff" stroke="#5a1236" stroke-width="4" stroke-linejoin="round"/>
  <path d="M10 26c8 10 18 14 30 20M20 48c8 3 14 3 22 4" stroke="#a9c8f0" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const WINGS = `${wing}<g transform="translate(100 0) scale(-1 1)">${wing}</g>`;

const BALL = (() => {
  const colors = [...KINDS.map((k) => hex(ITEMS[k].color)), '#ffffff'];
  let tiles = '';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      // Columns bunch up towards the edge so the flat tiles read as a sphere.
      const x = (i: number) => 50 + 42 * Math.sin(((i - 4) / 4) * (Math.PI / 2));
      tiles += `<rect x="${x(c) + 0.7}" y="${x(r) + 2.7}" width="${x(c + 1) - x(c) - 1.4}" height="${x(r + 1) - x(r) - 1.4}" fill="${colors[(r * 3 + c * 5 + ((r * c) % 3)) % 7]}"/>`;
    }
  }
  return `<defs><clipPath id="b"><circle cx="50" cy="52" r="41"/></clipPath>
    <radialGradient id="g" cx=".33" cy=".28" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".35" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#3d0f3a" stop-opacity=".7"/></radialGradient></defs>
    <rect x="44" y="0" width="12" height="12" rx="3" fill="#ffd34d"/><circle cx="50" cy="52" r="42" fill="#4a1a44"/>
    <g clip-path="url(#b)">${tiles}</g><circle cx="50" cy="52" r="41" fill="url(#g)"/>
    <path d="M30 22l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#fff"/>`;
})();

/** A heart-shaped love lock, and the chain it holds across an item. */
const PADLOCK = `<path d="M61 62v-9a13 13 0 0 1 26 0v9" stroke="#33203a" stroke-width="13" fill="none"/><path d="M61 63V53a13 13 0 0 1 26 0v10" stroke="#dfe6f2" stroke-width="6.5" fill="none"/>
  ${heart(74, 77, 25, 'fill="#33203a"')}${heart(74, 76.5, 21, 'fill="#ffc21f"')}<path d="M59 69c0-5 3-7 7-7" stroke="#fff3c4" stroke-width="4" fill="none" stroke-linecap="round"/>
  <circle cx="74" cy="74" r="4.5" fill="#33203a"/><path d="M74 75v9" stroke="#33203a" stroke-width="4.5" stroke-linecap="round"/>`;
const LOCK = `<path d="M-1 12L101 88" stroke="#33203a" stroke-width="13" stroke-linecap="round"/><path d="M-1 12L101 88" stroke="#dfe6f2" stroke-width="8" stroke-linecap="round" stroke-dasharray="11 10"/>${PADLOCK}`;

/** A block of grey stone bricks that fills its square. The last hit left shows as a crack. */
const wallSvg = (layers: number) => {
  // Three courses, with the joints staggered.
  const bricks = [[4, 5, 57], [65, 5, 31], [4, 36, 27], [35, 36, 61], [4, 67, 57], [65, 67, 31]]
    .map(([x, y, w], i) => {
      const [top, face, foot] = i % 2 ? ['#d8d6e4', '#aeabc2', '#85819d'] : ['#cbc8da', '#9f9cb5', '#787491'];
      return `<rect x="${x}" y="${y}" width="${w}" height="27" rx="4" fill="${foot}"/><rect x="${x}" y="${y}" width="${w}" height="22" rx="4" fill="${face}"/><path d="M${x + 4} ${y + 3.5}h${w - 8}" stroke="${top}" stroke-width="5" stroke-linecap="round"/>`;
    })
    .join('');
  const crack = 'M58 1L47 20l13 13-17 17 11 14-15 12 8 23M60 33l22 11 5 14M43 50L22 56l-9 14';
  return `<rect width="100" height="100" rx="9" fill="#3b3650"/>${bricks}
    ${layers > 1 ? '' : `<path d="${crack}" stroke="#2a2540" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`}`;
};

/** A shiny balloon on a string. */
const BALLOON_ART = `<path d="M50 78q-9 8 0 14t-2 9" stroke="#5a1236" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M50 72l-9 11h18z" fill="#f0a800" stroke="#5a1236" stroke-width="3.500" stroke-linejoin="round"/>
  <path d="M50 1c22 0 37 16 37 37 0 20-19 38-37 38S13 58 13 38C13 17 28 1 50 1z" fill="#ffc933" stroke="#5a1236" stroke-width="4"/><path d="M80 32c3 20-13 38-32 39 26 3 40-20 32-39z" fill="#f0a800"/>
  <path d="M25 37c0-12 7-20 17-23" stroke="#fff6d0" stroke-width="7.500" fill="none" stroke-linecap="round"/><path d="M50 58C36 48 35 36 43 34q5-1 7 4 2-5 7-4c8 2 7 14-7 24z" fill="#fff"/>`;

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
const potionArt = (inside: string) => `<path d="M37 4h26v16c20 6 35 21 35 42 0 22-20 36-48 36S2 84 2 62c0-21 15-36 35-42z" fill="#fff" stroke="#4a1030" stroke-width="5" stroke-linejoin="round"/>
  <path d="M8 58c0-6 1-11 4-16h76c3 5 4 10 4 16 0 22-16 34-42 34S8 80 8 58z" fill="#ffb8dc"/><rect x="33" y="1" width="34" height="13" rx="5" fill="#b0703a" stroke="#4a1030" stroke-width="4"/>
  <g transform="translate(19 27) scale(.62)">${inside}</g>`;

/** A shut diary with a strap, and an item on its cover. */
const diaryArt = (item: string) => `<path d="M14 6h70a10 10 0 0 1 10 10v72a8 8 0 0 1-8 8H14z" fill="#fff6e6" stroke="#3a1a5e" stroke-width="4"/><path d="M24 90h66" stroke="#d9c3a5" stroke-width="4"/>
  <path d="M14 2h70a10 10 0 0 1 10 10v66a8 8 0 0 1-8 8H16q-4 0-4 5 0 4 4 5-10 0-10-10V12A10 10 0 0 1 14 2z" fill="#7a3fc0" stroke="#3a1a5e" stroke-width="4"/><path d="M8 12a8 8 0 0 1 8-8h4v82h-5q-5 0-7 3z" fill="#5a2a96"/>
  <circle cx="53" cy="43" r="37" fill="#ffe9f3" stroke="#ffc21f" stroke-width="4"/><g transform="translate(18.500 8.500) scale(.69)">${item}</g>
  <path d="M86 36h10a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H86z" fill="#ffc21f" stroke="#3a1a5e" stroke-width="3.500"/>`;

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

/** A shut door, with a heart for a keyhole. */
const DOOR_ART = `<rect width="100" height="100" rx="9" fill="#5a2413"/><rect x="5" y="4" width="90" height="92" rx="7" fill="#b45a2c"/><path d="M12 9h76" stroke="#e08a4f" stroke-width="6" stroke-linecap="round"/>
  <path d="M14 18h32v64H14zM54 18h32v64H54z" fill="#8f4320" stroke="#5a2413" stroke-width="3"/><path d="M18 22h24M58 22h24" stroke="#c66d3a" stroke-width="5" stroke-linecap="round"/>
  <circle cx="50" cy="52" r="23" fill="#ffc21f" stroke="#5a2413" stroke-width="4.500"/><path d="M33 47q4-11 15-12" stroke="#fff3c4" stroke-width="5" fill="none" stroke-linecap="round"/>${heart(50, 50, 11, 'fill="#5a2413"')}<path d="M50 52v13" stroke="#5a2413" stroke-width="6" stroke-linecap="round"/>`;
/** The key an item carries, over its corner. */
const KEY_ART = (() => {
  const shape = 'M60 60l26 26M78 78l9-9M68 68l7-7';
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${shape}" stroke="#4a1030" stroke-width="17"/><circle cx="50" cy="50" r="13" stroke="#4a1030" stroke-width="18"/><path d="${shape}" stroke="#ffd34d" stroke-width="8.500"/><circle cx="50" cy="50" r="13" stroke="#ffd34d" stroke-width="9"/><path d="M39 46q3-7 10-8" stroke="#fff6d0" stroke-width="4"/></g>`;
})();

/** A square with its light off. It covers whatever is on it. */
const DARK = `<rect width="100" height="100" rx="14" fill="#1b1033"/><path d="M5 22Q5 5 22 5h56q17 0 17 17-6-8-18-8H23Q11 14 5 22z" fill="#3a2a63"/>
  <path d="M50 24a24 24 0 0 0-14 43q4 4 4 9h20q0-5 4-9a24 24 0 0 0-14-43z" fill="#33255a" stroke="#8d7cc4" stroke-width="4.500" stroke-linejoin="round"/>
  <path d="M42 82h16M45 89h10M43 54l7 6 7-6M50 60v15" stroke="#8d7cc4" stroke-width="4.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

/** Leaves that fill a square, over dark stems. */
const IVY_ART = (() => {
  const leaf = (x: number, y: number, size: number, turn: number, face: string) =>
    `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})"><path d="M0 18C-6 14-20 16-20 6-20 0-15-2-13-3-17-9-13-16-7-14-5-20-2-23 0-25 2-23 5-20 7-14 13-16 17-9 13-3 15-2 20 0 20 6 20 16 6 14 0 18z" fill="${face}" stroke="#0c3b22" stroke-width="3.500" stroke-linejoin="round"/><path d="M0 14V-14M0 6l-11-4M0 6l11-4" stroke="#bff0a0" stroke-width="2.500" fill="none" stroke-linecap="round"/></g>`;
  return `<rect x="1" y="1" width="98" height="98" rx="16" fill="#145232"/><path d="M4 22q30 12 44 34t48 24M20 98Q28 60 60 46T96 8" stroke="#7a5230" stroke-width="6" fill="none" stroke-linecap="round"/>
    ${leaf(24, 27, 1.05, -24, '#2fa84f')}${leaf(76, 25, 1, 28, '#23913f')}${leaf(22, 74, 1, -150, '#23913f')}${leaf(77, 75, 1.05, 145, '#2fa84f')}${leaf(50, 51, 1.2, 6, '#45c463')}`;
})();

/** Fills a square, so it still shows round the item on top. */
const PUDDLE = `<rect x="0" y="0" width="100" height="100" rx="22" fill="#2a8fd8"/><path d="M8 24Q8 7 26 7h48q19 0 19 18-5-9-22-9H30Q12 16 8 24z" fill="#a5e2ff"/>
  <path d="M92 74q0 19-19 19H29" stroke="#8ad4ff" stroke-width="5" stroke-linecap="round" fill="none"/>`;

/** A gift box round an item. It starts closed, then the paper tears open in two steps until the item is free. */
const torn = (points: number, outer: number, inner: number) =>
  `M${Array.from({ length: points * 2 }, (_, i) => {
    // Uneven steps, so the edge looks ripped.
    const r = (i % 2 ? inner : outer) * (1 + 0.08 * Math.sin(i * 2.3));
    const angle = (i * Math.PI) / points;
    return `${(50 + r * Math.sin(angle)).toFixed(1)} ${(50 - r * Math.cos(angle)).toFixed(1)}`;
  }).join('L')}z`;
const BOX = 'M14 2h72a12 12 0 0 1 12 12v72a12 12 0 0 1-12 12H14A12 12 0 0 1 2 86V14A12 12 0 0 1 14 2z';
const DOTS = [[20, 20], [80, 20], [20, 80], [80, 80], [22, 50], [78, 50], [50, 82]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ffc4e2"/>`).join('');
function giftSvg(item: string, layers: number): string {
  const ribbon = '<path d="M42 2h16v96H42zM2 42h96v16H2z" fill="#fff6d8"/><path d="M54 2h4v96h-4zM2 54h96v4H2z" fill="#f0cf7a"/>';
  if (layers === 3) {
    const bow = '<path d="M50 48C36 20 12 22 14 42c2 16 24 14 36 6zM50 48c14-28 38-26 36-6-2 16-24 14-36 6z" fill="#fff6d8" stroke="#a3195f" stroke-width="4" stroke-linejoin="round"/><path d="M48 50L32 78l12-3 6 9 6-9 12 3-16-28z" fill="#fff6d8" stroke="#a3195f" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="48" r="9" fill="#ffd34d" stroke="#a3195f" stroke-width="4"/>';
    return `<path d="${BOX}" fill="#ff5fae"/><path d="M2 80v6a12 12 0 0 0 12 12h72a12 12 0 0 0 12-12v-6z" fill="#d93a8b"/>${DOTS}${ribbon}${bow}`;
  }
  const hole = layers === 2 ? torn(9, 35, 26) : torn(13, 45, 39);
  return `<path d="${BOX}" fill="#8a1552"/><g transform="translate(8 8) scale(.84)">${item}</g>
    <path d="${BOX}${hole}" fill="#ff5fae" fill-rule="evenodd"/><clipPath id="paper${layers}"><path d="${BOX}${hole}" clip-rule="evenodd"/></clipPath>
    <g clip-path="url(#paper${layers})">${DOTS}${layers === 2 ? ribbon : ''}</g><path d="${hole}" fill="none" stroke="#ffe3f1" stroke-width="4" stroke-linejoin="round"/>`;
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
/** The love meter: a heart, partly full. */
export const loveSvg = (px = TEXTURE_PX) => wrap(shadowed(`<clipPath id="full"><path d="M0 46q25-10 50 0t50 0v60H0z"/></clipPath>${heart(50, 54, 52, 'fill="#fff" stroke="#4a1030" stroke-width=".1"')}<g clip-path="url(#full)">${heart(50, 54, 46, 'fill="#ff3d6e"')}</g><path d="M22 34q4-12 15-13" stroke="#ffb3c9" stroke-width="6" fill="none" stroke-linecap="round"/>`), px);
/** A portal with its countdown, as the help shows moving ones. */
export const movingSvg = (px = TEXTURE_PX) => wrap(shadowed(`${portalArt()}<g transform="translate(56 52) scale(.46)">${hubArt(JUMP_EVERY)}</g>`), px);
/** A belt by itself, as the help shows it. */
export const beltSvg = (px = TEXTURE_PX) => wrap(shadowed(BELT), px);

const flower = (x: number, y: number, size: number, petals: string, middle: string) =>
  `<g transform="translate(${x} ${y}) scale(${size})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-8" rx="6.500" ry="8.500" transform="rotate(${a})" fill="${petals}" stroke="#5a1236" stroke-width="1.500"/>`).join('')}<circle r="5.500" fill="${middle}"/></g>`;
/** A bunch of flowers in a paper cone. */
export const bouquetSvg = (px = TEXTURE_PX) => wrap(shadowed(`<path d="M12 50Q2 34 14 30M88 50q10-16-2-20M50 20V4" stroke="#259a52" stroke-width="7" fill="none" stroke-linecap="round"/>
  ${flower(26, 27, 1.15, '#fff', '#ffc21f')}${flower(74, 27, 1.15, '#fff', '#ffc21f')}${flower(50, 18, 1.2, '#ff7ab8', '#fff3c4')}${flower(35, 43, 1.1, '#ffb02e', '#8a3b00')}${flower(65, 43, 1.1, '#ff7ab8', '#fff3c4')}
  <path d="M8 46Q50 66 92 46L60 98H40z" fill="#fff6e6" stroke="#5a1236" stroke-width="4" stroke-linejoin="round"/><path d="M50 57l42-11-32 52h-6z" fill="#f3d3b4"/>
  <path d="M29 76h42l-6 10H35z" fill="#e0284f"/><path d="M50 81c-8-12-22-10-20-1 1 8 14 6 20 1zM50 81c8-12 22-10 20-1-1 8-14 6-20 1z" fill="#ff5b8d" stroke="#5a1236" stroke-width="2.500"/>`), px);
/** Marks the end of a route, where bouquets are handed over. */
const DOORSTEP = '<path d="M4 91h92v7q0 3-4 3H8q-4 0-4-3z" fill="#ffd34d" stroke="#5a1236" stroke-width="2.500"/><path d="M41 93l9 5 9-5" fill="none" stroke="#5a1236" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>';

/** An obstacle by itself, as goals show it. */
export function obstacleSvg(type: Obstacle, px = TEXTURE_PX): string {
  const alone = {
    puddle: `<path d="M20 40C24 20 46 28 56 24c16-7 32 4 28 18 16 6 14 28-4 30-8 12-26 4-36 8C26 88 6 78 12 62 0 56 6 42 20 40z" fill="#2a8fd8"/>
      <path d="M25 48c3-10 14-10 22-11" stroke="#a5e2ff" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M52 68c10 0 20-1 24-7" stroke="#8ad4ff" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    lock: `<g transform="translate(-61 -53) scale(1.5)">${PADLOCK}</g>`,
    wall: wallSvg(2),
    gift: giftSvg('', 3),
    ivy: IVY_ART,
    dark: DARK,
    door: DOOR_ART,
    cake: cakeArt(CAKE_SLICES),
    balloon: BALLOON_ART,
    rival: rivalArt(3),
    clock: clockArt(''),
    partner: `<g transform="translate(-2 -2) scale(.62)">${partnerArt(1)}</g><g transform="translate(40 40) scale(.62)">${partnerArt(1)}</g>`,
    potion: potionArt(heart(50, 52, 42, 'fill="#ff3d6e"')),
    diary: diaryArt(heart(50, 52, 42, 'fill="#ff3d6e"')),
  };
  return wrap(shadowed(alone[type]), px);
}

/** One for each pair of portals. They differ in brightness as well as hue. */
export const PORTAL_COLORS = [0x35dcff, 0xffa526, 0xb6ff5c];

export const GOLD = 0xffd34d;

/** The light a portal throws on its square, under the item. */
const portalGlow = (color: number, out: boolean) =>
  `<linearGradient id="p" x1="0" x2="0" y1="${out ? 0 : 1}" y2="${out ? 1 : 0}"><stop offset="0" stop-color="${hex(color)}"/><stop offset=".8" stop-color="${hex(color)}" stop-opacity=".15"/></linearGradient>
    <rect x="2" y="2" width="96" height="96" rx="18" fill="url(#p)"/>`;

/** One end of a portal, over the item. The way in is a dark hole at the foot of the square, and the way out a bright one at the top. */
function portalRim(color: number, out: boolean): string {
  const c = hex(color);
  const y = out ? 10 : 90;
  return `<ellipse cx="50" cy="${y}" rx="49" ry="14" fill="#2a0420"/><ellipse cx="50" cy="${y}" rx="44" ry="9.5" fill="${out ? '#fff' : '#2a0420'}" stroke="${c}" stroke-width="6"/>
    <path d="M40 ${y - 3}l10 6 10-6" fill="none" stroke="${out ? '#2a0420' : c}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** A golden portal, over the item. It counts down the moves until it is ready, and then shows a star. */
function goldenRim(left: number): string {
  const badge = left
    ? `<text x="50" y="20.500" text-anchor="middle" font-family="system-ui, sans-serif" font-size="27" font-weight="800" fill="#4a1030">${left}</text>`
    : '<path transform="translate(50 11) scale(1.250)" d="M0-11l3.200 6.800 7.300 1-5.300 5.100 1.300 7.300L0 5.700l-6.500 3.500 1.300-7.300-5.300-5.100 7.300-1z" fill="#e0284f"/>';
  return `<ellipse cx="50" cy="10" rx="49" ry="14" fill="#5a1236"/><ellipse cx="50" cy="10" rx="44" ry="9.500" fill="#fff6d8" stroke="#ffc21f" stroke-width="6"/>
    <circle cx="50" cy="11" r="17" fill="${left ? '#ffd34d' : '#fff'}" stroke="#5a1236" stroke-width="4"/>${badge}`;
}

/** The golden portal in the help. */
export const goldenSvg = (px = TEXTURE_PX) => wrap(shadowed(`<g transform="translate(0 38)">${goldenRim(0)}</g>`), px);

/** A portal by itself, as goals show it: a heart on its way through. */
export const portalSvg = (px = TEXTURE_PX) => wrap(shadowed(portalArt()), px);
function portalArt(): string {
  const c = hex(PORTAL_COLORS[0]);
  return `<ellipse cx="50" cy="74" rx="46" ry="20" fill="${c}"/><ellipse cx="50" cy="73" rx="36" ry="13" fill="#2a0420"/>
    ${heart(50, 48, 27, 'fill="#ff3d6e" stroke="#5a1236" stroke-width=".14"')}<path d="M14 73a36 13 0 0 0 72 0l10 1a46 20 0 0 1-92 0z" fill="${c}"/>
    <path d="M22 86q12 6 26 6" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`;
}

export function pieceSvg(kind: number, special: Special, px = TEXTURE_PX, locked = false): string {
  let body: string;
  if (special === 'ball') {
    body = BALL;
  } else {
    const item = ITEMS[KINDS[kind]];
    const { art } = item;
    if (special === 'none') body = art;
    else if (special === 'row') body = art + ARROW;
    else if (special === 'col') body = `${art}<g transform="rotate(90 50 50)">${ARROW}</g>`;
    else if (special === 'wings') body = `${WINGS}<g transform="translate(17 27) scale(.66)">${art}</g>`;
    else {
      const c = hex(item.color);
      body = `<path d="${BURST}" fill="${c}"/>${SPARKS}
        <circle cx="50" cy="50" r="35" fill="#4a1030"/><g transform="translate(21 21) scale(.58)">${art}</g>`;
    }
  }
  return wrap(shadowed(locked ? body + LOCK : body), px);
}

let shadows = 0;
/** A soft shadow under the whole piece. Each has its own id, as icons share one page. */
export function shadowed(body: string): string {
  const id = `shadow${shadows++}`;
  return `<filter id="${id}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="2.5" flood-color="#2a0420" flood-opacity=".7"/></filter><g filter="url(#${id})">${body}</g>`;
}

export const wrap = (body: string, px: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="-10 -10 120 120">${body}</svg>`;

/** The Hammer power-up: a pink toy mallet, leaning back on its handle. */
export const HAMMER = `<g transform="rotate(-35 50 50)"><rect x="43" y="40" width="14" height="60" rx="7" fill="#f2b45f"/><path d="M52 48h5v45q0 7-7 7 2-3 2-7z" fill="#d18a3a"/>
  <rect x="43" y="80" width="14" height="6" fill="#ffd34d"/><rect x="16" y="6" width="68" height="46" rx="10" fill="#ff5f93"/><path d="M18 40h64v2q0 10-10 10H28q-10 0-10-10z" fill="#e0386f"/>
  <rect x="10" y="3" width="15" height="52" rx="7" fill="#4db0ff"/><rect x="75" y="3" width="15" height="52" rx="7" fill="#4db0ff"/><path d="M12 42h13v6q0 7-7 7-6 0-6-7zM75 42h13v6q0 7-7 7-6 0-6-7z" fill="#1f7de6"/>
  <path d="M31 13h30" stroke="#ffc0d5" stroke-width="5" stroke-linecap="round"/></g>`;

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
export const puddleTexture = () => textures.get('puddle')!;
export const starTexture = () => textures.get('star')!;
export const heartTexture = () => textures.get('heart')!;
export const glowTexture = () => textures.get('glow')!;
export const wingTexture = () => textures.get('wing')!;
export const hammerTexture = () => textures.get('hammer')!;
export const bigKissTextures = () => ['puckered', 'relaxed'].map((name) => textures.get(name)!);
export const colorOf = (kind: number) => (kind < 0 ? 0xffffff : ITEMS[KINDS[kind]].color);

async function rasterise(svg: string): Promise<Texture> {
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d')!.drawImage(image, 0, 0);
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
    ['hammer', wrap(shadowed(HAMMER), TEXTURE_PX)],
    ['puckered', PUCKERED],
    ['relaxed', RELAXED],
    ['ball', pieceSvg(-1, 'ball')],
    ['wing', wrap(wing, TEXTURE_PX)],
    ['puddle', wrap(PUDDLE, TEXTURE_PX)],
    ...KINDS.flatMap((name, kind) =>
      [1, 2, 3].map((n): [string, string] => [`${kind}-gift-${n}`, wrap(shadowed(giftSvg(ITEMS[name].art, n)), TEXTURE_PX)]),
    ),
    ['belt', wrap(BELT, TEXTURE_PX)],
    ['ice', wrap(ICE, TEXTURE_PX)],
    ['wheel', wrap(WHEEL, TEXTURE_PX * 2)],
    ...Array.from({ length: WHEEL_EVERY }, (_, i): [string, string] => [`hub-${i + 1}`, wrap(hubArt(i + 1), TEXTURE_PX / 2)]),
    ['bouquet', bouquetSvg()],
    ['doorstep', wrap(DOORSTEP, TEXTURE_PX)],
    ['golden-glow', wrap(portalGlow(GOLD, true), TEXTURE_PX)],
    ...Array.from({ length: GOLD_EVERY + 1 }, (_, left): [string, string] => [`golden-${left}`, wrap(goldenRim(left), TEXTURE_PX)]),
    ...PORTAL_COLORS.flatMap((color, pair) =>
      (['in', 'out'] as const).flatMap((end): [string, string][] => [
        [`portal-${pair}-${end}-glow`, wrap(portalGlow(color, end === 'out'), TEXTURE_PX)],
        [`portal-${pair}-${end}-rim`, wrap(portalRim(color, end === 'out'), TEXTURE_PX)],
      ]),
    ),
    // The quarters of a cake show nothing themselves. One picture covers all four.
    ['nothing', wrap('', 8)],
    ...Array.from({ length: CAKE_SLICES }, (_, i): [string, string] => [`cake-${i + 1}`, wrap(cakeArt(i + 1), TEXTURE_PX * 2)]),
    ...KINDS.map((name, kind): [string, string] => [`diary-${kind}`, wrap(shadowed(diaryArt(ITEMS[name].art)), TEXTURE_PX)]),
    ['balloon', wrap(shadowed(BALLOON_ART), TEXTURE_PX)],
    ...[1, 2, 3].map((left): [string, string] => [`rival-${left}`, wrap(shadowed(rivalArt(left)), TEXTURE_PX)]),
    // Drawn at half the size of a piece.
    ...PARTNER_FACES.map((_, i): [string, string] => [`partner-${i + 1}`, wrap(partnerArt(i + 1), TEXTURE_PX / 2)]),
    ...KINDS.map((name, kind): [string, string] => [`potion-${kind}`, wrap(potionArt(ITEMS[name].art), TEXTURE_PX / 2)]),
    ...Array.from({ length: CLOCK_MAX + 1 }, (_, left): [string, string] => [`clock-${left}`, wrap(clockArt(left), TEXTURE_PX / 2)]),
    ['door', wrap(shadowed(DOOR_ART), TEXTURE_PX)],
    ...KINDS.map((name, kind): [string, string] => [`${kind}-key`, wrap(shadowed(`${ITEMS[name].art}<g transform="translate(14 14)">${KEY_ART}</g>`), TEXTURE_PX)]),
    ['dark', wrap(DARK, TEXTURE_PX)],
    ['ivy', wrap(shadowed(IVY_ART), TEXTURE_PX)],
    ['wall-1', wrap(shadowed(wallSvg(1)), TEXTURE_PX)],
    ['wall-2', wrap(shadowed(wallSvg(2)), TEXTURE_PX)],
    ...KINDS.map((_, kind): [string, string] => [`${kind}-locked`, pieceSvg(kind, 'none', TEXTURE_PX, true)]),
    ...KINDS.flatMap((_, kind) =>
      (['none', 'row', 'col', 'firework', 'wings'] as Special[]).map((s): [string, string] => [key(kind, s), pieceSvg(kind, s)]),
    ),
  ];
  await Promise.all(jobs.map(async ([name, svg]) => textures.set(name, await rasterise(svg))));
}
