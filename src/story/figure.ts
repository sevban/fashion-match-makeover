import { INK, brush, inked, mirrored, mix, type Point } from './ink';

/**
 * Draws a character from the waist up in a comic-book style, on the 360x300 sheet the story pictures use.
 * Everyone shares one body and face, and a Look says how each one differs. Light comes from the left.
 */

export type Hair = 'long' | 'waves' | 'bob' | 'bun' | 'ponytail' | 'curls' | 'braid' | 'pixie' | 'afro' | 'braids';
export type Fringe = 'middle' | 'side' | 'bangs';
export type Cut = 'tee' | 'sweater' | 'shirt' | 'jacket' | 'dress' | 'apron' | 'dungarees';
export type Extra = 'glasses' | 'shades' | 'freckles' | 'hoops' | 'studs' | 'flower' | 'headband' | 'beret' | 'headphones';
export type Mood = 'smile' | 'laugh' | 'soft' | 'shy' | 'wow' | 'wink' | 'dreamy';
export type Pose = 'rest' | 'hold' | 'show' | 'wave' | 'chin' | 'cheer' | 'umbrella';

export interface Outfit {
  cut: Cut;
  color: string;
  /** The shirt under a jacket, the apron, or a trim. */
  second: string;
}

export interface Look {
  skin: string;
  hair: Hair;
  fringe: Fringe;
  hairColor: string;
  eyes: string;
  lips: string;
  extras: Extra[];
}

const shadeOf = (c: string, t = 0.42) => mix(c, '#3b0a4a', t);
const litOf = (c: string, t = 0.4) => mix(c, '#fff0c0', t);
const skinShade = (skin: string) => mix(skin, '#8c1f4e', 0.38);

/* ---- Hair. The head is drawn around 0,0, the point between the eyes. ---- */

/** Three tones of one colour, so neighbouring locks stand apart. */
const tones = (c: string) => [c, shadeOf(c, 0.3), c, mix(c, '#ffb03a', 0.28), shadeOf(c, 0.45)];

const SCALP = 'M-39 10C-49-34-36-65 0-66 36-65 49-34 39 10 37-10 34-26 27-36 10-44-10-44-27-36-34-26-37-10-39 10z';

/** Locks that fall from the parting past the shoulder on one side. A breeze from the left carries the right side out. */
function falling(side: -1 | 1, c: string, { count, length, wave, spread }: { count: number; length: number; wave: number; spread: number }): string {
  const tone = tones(c);
  const wind = side > 0 ? 1 + wave / 14 : 1;
  return Array.from({ length: count }, (_, i) => {
    const t = i / Math.max(1, count - 1);
    // The outer locks are drawn first, so the ones nearest the face lie on top.
    const out = spread * wind * (1 - t);
    const end = length - (1 - t) * 26 * (side > 0 ? wind : 0.6) + (i % 2) * 11;
    const sway = wave * (0.75 + 0.35 * (i % 3));
    const points: Point[] = [
      [side * (3 + 14 * (1 - t)), -63 + 9 * (1 - t)],
      [side * (31 + out * 0.45), -40 + 5 * t],
      [side * (41 + out * 0.7), 2 + 4 * t],
      [side * (38 + out * 1.1 + sway), 4 + (end - 4) * 0.34],
      [side * (43 + out * 1.1 - sway * 0.8), 4 + (end - 4) * 0.66],
      [side * (41 + out * 1.4 + sway * 1.2), 4 + (end - 4) * 0.87],
      [side * (34 + out * 1.7 + sway * 0.4), end],
    ];
    return inked(points, [2, 12, 16, 19, 18, 12, 0], tone[(i * 2 + (side > 0 ? 1 : 0)) % tone.length], 1.8) + brush(points.map(([x, y]) => [x - 3, y]), [0, 0.6, 1.4, 0.4, 2, 0.8, 0]) + (i % 2 ? '' : brush(points.slice(1, 5).map(([x, y]) => [x + 3, y]), [0, 2.2, 2.6, 0], mix(c, '#ffc94a', 0.5)));
  }).join('');
}

function hairBack({ hair, hairColor: c }: Look): string {
  const deep = shadeOf(c, 0.6);
  const mass = (d: string) => `<path d="${d}" fill="${deep}" stroke="${INK}" stroke-width="2.400" stroke-linejoin="round"/>`;
  const cap = mass('M-38 26C-50-40-34-67 0-67S50-40 38 26C26 44-26 44-38 26z');
  switch (hair) {
    case 'long':
      return mass('M-44 0C-52 50-58 90-62 128-30 140 30 140 62 128 58 90 52 50 44 0 40-60-40-60-44 0z');
    case 'waves':
      return mass('M-44 0C-64 40-48 70-62 112-30 130 40 134 84 104 56 70 76 40 44 0 40-60-40-60-44 0z');
    case 'bob':
      return mass('M-42 0C-50 24-48 44-46 60-24 68 24 68 46 60 48 44 50 24 42 0 38-60-38-60-42 0z');
    case 'braids':
      return mass('M-42 0C-50 40-54 70-54 92-30 100 30 100 54 92 54 70 50 40 42 0 38-60-38-60-42 0z');
    case 'bun': {
      const tone = tones(c);
      return `${cap}<circle cy="-80" r="16" fill="${deep}"/>${inked([[-20, -66], [-27, -84], [-12, -98], [4, -98]], [6, 14, 15, 5], tone[1])}${inked([[20, -66], [27, -84], [12, -98], [-4, -98]], [6, 14, 15, 5], tone[0])}${inked([[-14, -68], [-10, -88], [8, -90], [13, -74]], [5, 13, 13, 4], tone[3])}${inked([[16, -66], [2, -76], [-10, -72], [-18, -64]], [4, 9, 9, 3], tone[2])}`;
    }
    case 'ponytail': {
      const tone = tones(c);
      const tail = [18, 9, 0, -8].map((d, i) =>
        inked([[20, -58], [48 + d * 0.7, -66 + i * 5], [64 + d, -26 + i * 3], [58 + d, 24], [70 + d * 0.8, 66 - i * 6], [58 + d, 98 - i * 9]], [6, 16, 18, 16, 11, 0], tone[(i + 1) % 5])).join('');
      return `${tail}${cap}`;
    }
    case 'afro': {
      const puffs = Array.from({ length: 15 }, (_, i) => {
        const a = Math.PI * (0.86 + (i / 14) * 1.28);
        return `<circle cx="${(62 * Math.cos(a)).toFixed(1)}" cy="${(-22 + 58 * Math.sin(a)).toFixed(1)}" r="19"/>`;
      }).join('');
      return `<g fill="${c}" stroke="${INK}" stroke-width="5">${puffs}</g><g fill="${c}">${puffs}<ellipse cy="-20" rx="64" ry="60"/></g>${Array.from({ length: 44 }, (_, i) => {
        const a = i * 2.4;
        const r = 18 + Math.sqrt(i) * 8;
        const [x, y] = [r * Math.cos(a), -26 + r * 0.95 * Math.sin(a)];
        return brush([[x - 5, y + 2], [x, y - 4], [x + 5, y + 1]], [0.4, 2.2, 0.4], x < -14 && y < -18 ? mix(c, '#ff9d3a', 0.5) : INK);
      }).join('')}`;
    }
    case 'curls': {
      const curls = [[-58, 92], [58, 94], [-44, 104], [44, 106], [-66, 68], [66, 70], [-66, 42], [66, 42], [-62, 14], [62, 14], [-56, -14], [56, -14], [-44, -40], [44, -40], [-26, -58], [26, -58], [0, -66]];
      return `${mass('M-50 0C-64 40-60 80-50 104H50C60 80 64 40 50 0 40-64-40-64-50 0z')}${curls.map(([x, y], i) => curl(x, y, 18, tones(c)[i % 5])).join('')}`;
    }
    default:
      return cap;
  }
}

/** One springy curl: a round lock with a spiral inked inside. */
const curl = (x: number, y: number, r: number, fill: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="1.800"/>${brush([[x - r * 0.65, y + r * 0.1], [x - r * 0.1, y - r * 0.65], [x + r * 0.6, y], [x, y + r * 0.45], [x - r * 0.2, y]], [0.5, 2.6, 2.2, 1.6, 0.4])}${brush([[x - r * 0.75, y - r * 0.15], [x - r * 0.45, y - r * 0.6], [x + r * 0.05, y - r * 0.8]], [0.3, 2, 0.3], litOf(fill, 0.55))}`;

function fringe(look: Look): string {
  const c = look.hairColor;
  const tone = tones(c);
  const lock = (points: Point[], widths: number[], i: number) => inked(points, widths, tone[i % 5]) + brush(points.map(([x, y]) => [x + 1.5, y + 1]), widths.map((w) => w * 0.09));
  if (look.fringe === 'bangs') {
    return [-32, 32, -24, 24, -15, 15, -6, 6].map((x, i) => lock([[x * 0.35, -65], [x * 0.85, -46], [x * 1.08, -26], [x * 1.1, -13 - (32 - Math.abs(x)) * 0.12]], [5, 13, 13, 1], i)).join('');
  }
  if (look.fringe === 'middle') {
    return [-1, 1].map((s) => [0, 1, 2].map((i) => lock([[s * i * 2, -65], [s * (16 + 6 * (2 - i)), -52 + i * 2], [s * (33 + 2 * (2 - i)), -28 + i], [s * (38 + 2 * (2 - i)), 6 - i * 6]], [3, 12, 11, 0], i + (s > 0 ? 1 : 0))).join('')).join('');
  }
  // Swept from a parting on the right, across the forehead.
  const sweep = [0, 1, 2, 3].map((i) => lock([[16 + i, -64 + i], [-6 + i * 4, -60 + i * 5], [-29 + i * 5, -36 + i * 4], [-41 + i * 4, 6 - i * 8]], [4, 16, 15, 0], i)).join('');
  const short = [0, 1].map((i) => lock([[15, -65], [32 - i * 3, -52 + i * 3], [38 - i * 2, -26], [39 - i * 2, 4 - i * 8]], [3, 12, 10, 0], i + 1)).join('');
  return short + sweep;
}

function hairFront(look: Look): string {
  const { hair, hairColor: c } = look;
  const cap = `<path d="${SCALP}" fill="${shadeOf(c, 0.3)}" stroke="${INK}" stroke-width="2"/>`;
  const shine = brush([[-31, -34], [-24, -50], [-10, -60]], [0.5, 4, 0.5], litOf(c, 0.6)) + brush([[-37, -14], [-35, -28], [-30, -40]], [0.3, 2.4, 0.3], litOf(c, 0.75));
  const sides = (o: Parameters<typeof falling>[2]) => falling(-1, c, o) + falling(1, c, o);
  switch (hair) {
    case 'long':
      return `${cap}${sides({ count: 5, length: 134, wave: 4, spread: 17 })}${fringe(look)}${shine}`;
    case 'waves':
      return `${cap}${sides({ count: 6, length: 136, wave: 13, spread: 26 })}${fringe(look)}${shine}`;
    case 'bob':
      return `${cap}${sides({ count: 4, length: 58, wave: -3, spread: 9 })}${fringe(look)}${shine}`;
    case 'curls':
      return `${cap}${[[-38, -14], [40, -14], [-36, -34], [37, -34], [-24, -48], [24, -48], [-8, -56], [9, -55]].map(([x, y], i) => curl(x, y, 13, tones(c)[(i + 1) % 5])).join('')}`;
    case 'afro':
      return `<path d="M-37 2C-42-30-30-44 0-44S42-30 37 2C34-18 24-32 0-32S-34-18-37 2z" fill="${c}"/>${brush([[-36, 0], [-31, -20], [0, -32], [31, -20], [36, 0]], [0.5, 2, 2.4, 2, 0.5])}`;
    case 'braids': {
      const rope = (s: number, i: number) => {
        const x = s * (40 + i * 7);
        const points: Point[] = [[s * (6 + i * 5), -62], [s * (36 + i * 3), -34], [x, 10], [x + s * 4, 60], [x + s * 2, 118 - i * 7]];
        const beads = Array.from({ length: 13 }, (_, k) => brush([[x - 4 + s * 2, 4 + k * 8], [x + 4 + s * 2, 7 + k * 8]], [1.8, 1]) ).join('');
        return inked(points, [3, 8, 9, 9, 6], tones(c)[(i * 2 + 3) % 5]) + (i < 3 ? beads.slice(0) : '');
      };
      return `${cap}${[2, 1, 0].map((i) => rope(-1, i) + rope(1, i)).join('')}${fringe(look)}${shine}`;
    }
    case 'braid': {
      const plait = Array.from({ length: 7 }, (_, i) => {
        const [x, y] = [46 + Math.sin(i * 0.7) * 4, 32 + i * 14];
        const turn = i % 2 ? 32 : -32;
        return `<g transform="translate(${x.toFixed(1)} ${y}) rotate(${turn})"><ellipse rx="${14 - i * 0.7}" ry="9.500" fill="${tones(c)[i % 4]}" stroke="${INK}" stroke-width="1.800"/>${brush([[-9, 2], [0, 4], [9, 1]], [0.3, 1.4, 0.3])}</g>`;
      }).join('');
      return `${cap}${inked([[26, -50], [40, -20], [42, 10], [45, 34]], [6, 13, 14, 12], tones(c)[1])}${plait}${inked([[46, 130], [45, 142], [42, 152]], [9, 10, 0], c)}${inked([[39, 130], [52, 130]], [5, 5], '#ff3d7f')}${fringe(look)}${shine}`;
    }
    default: {
      // Hair that is up or short still frames the face.
      const end = hair === 'pixie' ? 24 : 34;
      const wisps = [-1, 1].map((s) => inked([[s * 34, -34], [s * 40, -10], [s * 39, 10], [s * (hair === 'pixie' ? 33 : 37), end]], [6, 9, 7, 0], tones(c)[s > 0 ? 1 : 0])).join('');
      return `${cap}${wisps}${fringe(look)}${shine}`;
    }
  }
}

/* ---- Face ---- */

function face(look: Look, mood: Mood): string {
  const { skin, lips } = look;
  const shade = skinShade(skin);
  const light = litOf(skin, 0.5);
  const OUTLINE = 'M-36-16C-37 2-36 14-32 25-27 37-11 52 0 53 11 52 27 37 32 25 36 14 37 2 36-16 35-52-35-52-36-16z';
  const gaze = mood === 'shy' ? 2.4 : 0;
  const lashes = (s: number) => brush([[-s * 9, 1], [-s * 5, -5], [s * 2, -6.5], [s * 9, -3], [s * 14, -7]], [0.8, 2.6, 3.6, 4, 0.4]);
  const open = (x: number, s: number) =>
    `<g transform="translate(${x} 0)"><path d="M${-s * 10} 1C${-s * 7}-10 ${s * 5}-12 ${s * 13}-6 ${s * 9}-13 ${-s * 6}-15 ${-s * 10} 1z" fill="${mix(shade, '#6a1a6e', 0.4)}"/>
      <path d="M${-s * 9} 1C${-s * 6}-6.500 ${s * 4}-7.500 ${s * 9}-2.500 ${s * 6} 4.500 ${-s * 4} 5.500 ${-s * 9} 1z" fill="#fff"/><clipPath id="eye${s > 0 ? 'r' : 'l'}"><path d="M${-s * 9} 1C${-s * 6}-6.500 ${s * 4}-7.500 ${s * 9}-2.500 ${s * 6} 4.500 ${-s * 4} 5.500 ${-s * 9} 1z"/></clipPath>
      <g clip-path="url(#eye${s > 0 ? 'r' : 'l'})"><circle cx="${gaze}" cy="-1.500" r="5.400" fill="${INK}"/><circle cx="${gaze}" cy="-1.200" r="4.500" fill="${look.eyes}"/><circle cx="${gaze}" cy="-1.500" r="2.300" fill="${INK}"/><path d="M-12-9h24v5h-24z" fill="${INK}" opacity=".35"/><circle cx="${gaze - 2}" cy="-3.200" r="1.600" fill="#fff"/></g>
      ${lashes(s)}${brush([[-s * 5, 4.6], [s * 2, 5], [s * 8, 1.500]], [0.3, 1, 0.6])}${brush([[-s * 7, -9], [0, -11.500], [s * 9, -9]], [0.3, 1.2, 0.3])}</g>`;
  const shut = (x: number, s: number, up: number) =>
    `<g transform="translate(${x} ${up < 0 ? 1 : -1})">${brush([[-s * 9, -up * 1.5], [-s * 4, up * 3.5], [s * 4, up * 3.5], [s * 10, -up * 1.5], [s * 13, -up * 1.5 - 2]], [0.8, 3, 3.6, 3, 0.4])}${up > 0 ? brush([[s * 6, 2.5], [s * 10, 6]], [1.6, 0.3]) + brush([[s * 1, 4], [s * 3, 8]], [1.6, 0.3]) : ''}${brush([[-s * 7, -8], [0, -10], [s * 8, -8]], [0.3, 1.2, 0.3])}</g>`;
  const [l, r] = {
    smile: [open(-16.5, -1), open(16.5, 1)], soft: [open(-16.5, -1), open(16.5, 1)], shy: [open(-16.5, -1), open(16.5, 1)], wow: [open(-16.5, -1), open(16.5, 1)],
    laugh: [shut(-16.5, -1, -1), shut(16.5, 1, -1)], wink: [open(-16.5, -1), shut(16.5, 1, -1)], dreamy: [shut(-16.5, -1, 1), shut(16.5, 1, 1)],
  }[mood];
  const lift = mood === 'wow' ? -4 : mood === 'laugh' ? -1.5 : 0;
  const browColor = mix(look.hairColor, INK, 0.72);
  const brow = (s: number, up = 0) => brush([[s * 7, -14 + lift - up], [s * 16, -20 + lift - up], [s * 28, -15 + lift - up]], [3.6, 4, 0.6], browColor);

  const lipDark = shadeOf(lips, 0.35);
  const gloss = mix(lips, '#ffffff', 0.62);
  const closed = (w: number, up: number) =>
    `<path d="M${-w} ${33 - up}C${-w * 0.5} 29-3 27.500 0 29.500 3 27.500 ${w * 0.5} 29 ${w} ${33 - up} ${w * 0.4} 34 ${-w * 0.4} 34 ${-w} ${33 - up}z" fill="${lipDark}"/><path d="M${-w} ${33 - up}C${-w * 0.4} 34.500 ${w * 0.4} 34.500 ${w} ${33 - up} ${w * 0.6} 42 ${-w * 0.6} 42 ${-w} ${33 - up}z" fill="${lips}"/>
     ${brush([[-w - 1.5, 32.6 - up], [-w * 0.4, 33.8], [0, 33], [w * 0.4, 33.8], [w + 1.5, 32.6 - up]], [0.8, 1.8, 1.6, 1.8, 0.8])}${brush([[-5, 37], [0, 38], [4, 37]], [0.4, 2, 0.4], gloss)}${brush([[-4, 41.6], [0, 42.4], [4, 41.6]], [0.3, 1.2, 0.3])}`;
  const grin = (w: number, deep: number) =>
    `<path d="M${-w} 29C${-w * 0.5} 26.500-3 25.500 0 27 3 25.500 ${w * 0.5} 26.500 ${w} 29 ${w * 0.7} ${33 + deep} ${-w * 0.7} ${33 + deep} ${-w} 29z" fill="${lips}" stroke="${INK}" stroke-width="1.300"/><path d="M${-w + 2.5} 30C${-w * 0.4} 30.500 ${w * 0.4} 30.500 ${w - 2.5} 30 ${w * 0.55} ${29.500 + deep} ${-w * 0.55} ${29.500 + deep} ${-w + 2.5} 30z" fill="#5c0a26"/><path d="M${-w + 3.5} 30.200C${-w * 0.4} 30.800 ${w * 0.4} 30.800 ${w - 3.5} 30.200 ${w * 0.55} ${27 + deep * 0.75} ${-w * 0.55} ${27 + deep * 0.75} ${-w + 3.5} 30.200z" fill="#fff"/>${brush([[-5, 31 + deep], [0, 31.8 + deep], [4, 31 + deep]], [0.3, 1.5, 0.3], gloss)}`;
  const mouth = {
    smile: grin(12.5, 8), laugh: grin(14, 13), wink: grin(12.5, 9), soft: closed(10.5, 1), shy: closed(8.5, 1.5), dreamy: closed(10.5, 2),
    wow: `<ellipse cy="35" rx="6.500" ry="7.500" fill="#5c0a26" stroke="${lips}" stroke-width="3.500"/><ellipse cy="35" rx="8.500" ry="9.500" fill="none" stroke="${INK}" stroke-width="1.200"/><path d="M-4 30.500q4-2 8 0v2h-8z" fill="#fff"/>`,
  }[mood];
  const freckles = look.extras.includes('freckles')
    ? [[-24, 12], [-19, 15], [-14, 11], [-21, 18], [14, 11], [19, 15], [24, 12], [21, 18], [-5, 9], [5, 9]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="${mix(skin, '#8a3010', 0.55)}"/>`).join('')
    : '';
  const blush = mood === 'shy' || mood === 'dreamy' ? 0.7 : 0.38;
  return `<radialGradient id="blush"><stop offset=".1" stop-color="#ff2456"/><stop offset="1" stop-color="#ff2456" stop-opacity="0"/></radialGradient><clipPath id="face"><path d="${OUTLINE}"/></clipPath><path d="${OUTLINE}" fill="${skin}"/>
    <g clip-path="url(#face)"><path d="M40-40C30-20 32 2 28 14 24 26 14 34 12 46L8 60H46z" fill="${shade}"/><path d="M-40-50H40V-20C30-34 14-37 0-37S-28-32-40-14z" fill="${shade}"/>
      <path d="M-36-6C-34 8-31 20-24 30-27 16-29 4-28-8z" fill="${light}"/><path d="M-12-30C-6-33 4-33 9-30 5-24-7-24-12-30z" fill="${light}"/>
      <g fill="url(#blush)" opacity="${blush}"><ellipse cx="-24" cy="14" rx="15" ry="8" transform="rotate(20-24 14)"/><ellipse cx="24" cy="14" rx="15" ry="8" transform="rotate(-20 24 14)"/></g></g>
    <path d="M2-2C3 8 7 14 7.500 19 5 23 1 22 0 21 3 14 1 6 2-2z" fill="${shade}"/><path d="M-2.500 2C-3 8-3 13-4 17-1.500 18-.5 17-.5 14-.8 9-1 5-2.500 2z" fill="${light}"/>
    ${brush([[-6, 18.5], [-4, 21.5], [-1.5, 21]], [0.5, 1.8, 0.4])}${brush([[7, 18], [5, 21.5], [2, 21]], [0.5, 1.9, 0.4])}
    <path d="${OUTLINE}" fill="none" stroke="${INK}" stroke-width="2"/>${brush([[34, 14], [30, 30], [14, 47], [0, 54]], [0.5, 2.6, 2.8, 1])}
    ${freckles}${l}${r}${brow(-1)}${brow(1, mood === 'wink' ? -2 : 0)}${mouth}`;
}

function extras(look: Look, shades: boolean): string {
  const has = (e: Extra) => look.extras.includes(e);
  const ink = `stroke="${INK}"`;
  let out = '';
  if (shades || has('shades')) {
    const lens = (s: number) => {
      const rim = `M${s * 3}-10C${s * 14}-15 ${s * 29}-14 ${s * 34}-9 ${s * 35} 7 ${s * 27} 17 ${s * 17} 16 ${s * 8} 15 ${s * 3} 4 ${s * 3}-10z`;
      return `<path d="${rim}" fill="#d3142e" fill-opacity=".7" stroke="${INK}" stroke-width="4"/><path d="${rim}" fill="none" stroke="#ffc94a" stroke-width="1.800"/><path d="M${s * 18 - 11}-7l10-4-9 18-5-5z" fill="#ffb27a" opacity=".7"/>`;
    };
    out += `${lens(-1)}${lens(1)}${inked([[-4, -8], [0, -10], [4, -8]], [2.4, 2.4, 2.4], '#ffc94a', 1)}`;
  } else if (has('glasses')) {
    const lens = (s: number) => `<rect x="${s > 0 ? 3.5 : -29.5}" y="-11" width="26" height="22" rx="9" fill="#fff" fill-opacity=".14" ${ink} stroke-width="2.800"/><path d="M${s * 16.5 - 7} 4l8-12" stroke="#fff" stroke-width="2" opacity=".7"/>`;
    out += `${lens(-1)}${lens(1)}<path d="M-4-3Q0-6 4-3M-29-4l-8-3M29-4l8-3" fill="none" ${ink} stroke-width="2.600"/>`;
  }
  if (has('hoops')) out += [-37, 37].map((x) => `<circle cx="${x}" cy="33" r="8.500" fill="none" ${ink} stroke-width="5"/><circle cx="${x}" cy="33" r="8.500" fill="none" stroke="#ffc92e" stroke-width="2.600"/>`).join('');
  if (has('studs')) out += [-36, 36].map((x) => `<path d="M${x} 20l4 4.500-4 4.500-4-4.500z" fill="#ffe27a" ${ink} stroke-width="1.300"/>`).join('');
  if (has('flower')) out += `<g transform="translate(36 -26)" ${ink} stroke-width="1.500">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="7" ry="10" cy="-9" transform="rotate(${a})" fill="#fff"/>`).join('')}<circle r="5.500" fill="#ffb31f"/></g>`;
  if (has('headband')) out += inked([[-41, -12], [-33, -46], [0, -61], [33, -46], [41, -12]], [8, 10, 11, 10, 8], '#ff3d7f', 1.8) + brush([[-34, -36], [-20, -53], [-4, -60]], [0.4, 2.4, 0.4], '#ffc4d8');
  if (has('beret')) out += `<path d="M-47-30C-62-62-24-90 14-84 52-80 62-56 46-32 16-44-18-42-47-30z" fill="#d6172f" ${ink} stroke-width="2.200"/><path d="M46-32C62-56 52-80 14-84 34-72 40-56 28-37z" fill="#8c0d2e"/>${brush([[-42, -48], [-28, -66], [-6, -75]], [0.4, 4, 0.4], '#ff7f72')}${inked([[-46, -30], [0, -43], [45, -32]], [6, 7, 6], '#8c0d2e')}${inked([[8, -84], [12, -94]], [4, 4], '#d6172f')}`;
  if (has('headphones')) out += `${inked([[-42, 0], [-46, -44], [0, -72], [46, -44], [42, 0]], [6, 7, 8, 7, 6], '#3a3550', 1.8)}${[-1, 1].map((s) => `<rect x="${s * 43 - 9}" y="-14" width="18" height="32" rx="8" fill="${s < 0 ? '#2f9bff' : '#1b5fc0'}" ${ink} stroke-width="2.200"/>`).join('')}${brush([[-47, -8], [-48, 2], [-47, 10]], [0.4, 2.6, 0.4], '#bfe2ff')}`;
  return out;
}

/* ---- Body, on the whole sheet ---- */

const BODY = 'M138 306C141 286 140 270 135 254 128 238 126 224 129 208 142 202 158 198 164 192L196 192C202 198 218 202 231 208 234 224 232 238 225 254 220 270 219 286 222 306z';

function torso(look: Look, { cut, color: c, second }: Outfit): string {
  const { skin } = look;
  const shade = skinShade(skin);
  const d = shadeOf(c);
  const line = `stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"`;
  const shadows = (color: string) =>
    `<g clip-path="url(#body)"><path d="M236 200C214 214 206 232 210 252 206 272 204 290 206 310H240z" fill="${color}"/>${brush([[132, 236], [150, 247], [172, 246]], [0.5, 6, 0.5], color)}${brush([[190, 248], [204, 246], [220, 236]], [0.5, 5, 0.5], color)}${brush([[148, 306], [152, 286], [146, 266]], [6, 4, 0.4], color)}</g>`;
  const shine = `<g clip-path="url(#body)">${brush([[134, 214], [132, 228], [138, 244]], [0.5, 4.5, 0.5], litOf(c, 0.55))}</g>`;
  const folds = brush([[228, 236], [214, 246], [200, 249]], [0.4, 2, 0.3]) + brush([[133, 238], [142, 246], [152, 249]], [0.4, 2, 0.3]) + brush([[220, 272], [210, 282], [198, 286]], [0.4, 1.8, 0.3]);
  const base = `<path d="${BODY}" fill="${c}"/>${shadows(d)}${shine}<path d="${BODY}" fill="none" ${line}/>${folds}`;
  const neck = `<path d="M166 150L167 188C162 197 152 201 143 204L180 214 217 204C208 201 198 197 193 188L194 150z" fill="${skin}"/><path d="M166 154C174 172 188 172 194 154L193 188C198 197 206 201 214 204L196 209C188 196 184 186 168 178z" fill="${shade}"/>
    ${brush([[166.5, 164], [167, 186], [158, 197], [144, 203]], [1.2, 2.2, 2, 0.5])}${brush([[193.5, 164], [193, 186], [202, 197], [216, 203]], [1.6, 2.6, 2, 0.5])}`;
  const collarbones = brush([[151, 206], [163, 205], [175, 210]], [0.4, 1.5, 0.3]) + brush([[209, 206], [197, 205], [186, 210]], [0.4, 1.5, 0.3]);
  /** Skin that shows above a neckline, which dips to `deep`. */
  const neckline = (deep: number, trim: string) =>
    `<path d="M143 204C154 ${deep + 4} 206 ${deep + 4} 217 204L193 192H167z" fill="${skin}"/><path d="M190 200C196 206 200 ${deep - 4} 196 ${deep}C206 ${deep - 3} 213 211 217 204L200 196z" fill="${shade}"/>${neck}${collarbones}${inked([[142, 204], [160, deep - 1], [180, deep + 2], [200, deep - 1], [218, 204]], [3.5, 4, 4, 4, 3.5], trim, 1.4)}`;
  const chain = `${brush([[163, 197], [180, 211], [197, 197]], [0.8, 1.4, 0.8], '#ffd34d')}<path d="M180 219c-7-5-5-9-2-8 1 0 2 1 2 2 0-1 1-2 2-2 3-1 5 3-2 8z" fill="#ffd34d" stroke="${INK}"/>`;
  const defs = `<clipPath id="body"><path d="${BODY}"/></clipPath>`;
  switch (cut) {
    case 'tee':
      return `${defs}${base}${neckline(219, d)}`;
    case 'sweater':
      return `${defs}${base}<g clip-path="url(#body)">${inked([[128, 268], [180, 274], [232, 268]], [6, 6, 6], second, 1.4)}${inked([[128, 281], [180, 287], [232, 281]], [6, 6, 6], second, 1.4)}</g>${neck}<path d="M161 178Q180 190 199 178L212 203Q180 222 148 203z" fill="${c}" ${line}/><path d="M184 187Q194 184 199 178L212 203Q200 210 187 212z" fill="${d}"/>${[167, 174, 181, 188, 195].map((x) => brush([[x, 187], [x - (180 - x) * 0.15, 203]], [1.2, 0.4])).join('')}`;
    case 'shirt':
      return `${defs}${base}<path d="M160 196L180 226 200 196z" fill="${skin}"/><path d="M188 198L200 196 180 226z" fill="${shade}"/>${neck}<path d="M164 184L149 199 164 220 180 209 168 196zM196 184L211 199 196 220 180 209 192 196z" fill="${litOf(c, 0.25)}" ${line}/>${brush([[180, 212], [181, 250], [180, 306]], [1.4, 2, 1.6])}<g fill="${second}" stroke="${INK}">${[232, 254, 276].map((y) => `<circle cx="186" cy="${y}" r="3"/>`).join('')}</g>`;
    case 'jacket': {
      const side = (left: boolean) => {
        const m = (x: number) => (left ? x : 360 - x);
        const fill = left ? c : d;
        return `<path d="M${m(136)} 306C${m(141)} 286 ${m(140)} 270 ${m(135)} 254 ${m(128)} 238 ${m(126)} 224 ${m(129)} 208 ${m(140)} 202 ${m(152)} 200 ${m(158)} 195C${m(158)} 230 ${m(168)} 262 ${m(163)} 306z" fill="${fill}" ${line}/>
          <path d="M${m(157)} 194C${m(146)} 200 ${m(138)} 212 ${m(136)} 226L${m(147)} 227 ${m(142)} 235 ${m(163)} 262C${m(164)} 236 ${m(160)} 214 ${m(157)} 194z" fill="${left ? litOf(c, 0.22) : c}" ${line}/>`;
      };
      return `${defs}<path d="${BODY}" fill="${second}"/><g clip-path="url(#body)"><path d="M196 200C190 240 190 280 196 310H230V200z" fill="${shadeOf(second, 0.3)}"/></g>${neckline(217, shadeOf(second, 0.35))}${brush([[172, 262], [180, 268], [189, 263]], [0.3, 1.6, 0.3])}${side(true)}${side(false)}${brush([[133, 240], [140, 250], [150, 256]], [0.4, 2, 0.3])}`;
    }
    case 'dress':
      return `${defs}${base}${neckline(224, second)}${chain}<g clip-path="url(#body)">${inked([[134, 272], [180, 280], [226, 272]], [9, 9, 9], second, 1.6)}</g>`;
    case 'apron':
      return `${defs}${base}${neckline(217, d)}${inked([[155, 203], [150, 236]], [7, 7], second)}${inked([[205, 203], [210, 236]], [7, 7], shadeOf(second, 0.3))}<path d="M147 233Q180 243 213 233L221 306H139z" fill="${second}" ${line}/><path d="M198 238L213 233 221 306H202C206 284 204 260 198 238z" fill="${shadeOf(second)}"/>${brush([[152, 240], [150, 262], [147, 284]], [0.4, 4, 0.4], litOf(second, 0.45))}<path d="M178 282c-20-13-13-24-6-22 4 1 6 4 6 6 0-2 2-5 6-6 7-2 14 9-6 22z" fill="#fff4ec" stroke="${INK}" stroke-width="1.600"/>`;
    case 'dungarees':
      return `${defs}${base}${neckline(217, d)}${inked([[150, 204], [153, 244]], [10, 10], second)}${inked([[210, 204], [207, 244]], [10, 10], shadeOf(second, 0.3))}<path d="M145 240H215L222 306H138z" fill="${second}" ${line}/><path d="M200 240H215L222 306H204z" fill="${shadeOf(second)}"/><path d="M164 256H196V276Q180 286 164 276z" fill="${litOf(second, 0.12)}" ${line}/><path d="M149 246H211" stroke="#ffc94a" stroke-width="1.500" stroke-dasharray="4 3"/><g fill="#ffc92e" stroke="${INK}" stroke-width="1.500"><circle cx="153" cy="244" r="5"/><circle cx="207" cy="244" r="5"/></g>`;
  }
}

/** One arm from the shoulder through the elbow to the wrist, with a sleeve. */
function arm(look: Look, { cut, color }: Outfit, elbow: Point, hand: Point, left: boolean): string {
  const { skin } = look;
  const long = cut === 'sweater' || cut === 'shirt' || cut === 'jacket';
  const between = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const top: Point = [left ? 143 : 217, 208];
  const from: Point = [left ? 133 : 227, 224];
  /** Move a line across the arm: to the side on one that hangs, up or down on one held level. */
  const shift = (points: Point[], by: number): Point[] => {
    const [a, b] = [points[0], points[points.length - 1]];
    const level = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) * 1.5;
    return points.map(([x, y]) => (level ? [x, y + by] : [x + by, y + 1]));
  };
  /** A stretch of arm with its shadow on one side and light on the other. The ends stay clear, so neither pokes out. */
  const part = (points: Point[], widths: number[], c: string, dim: string, lit: string) => {
    const [inner, wide] = [points.slice(1), widths.slice(1)];
    const thin = wide.map((_, i) => (i === 0 || i === wide.length - 1 ? 0.3 : 2.4));
    return inked(points, widths, c, 2.2) + brush(shift(inner, wide[0] * 0.24), wide.map((w, i) => (i ? w * 0.42 : 1)), dim) + brush(shift(inner, wide[0] * -0.3), thin, lit);
  };
  const cloth = left ? color : mix(color, shadeOf(color), 0.3);
  const fabric = [cloth, shadeOf(cloth), mix(cloth, '#ffffff', 0.42)] as const;
  const flesh = [skin, skinShade(skin), litOf(skin, 0.6)] as const;
  const crease = brush([[elbow[0] - 8, elbow[1] - 9], [elbow[0] - 1, elbow[1] - 5], [elbow[0] + 6, elbow[1] - 10]], [0.3, 1.8, 0.3]);
  // An arm that hangs is one shape. A bent one is two, with the forearm in front and a round elbow.
  const straight = (elbow[1] - from[1]) * (hand[1] - elbow[1]) > 0 && Math.abs(hand[0] - elbow[0]) < 14;
  const upper: Point[] = [top, from, between(from, elbow, 0.55), elbow];
  const fore: Point[] = [between(elbow, hand, -0.17), between(elbow, hand, -0.04), between(elbow, hand, 0.35), between(elbow, hand, 0.7), hand];
  const limb = (c: readonly [string, string, string], w: number) =>
    straight
      ? part([...upper, between(elbow, hand, 0.5), hand], [12 + w / 4, 21 + w, 18 + w, 16 + w, 15 + w, 11 + w], ...c)
      : part(upper, [12 + w / 4, 21 + w, 18 + w, 15 + w], ...c) + part(fore, [5, 14 + w, 17 + w, 14 + w, 10 + w], ...c);
  if (!long) {
    const sleeve: Point[] = [top, from, between(from, elbow, 0.32), between(from, elbow, 0.58)];
    return `${limb(flesh, 0)}${part(sleeve, [13, 27, 28, 28], ...fabric)}${inked([between(from, elbow, 0.52), between(from, elbow, 0.56), between(from, elbow, 0.61)], [29, 29, 29], mix(color, '#ffffff', 0.2), 1.8)}`;
  }
  return `${limb(fabric, 6)}${inked([between(elbow, hand, 0.84), between(elbow, hand, 0.96)], [20, 19], mix(color, '#ffffff', 0.25), 1.8)}${crease}`;
}

/** Fingers curled round something. */
const grip = (look: Look, x: number, y: number) =>
  `<g stroke="${INK}" stroke-width="1.500">${[-9, -3, 3, 9].map((d, i) => `<rect x="${x - 9 + (i % 3 ? -0.5 : 1)}" y="${y + d - 3.500}" width="18" height="7.200" rx="3.600" fill="${i > 1 ? mix(look.skin, skinShade(look.skin), 0.5) : look.skin}"/>`).join('')}</g>`;

/** An open hand. `tips` are where the fingers end, thumb last, from the wrist at 0,0. */
function hand(look: Look, x: number, y: number, tips: Point[], turn = 0): string {
  const roots: Point[] = [[-6, -13], [-2, -15], [2.500, -15], [6.500, -12.500], [-6, -5]];
  const lines = tips.map((tip, i) => inked([roots[i], [(roots[i][0] + tip[0]) / 2, (roots[i][1] + tip[1]) / 2], tip], [6.4, 6, 4], look.skin, 1.5));
  return `<g transform="translate(${x} ${y}) rotate(${turn})">${lines.join('')}<path d="M-6 2C-9-6-9-12-7-16L8-15C10-9 8-2 5 3z" fill="${look.skin}" stroke="${INK}" stroke-width="1.700"/><path d="M-6.500-15.500L7.500-14.500 7-10-6-10z" fill="${look.skin}"/><path d="M4 2C6-3 7-8 6.500-13L2-7z" fill="${skinShade(look.skin)}"/>${brush([[-5, -4], [0, -7], [4, -5]], [0.3, 1.2, 0.3])}</g>`;
}
const SPREAD: Point[] = [[-12, -31], [-4, -36], [5, -35], [14, -29], [-18, -13]];

/** How far the head leans, in degrees. */
const TILT: Record<Mood, number> = { smile: 2, laugh: -5, soft: 4, shy: 7, wow: 0, wink: -6, dreamy: 7 };

/** `prop` is drawn 100 units wide around 0,0 and goes in the hands. */
export function figure(look: Look, outfit: Outfit, mood: Mood, pose: Pose, prop = '', shades = false): string {
  const L = (elbow: Point, wrist: Point) => arm(look, outfit, elbow, wrist, true);
  const R = (elbow: Point, wrist: Point) => arm(look, outfit, elbow, wrist, false);
  const item = (x: number, y: number, size: number) => `<filter id="edge" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.300"/><feComponentTransfer result="grown"><feFuncA type="linear" slope="3"/></feComponentTransfer><feFlood flood-color="${INK}"/><feComposite in2="grown" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter><g filter="url(#edge)"><g transform="translate(${x} ${y}) scale(${size / 100})">${prop}</g></g>`;
  const down = L([120, 268], [122, 322]);
  // Hair falls over the arms, and hands and what they hold come last.
  const [limbs, held] = ({
    rest: [down + R([240, 268], [238, 322]), ''],
    hold: [L([114, 270], [150, 270]) + R([246, 270], [210, 270]), item(180, 256, 66) + grip(look, 150, 264) + grip(look, 210, 264)],
    show: [down + R([262, 262], [271, 216]), item(275, 182, 62) + grip(look, 272, 208)],
    wave: [down + R([262, 256], [270, 208]), hand(look, 270, 206, SPREAD, 10)],
    chin: [down, R([252, 280], [224, 192]) + hand(look, 223, 190, [[-9, -26], [-3, -29], [2, -27], [6, -22], [-15, -15]], -16)],
    cheer: [L([100, 236], [92, 188]) + R([260, 236], [268, 188]), hand(look, 92, 186, mirrored(SPREAD).map(([x, y], i) => (i === 4 ? [18, -13] : [x, y])), -8) + hand(look, 268, 186, SPREAD, 8)],
    umbrella: [down + R([264, 274], [250, 232]), grip(look, 246, 226)],
  } satisfies Record<Pose, [string, string]>)[pose];
  const wet = pose === 'umbrella';
  const pole = wet ? inked([[246, 24], [246, 262], [240, 272], [234, 266]], [4, 4, 4, 4], '#ffc94a', 1.6) : '';
  const canopy = wet
    ? `<path d="M66 70C84 6 158-14 228 8c66 6 98 44 104 86-20-14-34-14-48 2-16-18-36-20-54-4-18-20-40-22-58-8-16-20-34-22-50-10-16-14-36-16-56-4z" fill="#e01b3c" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"/><path d="M228 8c66 6 98 44 104 86-20-14-34-14-48 2-6-38-24-70-56-88zM228 8c-32 14-50 42-56 76 16-14 40-12 58 8 4-28 4-60-2-84z" fill="#a30f3a"/>${brush([[84, 58], [112, 26], [156, 8]], [0.5, 6, 0.5], '#ff8a6a')}<path d="M228 8c-32 14-50 42-56 76M228 8c-54 0-90 26-106 66M228 8c6 24 6 56 2 84M228 8c32 18 50 50 56 88" stroke="${INK}" stroke-width="1.800" fill="none"/>`
    : '';
  const head = (body: string) => `<g transform="rotate(${TILT[mood]} 180 176) translate(180 117)">${body}</g>`;
  return `${canopy}${head(hairBack(look))}${torso(look, outfit)}${limbs}${head(face(look, mood) + hairFront(look) + extras(look, shades))}${pole}${held}`;
}
