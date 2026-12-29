import { Rectangle, Texture } from 'pixi.js';
import { CAKE_SLICES } from '../core/board';
import { BALLOON, BOUQUET, CAKE, DOOR, IVY, RIVAL, WALL, KINDS, coverOf, isDiary, type KindName, type Obstacle, type Piece, type Special } from '../core/types';
import { GOLD_EVERY, JUMP_EVERY } from '../core/portals';
import { WHEEL_EVERY } from '../core/wheels';
import { BIT_KINDS, cupidPictures } from './cupidArt';
import { icon, loadIcon, loadImage, markup, shift, type Art } from './icons';

/**
 * Everything on the board, drawn on a 100x100 square with 10 units of bleed on every side.
 * The icons are images in `icons/`. The SVG here goes round them: plates, badges, chains and numbers.
 */
export const TEXTURE_UNITS = 120;
const TEXTURE_PX = 240;
/** The big kiss covers the board. */
const LIPS_PX = 960;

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
const clockArt = (left: number | null): Art => {
  const late = left !== null && left <= 3;
  return [
    icon('clock', 114, 50, 48),
    ...(late ? ['<circle cx="50" cy="61" r="33" fill="#ffd0da" stroke="#e0284f" stroke-width="5"/>'] : []),
    left === null
      ? '<path d="M50 42v19l12 8" stroke="#4a1030" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
      : `<text x="50" y="${left > 9 ? 76 : 79}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="${left > 9 ? 43 : 52}" font-weight="800" fill="${late ? '#b3123a' : '#4a1030'}">${left}</text>`,
  ];
};
/** The highest number a clock can show. Bought moves can take it further. */
const CLOCK_MAX = 40;

/** The badge on each pair of dance partners. They differ in shape as well as colour. */
const PARTNER_ICONS = ['partner-1', 'partner-2', 'partner-3'] as const;
export const PARTNER_COLORS = [0xf0506a, 0x2f8fe0, 0x3fae45];

/** A smooth rival in dark glasses and a sharp suit, with a heart for each hit left. */
const rivalArt = (left: number): Art => [icon('rival', 108, 50, 48), ...Array.from({ length: left }, (_, i) => icon('heart', 32, 50 + (i - (left - 1) / 2) * 31, 88))];

/** A potion bottle, with whatever is in it. */
const potionArt = (inside: Art): Art => [icon('potion', 114, 50, 48), ...shift(inside, 21, 35, 0.58)];

/** A shut diary with a strap, and an item on its cover. */
const diaryArt = (item: Art): Art => [icon('diary', 106), '<circle cx="43" cy="47" r="33" fill="#ffe9f3" stroke="#ffc94a" stroke-width="3.500"/>', ...shift(item, 14, 18, 0.58)];

/** A round cake on a plate, seen from above, with some of its slices left. */
function cakeArt(slices: number): Art {
  // The first slice is at the top, and the cuts are half a slice to either side of it.
  const at = (cut: number) => {
    const angle = ((cut - 0.5) * 2 * Math.PI) / CAKE_SLICES;
    return `${(50 + 60 * Math.sin(angle)).toFixed(1)} ${(50 - 60 * Math.cos(angle)).toFixed(1)}`;
  };
  const cake = icon('cake', 88);
  if (slices < CAKE_SLICES) cake.clip = `M50 50L${Array.from({ length: slices + 1 }, (_, i) => at(i)).join('L')}z`;
  return ['<circle cx="50" cy="50" r="49" fill="#8d7cc4"/><circle cx="50" cy="50" r="47" fill="#fff"/><circle cx="50" cy="50" r="41" fill="#e9e2f7"/>', cake];
}

/** Behind the key an item carries, which would be lost against anything gold. */
const KEY_BADGE = '<circle cx="74" cy="74" r="29" fill="#4a1030" stroke="#ffd34d" stroke-width="3.500"/>';

/** A gift box round an item. It starts closed, then the paper tears open in two steps until the item is free. */
const INSIDE = '<rect x="6" y="6" width="88" height="88" rx="8" fill="#7a1048"/>';
function giftArt(item: Art, layers: number): Art {
  if (layers === 3) return [icon('gift')];
  return layers === 2 ? [INSIDE, ...shift(item, 24, 24, 0.52), icon('gift-torn')] : [INSIDE, ...shift(item, 17, 17, 0.66), icon('gift-open')];
}

/** The hub of a wheel, with the moves left until it turns. */
const hubArt = (left: number) => `<circle cx="50" cy="50" r="44" fill="${left === 1 ? '#e0284f' : '#ffd34d'}" stroke="#4a1030" stroke-width="7"/><path d="M20 40a32 32 0 0 1 52-14M74 10v18H56" fill="none" stroke="${left === 1 ? '#fff' : '#a86400'}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="50" y="74" text-anchor="middle" font-family="system-ui, sans-serif" font-size="50" font-weight="800" fill="${left === 1 ? '#fff' : '#4a1030'}">${left}</text>`;
export const wheelSvg = (px = TEXTURE_PX) => picture([icon('wheel')], px);
export const iceSvg = (px = TEXTURE_PX) => picture([icon('ice')], px);
/** The love meter's heart. */
export const loveSvg = (px = TEXTURE_PX) => picture([icon('heart')], px);
/** A portal with its countdown, as the help shows moving ones. */
export const movingSvg = (px = TEXTURE_PX) => picture([...portalArt(), ...shift([hubArt(JUMP_EVERY)], 56, 52, 0.46)], px);
/** A square of a sushi belt that runs to the right. It fills its square from side to side, so that squares join up. */
const BELT = icon('belt', 105, 50, 50, 0, 0.9);
export const beltSvg = (px = TEXTURE_PX) => picture([BELT], px);
export const bouquetSvg = (px = TEXTURE_PX) => picture([icon('bouquet')], px);
/** Marks the end of a route, where bouquets are handed over. */
const DOORSTEP = '<path d="M4 91h92v7q0 3-4 3H8q-4 0-4-3z" fill="#ffd34d" stroke="#5a1236" stroke-width="2.500"/><path d="M41 93l9 5 9-5" fill="none" stroke="#5a1236" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>';

/** An obstacle by itself, as goals show it. */
export function obstacleSvg(type: Obstacle, px = TEXTURE_PX): string {
  const alone: Record<Obstacle, Art> = {
    // A little blue inside, or it would hardly show on a light panel.
    bubble: ['<circle cx="50" cy="50" r="46" fill="#5fb8f5" fill-opacity=".5"/>', icon('bubble')],
    lock: [icon('lock')],
    wall: [icon('wall')],
    gift: [icon('gift')],
    ivy: [icon('ivy')],
    dark: [icon('dark')],
    door: [icon('door')],
    cake: cakeArt(CAKE_SLICES),
    balloon: [icon('balloon')],
    rival: rivalArt(3),
    clock: clockArt(null),
    partner: [icon('partner-1', 62, 29, 29), icon('partner-1', 62, 71, 71)],
    potion: potionArt([icon('heart', 90)]),
    diary: diaryArt([icon('heart', 90)]),
  };
  return picture(alone[type], px);
}

/** One for each pair of portals. They differ in brightness as well as hue. */
export const PORTAL_COLORS = [0x35dcff, 0xffa526, 0xb6ff5c];
/** The energy in each pair's light, paler so that it shows against it. */
export const FLOW_COLORS = [0xa8f1ff, 0xffd890, 0xe2ffba];
const PORTAL_ICONS = ['portal-1', 'portal-2', 'portal-3'] as const;

export const GOLD = 0xffd34d;

/** The light a portal throws on its square, under the item. */
const portalGlow = (color: number, out: boolean) =>
  `<linearGradient id="p" x1="0" x2="0" y1="${out ? 0 : 1}" y2="${out ? 1 : 0}"><stop offset="0" stop-color="${hex(color)}"/><stop offset=".8" stop-color="${hex(color)}" stop-opacity=".15"/></linearGradient>
    <rect x="2" y="2" width="96" height="96" rx="18" fill="url(#p)"/>`;

/** A faint line of energy that runs through a portal's light, curved like the ring, with the light it trails above it. White, so that it can take each pair's colour. */
const PORTAL_FLOW = `<linearGradient id="t" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".5"/></linearGradient>
    <linearGradient id="l"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".2" stop-color="#fff"/><stop offset=".8" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient>
    <path d="M4 26h92v20q-46 16-92 0z" fill="url(#t)"/><path d="M4 46q46 16 92 0" fill="none" stroke="url(#l)" stroke-width="3.500" stroke-linecap="round"/>`;

/** How far the middle of a portal is from the edge of its square. The ring is just over twice this high, so that a way out right under a way in barely touches it. */
const PORTAL_INSET = 12.5;

/** One end of a portal. The way in is at the foot of the square, behind the item, and the way out at the top, over it. */
function portalRim(pair: number, out: boolean): Art {
  const y = out ? PORTAL_INSET : 100 - PORTAL_INSET;
  return [icon(PORTAL_ICONS[pair], 106, 50, y, 0, 0.45)];
}

/** Where the foot of a golden portal is in its drawing. It stands on the top edge of its square. */
export const DOME_FOOT = 96;

/** A golden portal: a dome that stands on the edge of the board, outside it. It counts down the moves until it is ready, and then lights up with a star. */
function goldenDome(left: number): Art {
  const [top, bottom] = left ? ['#a03a94', '#4a1050'] : ['#ff8cc6', '#d3145f'];
  const pearls = [-72, -36, 36, 72].map((deg) => {
    const angle = (deg * Math.PI) / 180;
    return `<circle cx="${(50 + 34 * Math.sin(angle)).toFixed(1)}" cy="${(52 - 34 * Math.cos(angle)).toFixed(1)}" r="2.600" fill="#fff8e0"/>`;
  });
  const body = `<linearGradient id="dome-gold" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".35" stop-color="#ffd34d"/><stop offset="1" stop-color="#e08a08"/></linearGradient>
    <radialGradient id="dome-glass-${left ? 'dim' : 'lit'}" cy=".4" r=".75"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></radialGradient>
    <path d="M11 86V52a39 39 0 0 1 78 0v34z" fill="url(#dome-gold)" stroke="#a85a00" stroke-width="2"/>
    <path d="M21 84V52a29 29 0 0 1 58 0v32z" fill="url(#dome-glass-${left ? 'dim' : 'lit'})" stroke="#a85a00" stroke-width="2"/>
    ${pearls.join('')}
    ${heart(50, 13, 11, 'fill="#f0306e" stroke="#fff3b0" stroke-width=".2"')}<ellipse cx="45.500" cy="8.500" rx="2.800" ry="1.800" fill="#fff" fill-opacity=".85" transform="rotate(-30 45.500 8.500)"/>`;
  const inside = left
    ? `<text x="50" y="72" text-anchor="middle" font-family="system-ui, sans-serif" font-size="40" font-weight="800" fill="#fff">${left}</text>`
    : icon('star', 48, 50, 56);
  const front = `<linearGradient id="dome-lip" x2="0" y2="1"><stop offset="0" stop-color="#fff6c4"/><stop offset=".4" stop-color="#ffcf3d"/><stop offset="1" stop-color="#c96f00"/></linearGradient>
    <path d="M27 58v-6a23 23 0 0 1 15-21.500" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/>
    <rect x="4" y="81" width="92" height="${DOME_FOOT - 81}" rx="7" fill="url(#dome-lip)" stroke="#a85a00" stroke-width="2"/><path d="M12 85.500h76" stroke="#fff" stroke-opacity=".75" stroke-width="2.500" stroke-linecap="round"/>`;
  return [body, inside, front];
}

/** The golden portal in the help. */
export const goldenSvg = (px = TEXTURE_PX) => picture(goldenDome(0), px);

/** A portal by itself, as goals show it: a heart on its way through. */
export const portalSvg = (px = TEXTURE_PX) => picture(portalArt(), px);
const portalArt = (): Art => [icon('portal-1', 104, 50, 70), icon('heart', 56, 50, 38)];

/** How large items and special pieces are drawn on the board. Obstacles are drawn at full size. */
export const ITEM_SCALE = 0.9;
const smaller = (art: Art) => shift(art, 50 * (1 - ITEM_SCALE), 50 * (1 - ITEM_SCALE), ITEM_SCALE);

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

/** A hand that shows a move in a lesson. The fingertip is at 34,8. */
const HAND = '<path d="M26 14C26 3 42 3 42 14V44C43 36 57 36 58 45C59 38 72 39 73 48C75 42 87 44 87 53V70C87 88 76 98 59 98H52C42 98 36 94 30 86L10 61C4 52 14 43 22 50L26 54Z" fill="#fff" stroke="#4a1030" stroke-width="5" stroke-linejoin="round"/><path d="M42 44V60M58 47V61M73 50V62" stroke="#e7a9c6" stroke-width="4" stroke-linecap="round"/>';

const SPARK_HEART = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">${heart(24, 23, 20, 'fill="#fff"')}</svg>`;
/** A soft round light, tinted and added over the board. */
const GLOW = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><radialGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#fff" stop-opacity=".62"/><stop offset=".65" stop-color="#fff" stop-opacity=".17"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><circle cx="64" cy="64" r="64" fill="url(#g)"/></svg>';

/** A strip of laser, once round the colour wheel so that it can repeat. It fades out above and below the brightest line. */
const LASER = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="64"><linearGradient id="c">${Array.from({ length: 13 }, (_, i) => `<stop offset="${i / 12}" stop-color="hsl(${(i * 30) % 360} 100% 58%)"/>`).join('')}</linearGradient><linearGradient id="a" x2="0" y2="1">${[[0, 0], [0.22, 0.2], [0.36, 1], [0.64, 1], [0.78, 0.2], [1, 0]].map(([offset, alpha]) => `<stop offset="${offset}" stop-color="#fff" stop-opacity="${alpha}"/>`).join('')}</linearGradient><mask id="m"><rect width="512" height="64" fill="url(#a)"/></mask><rect width="512" height="64" fill="url(#c)" mask="url(#m)"/></svg>`;

/** Light and shadow over a round disco ball. */
const BALL_SHADE = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><radialGradient id="d" cx=".4" cy=".36" r=".68"><stop offset=".45" stop-color="#4a1470" stop-opacity="0"/><stop offset=".8" stop-color="#4a1470" stop-opacity=".3"/><stop offset="1" stop-color="#3a0c60" stop-opacity=".68"/></radialGradient><radialGradient id="l" cx=".33" cy=".27" r=".34"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><circle cx="100" cy="100" r="100" fill="url(#d)"/><circle cx="100" cy="100" r="100" fill="url(#l)"/></svg>';

const textures = new Map<string, Texture>();
const key = (kind: number, special: Special) => (special === 'ball' ? 'ball' : `${kind}-${special}`);

export const textureFor = ({ kind, special, layers, gift, key: carries }: Pick<Piece, 'kind' | 'special' | 'layers' | 'gift' | 'key'>) =>
  textures.get(kind === BOUQUET ? 'bouquet' : kind === IVY ? 'ivy' : kind === DOOR ? 'door' : kind === CAKE ? 'nothing' : kind === BALLOON ? 'balloon' : kind === RIVAL ? `rival-${layers}` : isDiary(kind) ? `diary-${coverOf(kind)}` : carries ? `${kind}-key` : kind === WALL ? `wall-${layers}` : gift ? `${kind}-gift-${layers}` : layers ? `${kind}-locked` : key(kind, special))!;
export const portalTexture = (pair: number, end: 'in' | 'out', part: 'glow' | 'rim') => textures.get(`portal-${pair}-${end}-${part}`)!;
export const portalFlowTexture = () => textures.get('portal-flow')!;
export const goldenTexture = (left: number) => textures.get(`golden-${left}`)!;
export const clockTexture = (left: number) => textures.get(`clock-${Math.min(left, CLOCK_MAX)}`)!;
export const wheelTexture = (part: 'tile' | 'disc') => textures.get(part === 'tile' ? 'wheel' : 'wheel-disc')!;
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
export const emptyStarTexture = () => textures.get('empty-star')!;
export const coinTexture = () => textures.get('coin')!;
export const handTexture = () => textures.get('hand')!;
export const starTexture = () => textures.get('star')!;
export const heartTexture = () => textures.get('heart')!;
export const glowTexture = () => textures.get('glow')!;
export const ballShadeTexture = () => textures.get('ball-shade')!;
/** The gold cap at the top of the disco ball's icon. */
export const ballCapTexture = () => new Texture({ source: textures.get('ball')!.source, frame: new Rectangle(100, 11, 40, 36) });
export const laserTexture = () => textures.get('laser')!;
export const wingTexture = () => textures.get('wing')!;
export const hammerTexture = () => textures.get('hammer')!;
export const bigKissTextures = () => ['puckered', 'relaxed'].map((name) => textures.get(name)!);
/** The big heart, the arrow that hits it, and the little hearts it bursts into. */
export const cupidTextures = () => ({
  heart: textures.get('cupid-heart')!,
  arrow: textures.get('cupid-arrow')!,
  bits: Array.from({ length: BIT_KINDS }, (_, i) => textures.get(`cupid-bit-${i}`)!),
});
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
    if (layer.clip) {
      ctx.setTransform(unit, 0, 0, unit, 10 * unit, 10 * unit);
      ctx.clip(new Path2D(layer.clip));
      ctx.resetTransform();
    }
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
    ['hand', wrap(shadowed(HAND), TEXTURE_PX)],
    ['glow', GLOW],
    ['laser', LASER],
    ['ball-shade', BALL_SHADE],
    ...cupidPictures(),
    ...Array.from({ length: WHEEL_EVERY }, (_, i): [string, string] => [`hub-${i + 1}`, wrap(hubArt(i + 1), TEXTURE_PX / 2)]),
    ['portal-flow', wrap(PORTAL_FLOW, TEXTURE_PX)],
    ['doorstep', wrap(DOORSTEP, TEXTURE_PX)],
    ...PORTAL_COLORS.flatMap((color, pair) =>
      (['in', 'out'] as const).flatMap((end): [string, string][] => [
        [`portal-${pair}-${end}-glow`, wrap(portalGlow(color, end === 'out'), TEXTURE_PX)],
      ]),
    ),
    // The quarters of a cake show nothing themselves. One picture covers all four.
    ['nothing', wrap('', 8)],
  ];
  /** Anything with an icon in it. */
  const painted: [name: string, art: Art, px?: number, shadow?: boolean][] = [
    ['hammer', [icon('hammer')]],
    ['gold-star', [icon('star')]],
    ['balloon', [icon('balloon')]],
    ['bouquet', [icon('bouquet')]],
    ['empty-star', [icon('star-empty')]],
    ['coin', [icon('coin')]],
    ['puckered', [icon('lips-puckered')], LIPS_PX, false],
    ['relaxed', [icon('lips-relaxed')], LIPS_PX, false],
    ['belt', [BELT], TEXTURE_PX, false],
    ['ice', [icon('ice', 102)], TEXTURE_PX, false],
    ['wheel', [icon('wheel-tile')], TEXTURE_PX, false],
    ['wheel-disc', [icon('wheel-disc')], TEXTURE_PX * 2, false],
    ['dark', [icon('dark')], TEXTURE_PX, false],
    ...Array.from({ length: CAKE_SLICES }, (_, i): (typeof painted)[number] => [`cake-${i + 1}`, cakeArt(i + 1), TEXTURE_PX * 2, false]),
    ...[1, 2, 3].map((left): (typeof painted)[number] => [`rival-${left}`, rivalArt(left)]),
    // Badges are drawn at half the size of a piece.
    ...PARTNER_ICONS.map((name, i): (typeof painted)[number] => [`partner-${i + 1}`, [icon(name)], TEXTURE_PX / 2, false]),
    ...Array.from({ length: CLOCK_MAX + 1 }, (_, left): (typeof painted)[number] => [`clock-${left}`, clockArt(left), TEXTURE_PX / 2, false]),
    ['ivy', [icon('ivy')]],
    ['door', [icon('door')]],
    ['wall-1', [icon('wall-cracked')]],
    ['wall-2', [icon('wall')]],
    ['bubble', [icon('bubble')], TEXTURE_PX, false],
    // The left wing, with its joint in the middle. The right one is its mirror image.
    ['wing', [icon('wing', 66, 26, 36)], TEXTURE_PX, false],
    ...Array.from({ length: GOLD_EVERY + 1 }, (_, left): (typeof painted)[number] => [`golden-${left}`, goldenDome(left)]),
    ...PORTAL_COLORS.flatMap((_, pair) => (['in', 'out'] as const).map((end): (typeof painted)[number] => [`portal-${pair}-${end}-rim`, portalRim(pair, end === 'out'), TEXTURE_PX, false])),
    ['ball', smaller(pieceArt(-1, 'ball'))],
    ...KINDS.flatMap((name, kind): typeof painted => {
      const item = icon(name);
      const plain = smaller([item]);
      return [
        ...(['none', 'row', 'col', 'firework', 'wings'] as const).map((s): (typeof painted)[number] => [key(kind, s), smaller(pieceArt(kind, s))]),
        ...[1, 2, 3].map((n): (typeof painted)[number] => [`${kind}-gift-${n}`, giftArt([item], n)]),
        [`${kind}-locked`, [...plain, ...LOCK]],
        [`${kind}-key`, [...plain, KEY_BADGE, icon('key', 48, 74, 74)]],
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
