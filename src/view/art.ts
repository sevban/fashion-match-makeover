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

export const ITEMS: Record<KindName, Item> = {
  hat: {
    color: 0xffc533,
    outline: '<ellipse cx="50" cy="65" rx="43" ry="15"/><path d="M25 64C24 32 34 21 50 21s26 11 25 43z"/>',
    art: `<ellipse cx="50" cy="65" rx="43" ry="15" fill="#f0a312"/><ellipse cx="50" cy="62.5" rx="43" ry="14" fill="#ffc933"/>
      <ellipse cx="50" cy="63" rx="30" ry="8" fill="#e8980c"/>
      <path d="M25 62C24 32 34 21 50 21s26 11 25 41c-12 6-38 6-50 0z" fill="#ffd34d"/>
      <path d="M60 22.5C71 27 75 40 75 62c-4 2-8 3-13 3.6C66 48 65 33 60 22.5z" fill="#f7b526"/>
      <path d="M25 51c12 6 38 6 50 0v11c-12 6-38 6-50 0z" fill="#d92b4b"/>
      <path d="M68 57l15-8-3 10 5 8-15-3z" fill="#f0476a"/><circle cx="68" cy="58" r="4.5" fill="#b31d3b"/>
      <path d="M33 41c1-7 4-11 9-13" stroke="#fff3c4" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  },
  skirt: {
    color: 0xff5aa5,
    outline: '<path d="M31 17h38l3 12 17 47q-8 11-15 4-7 9-12 2-6 8-12 1-6 7-12-1-6 7-12-2-8 7-15-4l17-47z"/>',
    art: `<path d="M29 27h42l18 49q-8 11-15 4-7 9-12 2-6 8-12 1-6 7-12-1-6 7-12-2-8 7-15-4z" fill="#ff6bb0"/>
      <path d="M62 27h9l18 49q-8 11-15 4z" fill="#e63f8e"/>
      <path d="M36 29L26 79M45 29l-7 52M54 29l-4 53M62 29l0 52" stroke="#d92f80" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M31 33L18 71" stroke="#ffc2de" stroke-width="4" fill="none" stroke-linecap="round"/>
      <rect x="30" y="17" width="40" height="13" rx="4" fill="#a3165a"/><rect x="44" y="16" width="13" height="15" rx="3" fill="#ffd34d"/>
      <rect x="47.5" y="20" width="6" height="7" rx="1.5" fill="#a3165a"/>`,
  },
  shoe: {
    color: 0xff5a2e,
    outline: '<path d="M8 72C9 60 26 60 38 52 49 45 57 34 64 22c6-6 19-6 25-1 5 14 3 26-1 36l-4 27h-9l-3-22C61 64 54 80 40 82H16Q7 82 8 72z"/>',
    art: `<path d="M72 60l16-4-5 28h-7z" fill="#a82410"/>
      <path d="M8 71C9 60 26 60 38 52 49 45 57 34 64 22c6-6 19-6 25-1 5 14 3 26-1 36C74 57 64 62 56 71 50 78 46 80 38 80H16Q7 80 8 71z" fill="#f4431f"/>
      <path d="M9 75q18 3 31-1C54 68 60 54 88 53l-1 6C68 59 62 70 54 76 49 81 45 83 38 83H16Q9 83 9 75z" fill="#c22c10"/>
      <path d="M66 23c6-4 15-4 21-1-2 8-8 14-17 17-9 4-17 11-25 13 9-8 15-18 21-29z" fill="#8f1a0b"/>
      <path d="M16 68c5-4 12-5 17-8" stroke="#ffb59c" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <circle cx="42" cy="58" r="5" fill="#ffd34d"/><circle cx="40.5" cy="56.5" r="1.7" fill="#fff"/>`,
  },
  bag: {
    color: 0x2fc27a,
    outline: '<path d="M26 42C26 4 74 4 74 42h-9C65 16 35 16 35 42z"/><path d="M20 38h60q5 0 6 5l4 33q0 9-9 9H19q-9 0-9-9l4-33q1-5 6-5z"/>',
    art: `<path d="M30.5 44C30.5 10 69.5 10 69.5 44" stroke="#0f7a48" stroke-width="7" fill="none"/>
      <path d="M20 38h60q5 0 6 5l4 33q0 9-9 9H19q-9 0-9-9l4-33q1-5 6-5z" fill="#2fc27a"/>
      <path d="M76 38h4q5 0 6 5l4 33q0 9-9 9H67q9-2 10-12z" fill="#1c9c5d"/>
      <path d="M15 40q2-2 5-2h60q3 0 5 2C83 57 66 62 50 62S17 57 15 40z" fill="#5fdf9f"/>
      <path d="M15 40C17 57 34 62 50 62s33-5 35-22" stroke="#15894f" stroke-width="2.5" fill="none"/>
      <rect x="42" y="53" width="16" height="15" rx="4" fill="#ffd34d"/><circle cx="50" cy="60" r="3" fill="#b9780a"/>
      <path d="M24 45h22" stroke="#d3ffe6" stroke-width="4" stroke-linecap="round"/>`,
  },
  glasses: {
    color: 0x2f9bff,
    outline: '<path d="M3 30q18-7 38 1 9-4 18 0 20-8 38-1 2 6-3 11c1 21-8 32-22 32-13 0-18-9-19-24q-3-3-6 0c-1 15-6 24-19 24C14 73 5 62 6 41 1 36 1 34 3 30z"/>',
    art: `<path d="M3 30q18-7 38 1 9-4 18 0 20-8 38-1 2 6-3 11c1 21-8 32-22 32-13 0-18-9-19-24q-3-3-6 0c-1 15-6 24-19 24C14 73 5 62 6 41 1 36 1 34 3 30z" fill="#1668d6"/>
      <path d="M13 38q12-4 27 1c1 18-3 27-12 27-11 0-16-10-15-28z" fill="#5cc4ff"/><path d="M87 38q-12-4-27 1c-1 18 3 27 12 27 11 0 16-10 15-28z" fill="#5cc4ff"/>
      <path d="M13 52c4 5 18 6 26-1-1 10-5 15-11 15-8 0-14-5-15-14zM87 52c-4 5-18 6-26-1 1 10 5 15 11 15 8 0 14-5 15-14z" fill="#2487ea"/>
      <path d="M19 49l8-9M66 49l8-9" stroke="#eaf8ff" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="7" cy="33" r="2.6" fill="#ffd34d"/><circle cx="93" cy="33" r="2.6" fill="#ffd34d"/>`,
  },
  dress: {
    color: 0xa45cff,
    outline: '<path d="M30 9h9q3 11 11 11T61 9h9q0 16 1 22-1 8-6 14l22 36q-18 10-37 10T13 81l22-36q-5-6-6-14 1-6 1-22z"/>',
    art: `<path d="M35 45h30l22 36q-18 10-37 10T13 81z" fill="#a765ff"/>
      <path d="M57 45h8l22 36q-9 5-19 7.5z" fill="#8240dd"/>
      <path d="M43 50L31 83M50 50v37" stroke="#7634cf" stroke-width="3" stroke-linecap="round"/>
      <path d="M30 9h9q3 11 11 11T61 9h9q0 16 1 22-1 8-6 14H35q-5-6-6-14 1-6 1-22z" fill="#b981ff"/>
      <path d="M61 9h9q0 16 1 22-1 8-6 14h-9q6-14 5-36z" fill="#9250ee"/>
      <rect x="33" y="42" width="34" height="8" rx="3" fill="#ffd34d"/>
      <path d="M36 55L24 76" stroke="#e2cbff" stroke-width="4" stroke-linecap="round"/>`,
  },
};

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** A gold zipper across the item, with an arrow at each end to show which way it clears. */
const ZIPPER = `<g><rect x="-2" y="40" width="104" height="20" rx="4" fill="#5a1236"/>
  <path d="M8 46h84M8 54h84" stroke="#ffd34d" stroke-width="6" stroke-dasharray="4 4"/>
  <path d="M8 36L-7 50 8 64zM92 36l15 14-15 14z" fill="#ffd34d" stroke="#5a1236" stroke-width="3" stroke-linejoin="round"/>
  <rect x="42" y="38" width="16" height="24" rx="5" fill="#fff" stroke="#5a1236" stroke-width="3"/><rect x="47" y="44" width="6" height="12" rx="3" fill="#5a1236"/></g>`;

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
    else if (special === 'row') body = sticker + ZIPPER;
    else if (special === 'col') body = `${sticker}<g transform="rotate(90 50 50)">${ZIPPER}</g>`;
    else {
      const c = hex(item.color);
      body = `<rect x="-4" y="-2" width="108" height="107" rx="16" fill="#fff"/><rect x="0" y="2" width="100" height="99" rx="13" fill="${c}"/>
        <rect x="0" y="2" width="100" height="99" rx="13" fill="#fff" fill-opacity=".45"/>
        <path d="M0 51h100M50 2v99" stroke="${c}" stroke-width="13"/>
        <g transform="translate(16 24) scale(.68)">${sticker}</g>
        <path d="M50 12C40-6 20-4 24 8c2 8 16 8 26 4zM50 12C60-6 80-4 76 8c-2 8-16 8-26 4z" fill="#d92b4b" stroke="#fff" stroke-width="3"/><circle cx="50" cy="11" r="6" fill="#ffd34d" stroke="#fff" stroke-width="2"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="-10 -10 120 120">${body}</svg>`;
}

const STAR = '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><path d="M24 2l5 17 17 5-17 5-5 17-5-17-17-5 17-5z" fill="#fff"/></svg>';

const textures = new Map<string, Texture>();
const key = (kind: number, special: Special) => (special === 'ball' ? 'ball' : `${kind}-${special}`);

export const textureFor = (p: Pick<Piece, 'kind' | 'special'>) => textures.get(key(p.kind, p.special))!;
export const starTexture = () => textures.get('star')!;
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
    ['ball', pieceSvg(-1, 'ball')],
    ...KINDS.flatMap((_, kind) =>
      (['none', 'row', 'col', 'box'] as Special[]).map((s): [string, string] => [key(kind, s), pieceSvg(kind, s)]),
    ),
  ];
  await Promise.all(jobs.map(async ([name, svg]) => textures.set(name, await rasterise(svg))));
}
