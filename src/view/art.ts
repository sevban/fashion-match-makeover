import { Texture } from 'pixi.js';
import { KINDS, type KindName, type Piece, type Special } from '../core/types';

/**
 * Placeholder art, drawn as SVG on a 100x100 square with 10 units of bleed on every side.
 * To use final art, replace the entries of ITEMS (or load images in `loadTextures`).
 */
export const TEXTURE_UNITS = 120;
const TEXTURE_PX = 240;

interface Item {
  /** Used for particles and blasts. */
  color: number;
  /** Silhouette, drawn first as a thick white sticker edge. */
  outline: string;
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
    outline: '<circle cx="27" cy="33" r="23"/><circle cx="73" cy="33" r="23"/><circle cx="50" cy="67" r="23"/><path d="M34 54Q8 52 6 74q22 10 34-2zM66 54q26-2 28 20-22 10-34-2zM36 22Q36 6 50 4q14 2 14 18z"/>',
    art: `<path d="M34 54Q8 52 6 74q22 10 34-2zM36 26Q36 6 50 4q14 2 14 22z" fill="#35b765"/><path d="M66 54q26-2 28 20-22 10-34-2z" fill="#259a52"/>
      ${roseHead(27, 33)}${roseHead(73, 33)}${roseHead(50, 67)}`,
  },
  coffee: {
    color: 0x2f9bff,
    outline: '<path d="M10 28h64v6c30-4 30 38-2 36-3 10-9 17-18 17H30C16 87 10 76 10 60z"/><ellipse cx="42" cy="28" rx="32" ry="12"/>',
    art: `<path d="M70 42c20-5 20 22-1 20" stroke="#1668d6" stroke-width="9" fill="none"/>
      <path d="M10 28h64v32c0 16-6 27-20 27H30C16 87 10 76 10 60z" fill="#3fa4ff"/>
      <path d="M60 28h14v32c0 16-6 27-20 27h-8c10-8 14-30 14-59z" fill="#1f7de6"/>
      <ellipse cx="42" cy="28" rx="32" ry="12" fill="#d5ecff"/><ellipse cx="42" cy="29" rx="26" ry="8.5" fill="#8a4a22"/>
      <path d="M42 36c-14-4-12-11-6-11 3 0 5 1 6 3 1-2 3-3 6-3 6 0 8 7-6 11z" fill="#ffeeda"/>
      ${heart(40, 62, 12, 'fill="#fff"')}
      <path d="M17 46v16" stroke="#c4e4ff" stroke-width="5" stroke-linecap="round"/>`,
  },
  letter: {
    color: 0xffc533,
    outline: '<rect x="8" y="20" width="84" height="62" rx="8"/>',
    art: `<rect x="8" y="20" width="84" height="62" rx="8" fill="#ffd045"/>
      <path d="M10 79l32-30h16l32 30q-2 3-6 3H16q-4 0-6-3z" fill="#ffe07d"/>
      <path d="M92 28v46q0 8-8 8h-9q10-20 9-60 8 0 8 6z" fill="#eda50f" fill-opacity=".55"/>
      <path d="M9 25q2-5 7-5h68q5 0 7 5L56 55q-6 5-12 0z" fill="#ffe99f"/>
      <path d="M9 25l35 30q6 5 12 0l35-30" stroke="#d18a06" stroke-width="3.5" fill="none" stroke-linejoin="round"/>
      ${heart(50, 53, 14, 'fill="#e0284f"')}${heart(46, 48, 3, 'fill="#ff9db3"')}`,
  },
  chocolates: {
    color: 0xa45cff,
    // The heart is scaled up 43 times, so its edge is thinned to match the other items.
    outline: heart(50, 51, 43, 'stroke-width=".19"'),
    art: `${heart(50, 53, 43, 'fill="#6a2bbd"')}${heart(50, 48, 42, 'fill="#a765ff"')}
      <path d="M50 88C75 71 92 54 89 34 87 18 74 11 64 13c14 14 6 50-14 75z" fill="#8443e0"/>
      <path d="M14 47C35 58 65 58 87 45" stroke="#ffd34d" stroke-width="9" fill="none"/>
      <path d="M50 52C34 34 24 44 28 52s16 6 22 0zM50 52c16-18 26-8 22 0s-16 6-22 0z" fill="#ffe07d" stroke="#d18a06" stroke-width="2.5"/>
      <circle cx="50" cy="52" r="6" fill="#ffc21f" stroke="#d18a06" stroke-width="2.5"/>
      <path d="M19 33c1-7 5-11 11-12" stroke="#e2cbff" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  },
  teddy: {
    color: 0xff8a2b,
    outline: '<circle cx="50" cy="54" r="36"/><circle cx="22" cy="25" r="15"/><circle cx="78" cy="25" r="15"/>',
    art: `<circle cx="22" cy="25" r="15" fill="#e8731a"/><circle cx="78" cy="25" r="15" fill="#c9590c"/><circle cx="22" cy="25" r="8" fill="#ffd0a3"/><circle cx="78" cy="25" r="8" fill="#f5b683"/>
      <circle cx="50" cy="54" r="36" fill="#ff9440"/><path d="M66 22a36 36 0 0 1-32 64c30 2 44-34 32-64z" fill="#e8731a"/>
      <ellipse cx="50" cy="67" rx="18" ry="14" fill="#ffe3c7"/><path d="M43 59h14q1 7-7 8-8-1-7-8z" fill="#5a2410"/>
      <path d="M50 67v4M42 72q8 6 16 0" stroke="#5a2410" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="35" cy="48" r="5.5" fill="#5a2410"/><circle cx="65" cy="48" r="5.5" fill="#5a2410"/><circle cx="33.5" cy="46" r="1.8" fill="#fff"/><circle cx="63.5" cy="46" r="1.8" fill="#fff"/>
      <path d="M24 42c3-7 8-11 14-13" stroke="#ffc899" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
  },
  ticket: {
    color: 0x2fc27a,
    outline: '<path d="M3 25h94v16a9 9 0 0 0 0 18v16H3V59a9 9 0 0 0 0-18z"/>',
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
  return `<circle cx="${(50 + 49 * Math.sin(angle)).toFixed(1)}" cy="${(50 - 49 * Math.cos(angle)).toFixed(1)}" r="5" fill="${i % 2 ? '#ff3d6e' : '#ffd34d'}" stroke="#fff" stroke-width="2.5"/>`;
}).join('');

/** Wings behind the item. Also what flies across the board. */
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
    <rect x="44" y="0" width="12" height="12" rx="3" fill="#ffd34d"/><circle cx="50" cy="52" r="46" fill="#fff"/><circle cx="50" cy="52" r="42" fill="#4a1a44"/>
    <g clip-path="url(#b)">${tiles}</g><circle cx="50" cy="52" r="41" fill="url(#g)"/>
    <path d="M30 22l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#fff"/>`;
})();

export function pieceSvg(kind: number, special: Special, px = TEXTURE_PX): string {
  let body: string;
  if (special === 'ball') {
    body = BALL;
  } else {
    const item = ITEMS[KINDS[kind]];
    const sticker = `<g fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round">${item.outline}</g>${item.art}`;
    if (special === 'none') body = sticker;
    else if (special === 'row') body = sticker + ARROW;
    else if (special === 'col') body = `${sticker}<g transform="rotate(90 50 50)">${ARROW}</g>`;
    else if (special === 'wings') body = `${WINGS}<g transform="translate(17 27) scale(.66)">${sticker}</g>`;
    else {
      const c = hex(item.color);
      body = `<path d="${BURST}" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><path d="${BURST}" fill="${c}"/>${SPARKS}
        <circle cx="50" cy="50" r="35" fill="#4a1030"/><g transform="translate(21 21) scale(.58)">${sticker}</g>`;
    }
  }
  return wrap(body, px);
}

export const wrap = (body: string, px: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="-10 -10 120 120">${body}</svg>`;

/** The Kiss power-up: a lipstick mark. */
export const KISS = `<path d="M4 48C18 28 32 20 42 22q5 1 8 5 3-4 8-5c10-2 24 6 38 26-14 24-28 32-46 32S18 72 4 48z" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"/>
  <path d="M4 48C18 28 32 20 42 22q5 1 8 5 3-4 8-5c10-2 24 6 38 26-14 24-28 32-46 32S18 72 4 48z" fill="#e0284f"/><path d="M4 48q24-6 38-3 8 3 16 0 14-3 38 3-24 10-46 10T4 48z" fill="#7d0f2d"/>
  <path d="M28 66q20 8 42-1" stroke="#ff8fa9" stroke-width="5" fill="none" stroke-linecap="round"/>`;

const STAR = '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><path d="M24 2l5 17 17 5-17 5-5 17-5-17-17-5 17-5z" fill="#fff"/></svg>';

const textures = new Map<string, Texture>();
const key = (kind: number, special: Special) => (special === 'ball' ? 'ball' : `${kind}-${special}`);

export const textureFor = (p: Pick<Piece, 'kind' | 'special'>) => textures.get(key(p.kind, p.special))!;
export const starTexture = () => textures.get('star')!;
export const flyerTexture = () => textures.get('flyer')!;
export const kissTexture = () => textures.get('kiss')!;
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
    ['kiss', wrap(KISS, TEXTURE_PX)],
    ['ball', pieceSvg(-1, 'ball')],
    ['flyer', wrap(`${WINGS}${heart(50, 54, 25, 'fill="#fff" stroke="#fff" stroke-width=".35"')}${heart(50, 54, 24, 'fill="#ff3d6e"')}`, TEXTURE_PX)],
    ...KINDS.flatMap((_, kind) =>
      (['none', 'row', 'col', 'firework', 'wings'] as Special[]).map((s): [string, string] => [key(kind, s), pieceSvg(kind, s)]),
    ),
  ];
  await Promise.all(jobs.map(async ([name, svg]) => textures.set(name, await rasterise(svg))));
}
