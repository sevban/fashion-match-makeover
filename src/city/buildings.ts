import { mix } from '../story/ink';
import { signArt, type SignName } from './signs';

/**
 * The buildings of the city, drawn from a corner above. A point on the ground is `a` steps up to the left and `b` up to the right
 * from the corner of the street where the level's number stands, which is 0,0 in every drawing. `z` is height.
 */
const SLOPE = 0.6;
type Dot = [a: number, b: number, z?: number];
const at = (a: number, b: number, z = 0): [number, number] => [b - a, -(a + b) * SLOPE - z];
const n = (v: number) => String(Math.round(v * 10) / 10);
const poly = (fill: string, ...dots: Dot[]) => `<path d="M${dots.map((d) => at(...d).map(n).join(' ')).join('L')}z" fill="${fill}"/>`;
const dark = (c: string, t: number) => mix(c, '#5a1a5a', t);
const light = (c: string, t: number) => mix(c, '#ffffff', t);
const times = (count: number, draw: (i: number) => string) => Array.from({ length: count }, (_, i) => draw(i)).join('');

/** Puts a flat drawing on a wall. Its x runs along the wall from the left and its y is 0 on the ground, less than 0 above it. */
const onLeft = (a: number, b: number, w: number, z: number, art: string) => {
  const [x, y] = at(a + w, b, z);
  return `<g transform="matrix(1 ${SLOPE} 0 1 ${n(x)} ${n(y)})">${art}</g>`;
};
const onRight = (a: number, b: number, z: number, art: string) => {
  const [x, y] = at(a, b, z);
  return `<g transform="matrix(1 -${SLOPE} 0 1 ${n(x)} ${n(y)})">${art}</g>`;
};

/** A box on the ground at a,b, `w` along the left wall and `d` along the right one. */
function box(a: number, b: number, w: number, d: number, z: number, h: number, color: string, left = '', right = '', top = light(color, 0.45)): string {
  return `${poly(color, [a, b, z], [a + w, b, z], [a + w, b, z + h], [a, b, z + h])}${poly(dark(color, 0.17), [a, b, z], [a, b + d, z], [a, b + d, z + h], [a, b, z + h])}${poly(top, [a, b, z + h], [a + w, b, z + h], [a + w, b + d, z + h], [a, b + d, z + h])}${left && onLeft(a, b, w, z, left)}${right && onRight(a, b, z, right)}`;
}

/** A roof with a ridge on a box. The gable is on the right. */
function gable(a: number, b: number, w: number, d: number, z: number, rise: number, roof: string, wall: string): string {
  const mid = b + d / 2;
  return `${poly(dark(wall, 0.17), [a, b, z], [a, b + d, z], [a, mid, z + rise])}${poly(roof, [a - 4, b - 4, z - 3], [a + w + 4, b - 4, z - 3], [a + w + 4, mid, z + rise + 2], [a - 4, mid, z + rise + 2])}${poly(dark(roof, 0.25), [a - 4, mid, z + rise + 2], [a - 4, b + d + 4, z - 3], [a - 4, b + d + 4, z - 7], [a - 4, mid, z + rise - 3], [a - 4, b - 4, z - 7], [a - 4, b - 4, z - 3])}`;
}

/** A round tower, `r` wide on the ground. */
function drum(a: number, b: number, r: number, z: number, h: number, color: string, top = light(color, 0.45)): string {
  const [x, y] = at(a, b, z);
  const flat = r * SLOPE;
  return `<path d="M${n(x - r)} ${n(y)}A${r} ${n(flat)} 0 0 0 ${n(x + r)} ${n(y)}V${n(y - h)}H${n(x - r)}z" fill="${color}"/><path d="M${n(x + r * 0.25)} ${n(y + flat * 0.96)}Q${n(x + r)} ${n(y + flat * 0.7)} ${n(x + r)} ${n(y)}V${n(y - h)}H${n(x + r * 0.25)}z" fill="${dark(color, 0.15)}"/><ellipse cx="${n(x)}" cy="${n(y - h)}" rx="${r}" ry="${n(flat)}" fill="${top}"/>`;
}

const GLASS = '#bfeaff';
const LIT = '#ffe9a8';
const windows = (w: number, h: number, cols: number, rows: number, from = 0) =>
  times(cols * rows, (i) => {
    const [cw, ch] = [w / cols, (h - from - 4) / rows];
    const [c, r] = [i % cols, Math.floor(i / cols)];
    return `<rect x="${n(c * cw + cw * 0.24)}" y="${n(-h + 4 + r * ch + ch * 0.16)}" width="${n(cw * 0.52)}" height="${n(ch * 0.62)}" rx="2" fill="${(i * 7 + rows) % 3 ? GLASS : LIT}"/>`;
  });
const door = (x: number, h: number, color: string) => `<path d="M${x} 0v${-h + 6}q0-6 7-6t7 6V0z" fill="${color}"/><circle cx="${x + 11}" cy="${-h / 2 + 2}" r="1.300" fill="#ffd34d"/>`;
/** A striped awning along the whole of a wall. */
const awning = (w: number, y: number, color: string) => {
  const s = w / 6;
  return `<path d="M0 ${y}h${w}v15H0z" fill="#5a1a5a" opacity=".16"/>${times(6, (i) => `<path d="M${n(i * s)} ${y - 4}h${n(s)}v12a${n(s / 2)} ${n(s / 2)} 0 0 1-${n(s)} 0z" fill="${i % 2 ? '#fff' : color}"/>`)}`;
};
const shopFront = (w: number, color: string, entry: boolean) =>
  `<rect x="5" y="-23" width="${entry ? w - 28 : w - 10}" height="17" rx="2" fill="${LIT}"/><path d="M8-9l9-12h6L14-9z" fill="#fff" opacity=".7"/>${entry ? door(w - 20, 25, dark(color, 0.35)) : ''}${awning(w, -36, color)}`;

const shade = (a: number, b: number, w: number, d: number) => `<g opacity=".16">${poly('#5a1a5a', [a - 5, b - 2], [a + w, b - 2], [a + w, b + d + 14], [a - 5, b + d + 14])}</g>`;
function sign(name: SignName | undefined, a: number, b: number, z: number, size = 0.52): string {
  if (!name) return '';
  const [x, y] = at(a, b, z);
  return `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(size * 38)}" ry="${n(size * 16)}" fill="#5a1a5a" opacity=".2"/><g transform="translate(${n(x)} ${n(y - size * 46)}) scale(${size})">${signArt(name)}</g>`;
}
/** A sign on a post, for places that have no roof to put it on. */
const post = (name: SignName | undefined, a: number, b: number) => {
  if (!name) return '';
  const [x, y] = at(a, b);
  return `<ellipse cx="${n(x)}" cy="${n(y)}" rx="9" ry="4" fill="#5a1a5a" opacity=".18"/><path d="M${n(x)} ${n(y)}v-34" stroke="#a5638f" stroke-width="5" stroke-linecap="round"/><circle cx="${n(x)}" cy="${n(y - 54)}" r="29" fill="#fff"/><circle cx="${n(x)}" cy="${n(y - 54)}" r="25" fill="#ffe3ef"/><g transform="translate(${n(x)} ${n(y - 54)}) scale(.4)">${signArt(name)}</g>`;
};

const tree = (a: number, b: number, size = 1, color = '#5fcf8f') => {
  const [x, y] = at(a, b);
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(size)})"><ellipse rx="15" ry="7" fill="#5a1a5a" opacity=".16"/><path d="M-3 0v-14h6V0z" fill="#a8684a"/><circle cy="-25" r="16" fill="${dark(color, 0.14)}"/><circle cx="-3" cy="-28" r="13" fill="${color}"/><circle cx="-7" cy="-33" r="5" fill="${light(color, 0.4)}"/></g>`;
};
const pine = (a: number, b: number, size = 1) => {
  const [x, y] = at(a, b);
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${size})"><ellipse rx="13" ry="6" fill="#5a1a5a" opacity=".16"/><path d="M-3 0v-9h6V0z" fill="#a8684a"/><path d="M0-50L16-8q-16 7-32 0z" fill="#3aa873"/><path d="M0-50L-16-8q8 4 14 4z" fill="#5fcf8f"/></g>`;
};
const lamp = (a: number, b: number) => {
  const [x, y] = at(a, b);
  return `<g transform="translate(${n(x)} ${n(y)})"><path d="M0 0v-44" stroke="#7d4a86" stroke-width="3.500" stroke-linecap="round"/><circle cy="-49" r="13" fill="#ffe07d" opacity=".35"/><circle cy="-49" r="7" fill="#fff0b0"/></g>`;
};
const bench = (a: number, b: number) => `${box(a, b, 26, 7, 0, 7, '#d98a5a')}${box(a, b + 7, 26, 2, 0, 16, '#e9a06c')}`;
const plot = (fill: string, inset = 0) => poly(fill, [32 + inset, 32 + inset], [148 - inset, 32 + inset], [148 - inset, 148 - inset], [32 + inset, 148 - inset]);
const flowers = (count: number, color: string) =>
  times(count, (i) => {
    const [x, y] = at(42 + ((i * 37) % 98), 42 + ((i * 29) % 98));
    return `<circle cx="${n(x)}" cy="${n(y)}" r="2.600" fill="${i % 3 ? color : '#fff'}"/>`;
  });
const disc = (a: number, b: number, r: number, fill: string) => {
  const [x, y] = at(a, b);
  return `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${r}" ry="${n(r * SLOPE)}" fill="${fill}"/>`;
};

interface Paint {
  /** The colours of the walls and of the trim. */
  wall: string;
  trim: string;
  sign?: SignName;
}

const shopOf = ({ wall, trim, sign: name }: Paint) =>
  `${shade(37, 37, 60, 60)}${box(37, 37, 60, 60, 0, 48, wall, shopFront(60, trim, true), shopFront(60, trim, false))}${box(37, 37, 60, 60, 48, 5, trim, '', '', light(trim, 0.55))}${sign(name, 65, 65, 53, 0.6)}`;

const wheel = (x: number, y: number, r: number) =>
  `<path d="M${x} ${y}l-24 ${r + 14}M${x} ${y}l24 ${r + 14}" stroke="#a45fc0" stroke-width="6" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#ff7ab8" stroke-width="5"/><circle cx="${x}" cy="${y}" r="${r - 8}" fill="none" stroke="#ffc0dc" stroke-width="2.500"/>${times(8, (i) => {
    const [cx, cy] = [x + r * Math.cos((i * Math.PI) / 4 + 0.2), y + r * Math.sin((i * Math.PI) / 4 + 0.2)];
    return `<path d="M${x} ${y}L${n(cx)} ${n(cy)}" stroke="#ffc0dc" stroke-width="2.500"/><path d="M${n(cx - 7)} ${n(cy)}h14v5q0 6-7 6t-7-6z" fill="${['#ffd34d', '#5fc0f0', '#ff5b8d', '#5fcf8f'][i % 4]}"/>`;
  })}<circle cx="${x}" cy="${y}" r="7" fill="#ffd34d"/>`;

const BUILDINGS = {
  shop: shopOf,
  house: ({ wall, trim, sign: name }) =>
    `${shade(37, 37, 60, 56)}${box(37, 37, 60, 56, 0, 36, wall, `${door(8, 25, trim)}<rect x="29" y="-27" width="22" height="16" rx="2" fill="${LIT}"/><path d="M40-27v16" stroke="#fff" stroke-width="2"/>`, `<rect x="16" y="-27" width="24" height="16" rx="2" fill="${GLASS}"/><path d="M28-27v16" stroke="#fff" stroke-width="2"/>`)}${box(78, 72, 9, 9, 48, 24, '#e8a08a')}${gable(37, 37, 60, 56, 36, 28, trim, wall)}${sign(name, 66, 56, 52, 0.52)}`,
  tall: ({ wall, trim, sign: name }) =>
    `${shade(40, 40, 50, 50)}${box(40, 40, 50, 50, 0, 72, wall, `${windows(50, 72, 3, 3, 24)}${door(18, 22, trim)}`, windows(50, 72, 3, 3, 24) + awning(50, -20, trim))}${box(40, 40, 50, 50, 72, 4, trim)}${sign(name, 64, 64, 76, 0.5)}`,
  roof: ({ wall, trim, sign: name }) => {
    const bulbs = (a: number, b: number, c: number, d: number) => {
      const [[x, y], [u, v]] = [at(a, b, 90), at(c, d, 90)];
      return `<path d="M${n(x)} ${n(y)}Q${n((x + u) / 2)} ${n((y + v) / 2 + 12)} ${n(u)} ${n(v)}" stroke="#8a4a86" stroke-width="1.500" fill="none"/>${times(4, (i) => { const t = (i + 0.5) / 4; return `<circle cx="${n(x + (u - x) * t)}" cy="${n(y + (v - y) * t + 24 * t * (1 - t))}" r="2.800" fill="#ffd34d"/>`; })}`;
    };
    const pole = (a: number, b: number) => { const [x, y] = at(a, b, 62); return `<path d="M${n(x)} ${n(y)}v-28" stroke="#8a4a86" stroke-width="2.500"/>`; };
    return `${shade(38, 38, 58, 58)}${box(38, 38, 58, 58, 0, 62, wall, windows(58, 62, 3, 3), windows(58, 62, 3, 3), '#ffd9b8')}${pole(96, 38)}${pole(96, 96)}${pole(38, 96)}${bulbs(96, 38, 96, 96)}${bulbs(96, 96, 38, 96)}${sign(name, 64, 64, 62, 0.42)}${plant(88, 48, 62)}${plant(48, 88, 62)}${pole(38, 38)}${bulbs(96, 38, 38, 38)}${bulbs(38, 38, 38, 96)}${box(38, 38, 58, 58, 58, 4, trim, '', '', 'none')}`;
  },
  hall: ({ wall, trim, sign: name }) => {
    const columns = times(4, (i) => `<path d="M${5 + i * 16} 0v-38h8V0z" fill="#fff"/><path d="M${3 + i * 16}-41h12v5h-12z" fill="#fff"/>`);
    return `${shade(34, 34, 66, 66)}${box(33, 33, 68, 68, 0, 6, '#fff0f6')}${box(38, 38, 58, 58, 6, 42, dark(wall, 0.1), columns + `<path d="M22 0v-22q8-9 16 0V0z" fill="${trim}"/>`.replace('M22', 'M21'), columns)}${box(35, 35, 64, 64, 48, 8, wall)}${box(43, 43, 48, 48, 56, 6, trim)}${sign(name, 66, 66, 62, 0.52)}`;
  },
  stall: ({ trim, sign: name }) => {
    const stand = (a: number, b: number, color: string, top = '') =>
      `${shade(a, b, 40, 34)}${box(a, b, 40, 34, 0, 17, '#e9a873', `<path d="M4-13h32" stroke="#c97f4c" stroke-width="3"/>`)}${times(5, (i) => { const [x, y] = at(a + 6 + i * 7, b + 8, 18); return `<circle cx="${n(x)}" cy="${n(y)}" r="4" fill="${['#ff5b8d', '#ffd34d', '#5fcf8f', '#ff9440', '#a765ff'][i]}"/>`; })}${[[a, b], [a + 40, b], [a, b + 34]].map(([p, q]) => { const [x, y] = at(p, q); return `<path d="M${n(x)} ${n(y)}v-44" stroke="#c97f4c" stroke-width="3"/>`; }).join('')}${box(a - 4, b - 4, 48, 42, 42, 3, color, awning(48, 0, color), awning(42, 0, color), light(color, 0.35))}${top}`;
    return `${stand(88, 86, '#7ccff5')}${stand(40, 40, trim, sign(name, 60, 57, 45, 0.55))}`;
  },
  cart: ({ wall, trim, sign: name }) => {
    const [x, y] = at(58, 56);
    const up = y - 6;
    return `${disc(66, 66, 54, '#fff')}${disc(66, 66, 48, light(wall, 0.4))}${tree(104, 92, 1.1)}${box(48, 46, 42, 26, 8, 24, trim, `<path d="M4-20h34v10H4z" fill="${light(trim, 0.6)}"/>`)}${onLeft(48, 46, 42, 0, '<g fill="#6a3a6a"><circle cx="9" cy="-6" r="7"/><circle cx="33" cy="-6" r="7"/></g><g fill="#fff"><circle cx="9" cy="-6" r="2.500"/><circle cx="33" cy="-6" r="2.500"/></g>')}<path d="M${n(x)} ${n(up - 24)}v-36" stroke="#a5638f" stroke-width="4"/><path d="M${n(x - 40)} ${n(up - 50)}Q${n(x - 34)} ${n(up - 84)} ${n(x)} ${n(up - 84)}T${n(x + 40)} ${n(up - 50)}q-10 7-20 0-10 7-20 0-10 7-20 0-10 7-20 0z" fill="#fff"/><path d="M${n(x - 20)} ${n(up - 50)}Q${n(x - 16)} ${n(up - 84)} ${n(x)} ${n(up - 84)}T${n(x + 20)} ${n(up - 50)}q-10 7-20 0-10 7-20 0z" fill="${trim}"/>${name ? `<g transform="translate(${n(x)} ${n(up - 100)}) scale(.5)">${signArt(name)}</g>` : ''}`;
  },
  park: ({ trim, sign: name }) =>
    `${plot('#a9e5b8')}${poly('#ffe9cf', [32, 82], [148, 82], [148, 98], [32, 98])}${disc(116, 60, 25, '#8fdcf5')}${disc(118, 62, 14, '#c5f0ff')}${tree(134, 122, 1.2)}${tree(108, 136, 1, '#8fdc7a')}${tree(66, 130, 1.1)}${tree(136, 92, 0.9, '#8fdc7a')}${bench(52, 70)}${flowers(9, trim)}${post(name, 46, 50)}${name ? '' : tree(50, 48, 0.9)}`,
  street: ({ wall, trim, sign: name }) =>
    `${poly('#d9c8ea', [32, 32], [148, 32], [148, 148], [32, 148])}${box(96, 50, 44, 44, 0, 62, wall, windows(44, 62, 2, 3), windows(44, 62, 2, 3))}${box(52, 96, 40, 44, 0, 50, trim, windows(40, 50, 2, 2), windows(44, 50, 2, 2))}${lamp(118, 38)}${lamp(76, 76)}${lamp(38, 118)}${name ? post(name, 50, 50) : `${disc(58, 58, 15, '#a9dcf5')}${umbrella(60, 60, '#ff3d7f')}`}`,
  bridge: ({ trim, sign: name }) => {
    const rail = (b: number) => `${poly('#fff', [30, b, 34], [60, b, 44], [90, b, 47], [120, b, 44], [150, b, 34], [150, b, 30], [120, b, 40], [90, b, 43], [60, b, 40], [30, b, 30])}${times(9, (i) => { const [x, y] = at(36 + i * 13.5, b, 16 + 12 * Math.sin((i + 0.5) / 9 * Math.PI)); return `<path d="M${n(x)} ${n(y)}v-17" stroke="#fff" stroke-width="3"/>`; })}`;
    return `${plot('#a9e5b8')}${poly('#7fd0f2', [52, 32], [128, 32], [128, 148], [52, 148])}${times(5, (i) => { const [x, y] = at(64 + (i * 23) % 56, 38 + i * 22); return `<path d="M${n(x - 8)} ${n(y)}h16" stroke="#d5f3ff" stroke-width="3" stroke-linecap="round"/>`; })}${rail(98)}${poly('#f2c7a0', [30, 72, 14], [60, 72, 24], [90, 72, 27], [120, 72, 24], [150, 72, 14], [150, 98, 14], [120, 98, 24], [90, 98, 27], [60, 98, 24], [30, 98, 14])}<path d="M${[[30, 72, 14], [60, 72, 24], [90, 72, 27], [120, 72, 24], [150, 72, 14], [150, 72, 0], [132, 72, 0]].map(([a, b, z]) => at(a, b, z).map(n).join(' ')).join('L')}Q${at(90, 72, 26).map(n).join(' ')} ${at(48, 72, 0).map(n).join(' ')}L${at(30, 72, 0).map(n).join(' ')}z" fill="#e0a57c"/>${rail(72)}${times(6, (i) => { const [x, y] = at(48 + i * 16, 72, 29 + 8 * Math.sin(((i + 1) / 7) * Math.PI)); return `<rect x="${n(x - 4)}" y="${n(y - 4)}" width="8" height="8" rx="2" fill="${['#ffd34d', trim, '#a765ff'][i % 3]}"/>`; })}${name ? `<g transform="translate(0 ${n(at(90, 90, 74)[1])}) scale(.55)">${signArt(name)}</g>` : ''}`;
  },
  golf: ({ trim }) => {
    const [x, y] = at(84, 84);
    const [u, v] = at(44, 66);
    return `${plot('#8fdc9f')}${plot('#a9ecb0', 8)}${disc(56, 62, 20, '#c5f5c0')}${tree(132, 118, 1.1)}${tree(118, 134, 0.9)}<path d="M${n(x - 20)} ${n(y)}Q${n(x)} ${n(y + 13)} ${n(x + 20)} ${n(y)}L${n(x + 13)} ${n(y - 58)}h-26z" fill="#fff4ec"/><path d="M${n(x + 4)} ${n(y + 6)}q10-1 16-6l-7-58h-9z" fill="#ead6e4"/><path d="M${n(x - 17)} ${n(y - 56)}Q${n(x)} ${n(y - 86)} ${n(x + 17)} ${n(y - 56)}z" fill="${trim}"/><path d="M${n(x - 6)} ${n(y + 5)}v-15q6-7 12 0v15z" fill="#a8684a"/><g transform="translate(${n(x)} ${n(y - 58)}) rotate(20)">${times(4, (i) => `<path transform="rotate(${i * 90})" d="M-2 0v-38h12v28z" fill="#fff" stroke="#c98ab4" stroke-width="2"/>`)}<circle r="5" fill="#ffd34d"/></g><path d="M${n(u)} ${n(v)}v-34" stroke="#fff" stroke-width="3"/><path d="M${n(u)} ${n(v - 34)}l18 7-18 7z" fill="#ff3d5f"/><ellipse cx="${n(u)}" cy="${n(v)}" rx="5" ry="3" fill="#3d7a55"/><circle cx="${n(u - 16)}" cy="${n(v + 3)}" r="4" fill="#fff"/>`;
  },
  fair: ({ wall, trim, sign: name }) =>
    `${plot(light(wall, 0.4))}${tree(136, 96, 1)}${tree(96, 136, 1, '#8fdc7a')}${wheel(0, -120, 46)}${box(78, 40, 26, 26, 0, 22, trim, awning(26, -18, trim), awning(26, -18, trim))}${box(40, 78, 26, 26, 0, 22, '#ffd34d', awning(26, -18, '#ff9440'), awning(26, -18, '#ff9440'))}${post(name, 44, 44)}`,
  stage: ({ wall, trim, sign: name }) =>
    `${shade(36, 36, 68, 68)}${box(36, 36, 68, 68, 0, 14, trim, times(5, (i) => `<circle cx="${8 + i * 13}" cy="-7" r="3" fill="#ffd34d"/>`), times(5, (i) => `<circle cx="${8 + i * 13}" cy="-7" r="3" fill="#ffd34d"/>`))}${poly(dark(wall, 0.3), [104, 36, 14], [104, 104, 14], [104, 104, 66], [104, 36, 66])}${poly(dark(wall, 0.12), [104, 104, 14], [36, 104, 14], [36, 104, 66], [104, 104, 66])}${poly('#fff3b0', [104, 52, 62], [104, 62, 62], [62, 78, 14], [82, 46, 14]).replace('/>', ' opacity=".4"/>')}${poly('#ffc0f0', [62, 104, 62], [52, 104, 62], [46, 82, 14], [78, 62, 14]).replace('/>', ' opacity=".45"/>')}${box(96, 30, 14, 14, 14, 26, '#6a3a86', '<circle cx="7" cy="-8" r="5" fill="#c9a2f2"/><circle cx="7" cy="-19" r="4" fill="#c9a2f2"/>')}${box(30, 96, 14, 14, 14, 26, '#6a3a86', '<circle cx="7" cy="-8" r="5" fill="#c9a2f2"/><circle cx="7" cy="-19" r="4" fill="#c9a2f2"/>')}${sign(name, 68, 68, 14, 0.75)}`,
  beach: ({ trim }) => {
    const [x, y] = at(56, 40);
    return `${plot('#ffe6b0')}${poly('#7fd8f2', [92, 32], [148, 32], [148, 148], [32, 148], [32, 122], [70, 112])}<path d="M${at(92, 32).map(n).join(' ')}L${at(70, 112).map(n).join(' ')}L${at(32, 122).map(n).join(' ')}" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="round"/><g transform="translate(${n(at(134, 82)[0])} ${n(at(134, 82)[1])})"><path d="M-16-4h32q-4 11-16 11T-16-4z" fill="#ff5b8d"/><path d="M0-6v-42l22 36z" fill="#fff"/><path d="M-3-10v-32l-15 32z" fill="#ffe07d"/></g>${umbrella(52, 76, trim, 1.3)}${poly('#fff', [62, 44], [90, 44], [90, 54], [62, 54])}${poly('#ff8fb8', [62, 44], [72, 44], [72, 54], [62, 54])}<circle cx="${n(x)}" cy="${n(y)}" r="8" fill="#fff"/><path d="M${n(x)} ${n(y - 8)}a8 8 0 0 1 0 16z" fill="#ff5b5b"/>`;
  },
  hill: ({ sign: name }) =>
    `${plot('#a9e5b8')}<path d="M-14-164Q-8-170-2-164L74-84Q40-62 0-52-40-62-86-88z" fill="#a597dc"/><path d="M-14-164Q-8-170-2-164L74-84Q40-62 0-52l-6-60z" fill="#8a7cc8"/><path d="M-14-164Q-8-170-2-164l22 24-12 8-10-8-10 11-12-9-9 5z" fill="#fff"/>${pine(112, 48, 0.9)}${pine(90, 40, 0.75)}${pine(48, 112, 0.95)}${pine(58, 88, 0.7)}${post(name, 44, 44)}`,
  camp: ({ trim }) => {
    const [x, y] = at(44, 70);
    return `${plot('#9fdcb0')}${pine(132, 100, 1.2)}${pine(108, 124, 1.1)}${pine(138, 66, 1)}${poly(trim, [56, 56], [110, 56], [110, 78, 48], [56, 78, 48])}${poly(dark(trim, 0.25), [56, 56], [56, 102], [56, 78, 48])}${poly('#ffe9a8', [56, 70], [56, 90], [56, 78, 36])}<path d="M${n(x - 11)} ${n(y + 2)}l22-5M${n(x - 11)} ${n(y - 3)}l22 5" stroke="#a8684a" stroke-width="5" stroke-linecap="round"/><path d="M${n(x)} ${n(y - 30)}q16 16 8 26-8 7-16 0-8-10 2-14 0-6 6-12z" fill="#ff8a3a"/><path d="M${n(x)} ${n(y - 16)}q7 8 3 13-3 3-6 0-3-6 3-13z" fill="#ffe07d"/>`;
  },
  glass: ({ trim, sign: name }) => {
    const pane = (w: number) => times(4, (i) => `<path d="M${n((i + 1) * w / 5)} 0v-34" stroke="#fff" stroke-width="2"/>`) + `<path d="M0-17h${w}" stroke="#fff" stroke-width="2"/>`;
    const leaves = (w: number) => times(6, (i) => `<ellipse cx="${n(6 + i * (w - 12) / 5)}" cy="${-6 - (i % 3) * 5}" rx="8" ry="${9 + (i % 2) * 4}" fill="${i % 2 ? '#4fbf7f' : '#7ad79a'}"/>`) + `<circle cx="18" cy="-12" r="3" fill="${trim}"/><circle cx="${w - 14}" cy="-16" r="3" fill="#ffd34d"/>`;
    return `${shade(36, 38, 72, 58)}${box(36, 38, 72, 58, 0, 34, '#c5f2ea', leaves(72) + pane(72), leaves(58) + pane(58))}${gable(36, 38, 72, 58, 34, 26, '#a5e8dd', '#c5f2ea')}${times(5, (i) => { const [[x, y], [u, v]] = [at(36 + i * 18, 34, 31), at(36 + i * 18, 67, 62)]; return `<path d="M${n(x)} ${n(y)}L${n(u)} ${n(v)}" stroke="#fff" stroke-width="2"/>`; })}${sign(name, 70, 60, 50, 0.5)}`;
  },
  dome: ({ wall, trim, sign: name }) => {
    const [x, y] = at(68, 68, 40);
    return `${disc(66, 66, 60, '#5a1a5a').replace('/>', ' opacity=".14"/>')}${drum(68, 68, 46, 0, 8, '#fff0f6')}${drum(68, 68, 38, 8, 32, wall)}<g transform="translate(${n(x)} ${n(y + 24)})">${times(3, (i) => `<rect x="${-26 + i * 20}" y="${-16 + (i === 1 ? 6 : 2)}" width="10" height="14" rx="5" fill="${LIT}"/>`)}</g><path d="M${n(x - 38)} ${n(y)}A38 38 0 0 1 ${n(x + 38)} ${n(y)}A38 ${n(38 * SLOPE)} 0 0 1 ${n(x - 38)} ${n(y)}z" fill="#c9b8f5"/><path d="M${n(x + 8)} ${n(y - 37)}A38 38 0 0 1 ${n(x + 38)} ${n(y)}A38 ${n(38 * SLOPE)} 0 0 1 ${n(x + 8)} ${n(y + 22)}Q${n(x + 26)} ${n(y - 8)} ${n(x + 8)} ${n(y - 37)}z" fill="#a992e6"/><path d="M${n(x - 16)} ${n(y - 34)}Q${n(x - 28)} ${n(y - 10)} ${n(x - 20)} ${n(y + 16)}l12 4Q${n(x - 16)} ${n(y - 8)} ${n(x - 4)} ${n(y - 38)}z" fill="#4a3a86"/><path d="M${n(x - 14)} ${n(y - 10)}l-24-26" stroke="${trim}" stroke-width="13" stroke-linecap="round"/><circle cx="${n(x - 39)}" cy="${n(y - 37)}" r="8" fill="#fff"/>${name ? `<g transform="translate(${n(x + 18)} ${n(y - 44)}) scale(.38)">${signArt(name)}</g>` : ''}`;
  },
  airport: ({ wall, trim, sign: name }) =>
    `${plot('#d9d3ee')}${box(70, 96, 74, 40, 0, 26, wall, windows(74, 26, 6, 1), windows(40, 26, 3, 1))}${drum(54, 112, 9, 0, 58, '#ffffff')}${drum(54, 112, 16, 58, 13, '#8fdcf5', trim)}${times(4, (i) => poly('#fff', [58 + i * 22, 62], [70 + i * 22, 62], [70 + i * 22, 65], [58 + i * 22, 65]))}<g transform="translate(-10 -72) rotate(-6)"><path d="M-34-6q-14 0-16 6t14 8h64q16 0 20-8l8-24H44L34-6z" fill="#fff"/><path d="M-36 8h64q16 0 20-8h-96q2 7 12 8z" fill="${trim}"/><path d="M-6 0l24 24h12L16 0z" fill="#e6d8f0"/><path d="M2-8L16-24h9L16-8z" fill="#e6d8f0"/><g fill="#7fc8f0"><circle cx="-26" cy="-1" r="2.500"/><circle cx="-16" cy="-1" r="2.500"/><circle cx="-6" cy="-1" r="2.500"/><circle cx="22" cy="-1" r="2.500"/></g></g>${name ? `<g transform="translate(-26 -166) scale(.46)">${signArt(name)}</g>` : ''}`,
  balloon: ({ wall, trim, sign: name }) =>
    `${plot('#a9e5b8')}${tree(134, 98, 1)}${tree(100, 134, 0.9, '#8fdc7a')}${flowers(8, trim)}${disc(58, 58, 22, '#5a1a5a').replace('/>', ' opacity=".16"/>')}<path d="M-20-104L-9-76M20-104L9-76" stroke="#a5638f" stroke-width="2"/><path d="M-11-78h22l-3 17H-8z" fill="#c97f4c"/><path d="M-11-78h22v5h-22z" fill="#e9a873"/><path d="M0-198c30 0 44 22 44 44S20-108 12-100h-24C-20-108-44-132-44-154s14-44 44-44z" fill="${trim}"/><path d="M0-198c16 0 24 22 24 44S12-108 6-100H-6C-12-108-24-132-24-154s8-44 24-44z" fill="${light(wall, 0.35)}"/><path d="M0-198c5 0 9 22 9 44S5-108 3-100h-6C-5-108-9-132-9-154s4-44 9-44z" fill="${trim}"/><path d="M-32-172q4-12 14-17" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".8"/>${name ? `<g transform="translate(0 -152) scale(.46)">${signArt(name)}</g>` : ''}`,
  rink: ({ trim, sign: name }) =>
    `${plot('#f4f8ff')}${pine(138, 110, 1)}${pine(112, 138, 1.1)}${disc(74, 74, 70, trim)}<g transform="translate(0 -5)">${disc(74, 74, 70, '#fff')}${disc(74, 74, 62, '#bfe9fb')}</g><path d="M-36-98q20-16 44-6M-10-74q26 6 42-10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>${post(name ?? 'skate', 76, 76)}`,
  field: ({ trim, sign: name }) =>
    `${plot('#a9e5b8')}${times(6, (i) => { const a = 40 + i * 17; return `${poly('#7fcf95', [a, 38], [a + 10, 38], [a + 10, 142], [a, 142])}${times(9, (k) => { const [x, y] = at(a + 5, 43 + k * 11.5); return `<circle cx="${n(x)}" cy="${n(y - 5)}" r="5" fill="${(k + i) % 4 ? trim : light(trim, 0.45)}"/>`; })}`; })}${tree(138, 138, 1.3)}${post(name, 58, 58)}`,
  tower: ({ wall, trim, sign: name }) => {
    const [x, y] = at(84, 84);
    return `${shade(38, 38, 62, 62)}<path d="M${n(x - 17)} ${n(y)}L${n(x)} ${n(y - 96)}L${n(x + 17)} ${n(y)}M${n(x - 14)} ${n(y - 18)}L${n(x + 9)} ${n(y - 46)}M${n(x + 14)} ${n(y - 18)}L${n(x - 9)} ${n(y - 46)}M${n(x - 9)} ${n(y - 46)}h18M${n(x - 5)} ${n(y - 68)}h10" stroke="#e0406f" stroke-width="4" fill="none" stroke-linejoin="round"/><circle cx="${n(x)}" cy="${n(y - 97)}" r="5" fill="#ffd34d"/><path d="M${n(x - 14)} ${n(y - 108)}a18 18 0 0 0 0 22M${n(x + 14)} ${n(y - 108)}a18 18 0 0 1 0 22" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>${box(38, 38, 58, 36, 0, 34, wall, `<rect x="24" y="-26" width="28" height="15" rx="2" fill="${LIT}"/>${door(5, 24, trim)}`, windows(36, 34, 2, 1))}${sign(name, 62, 52, 34, 0.55)}`;
  },
  tram: ({ trim }) =>
    `${plot('#e6dcf2')}${poly('#b79ccb', [32, 58], [148, 58], [148, 61], [32, 61])}${poly('#b79ccb', [32, 78], [148, 78], [148, 81], [32, 81])}${tree(130, 124, 1.1)}${lamp(60, 124)}${box(40, 56, 84, 26, 5, 38, '#ffc93a', `<path d="M0-14h84v8H0z" fill="#fff"/>${times(5, (i) => `<rect x="${5 + i * 15.5}" y="-33" width="12" height="15" rx="2" fill="${GLASS}"/>`)}`, `<rect x="4" y="-33" width="18" height="15" rx="2" fill="${GLASS}"/><circle cx="13" cy="-9" r="3.500" fill="#fff"/>`)}${box(48, 62, 68, 14, 43, 5, '#ffffff')}${onLeft(40, 56, 84, 0, '<g fill="#6a3a6a"><circle cx="18" cy="-4" r="6"/><circle cx="66" cy="-4" r="6"/></g>')}${post('ticket', 40, 40).replace('#ffe3ef', light(trim, 0.7))}`,
  van: ({ wall, trim, sign: name }) =>
    `${plot('#d9d3ee')}${times(4, (i) => poly('#fff', [44 + i * 26, 100], [58 + i * 26, 100], [58 + i * 26, 104], [44 + i * 26, 104]))}${tree(128, 130, 1.1)}${tree(60, 132, 0.9, '#8fdc7a')}${shade(40, 48, 74, 36)}${box(62, 48, 52, 36, 7, 42, light(wall, 0.5), `<path d="M0-12h52v6H0z" fill="${trim}"/><g transform="translate(26 -26) scale(.26)">${name ? signArt(name) : ''}</g>`)}${box(40, 48, 22, 36, 7, 28, trim, `<rect x="4" y="-24" width="13" height="12" rx="2" fill="${GLASS}"/>`, `<rect x="4" y="-25" width="28" height="13" rx="2" fill="${GLASS}"/><circle cx="6" cy="-5" r="3" fill="#ffe07d"/><circle cx="30" cy="-5" r="3" fill="#ffe07d"/>`)}${onLeft(40, 48, 74, 0, '<g fill="#5a2a5a"><circle cx="15" cy="-6" r="8"/><circle cx="60" cy="-6" r="8"/></g><g fill="#fff"><circle cx="15" cy="-6" r="3"/><circle cx="60" cy="-6" r="3"/></g>')}${sign(name, 88, 66, 49, 0.55)}`,
  pagoda: ({ sign: name }) => {
    const floor = (inset: number, z: number, h: number) => {
      const [p, w] = [40 + inset, 56 - inset * 2];
      return `${box(p, p, w, w, z, h, '#ff8a8a', windows(w, h, 3, 1), windows(w, h, 3, 1))}${poly('#7a3a8a', [p - 9, p - 9, z + h - 2], [p + w + 9, p - 9, z + h - 2], [p + w - 4, p + 6, z + h + 11], [p + 6, p + 6, z + h + 11])}${poly('#5f2a72', [p - 9, p - 9, z + h - 2], [p - 9, p + w + 9, z + h - 2], [p + 6, p + w - 4, z + h + 11], [p + 6, p + 6, z + h + 11])}`;
    };
    return `${plot('#a9e5b8')}${tree(134, 96, 1.1, '#ff9fcf')}${tree(96, 134, 1.2, '#ff9fcf')}${floor(0, 0, 24)}${floor(7, 32, 18)}${floor(14, 58, 14)}${name ? sign(name, 66, 66, 84, 0.4) : `<path d="M0 ${n(at(68, 68, 82)[1])}v-20" stroke="#ffc21f" stroke-width="5" stroke-linecap="round"/>`}${lamp(38, 60)}`;
  },
  pyramid: () => {
    const palm = (a: number, b: number) => { const [x, y] = at(a, b); return `<path d="M${n(x)} ${n(y)}q-4-16 2-32" stroke="#b9784a" stroke-width="5" fill="none"/><g transform="translate(${n(x + 2)} ${n(y - 32)})" fill="#4fbf7f">${times(5, (i) => `<path transform="rotate(${-80 + i * 40})" d="M0 0q-7-14 0-26 7 12 0 26z"/>`)}</g>`; };
    return `${plot('#ffe0a0')}${poly('#ffd07a', [76, 64], [140, 64], [108, 96, 78])}${poly('#e0a34f', [76, 64], [76, 128], [108, 96, 78])}${poly('#ffdc90', [44, 44], [84, 44], [64, 64, 48])}${poly('#eab05c', [44, 44], [44, 84], [64, 64, 48])}${palm(110, 42)}${palm(42, 112)}`;
  },
} satisfies Record<string, (paint: Paint) => string>;

export type Kind = keyof typeof BUILDINGS;

function umbrella(a: number, b: number, color: string, size = 1.1) {
  const [x, y] = at(a, b);
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${size})"><path d="M0 0v-32" stroke="#a5638f" stroke-width="3"/><path d="M-24-28Q0-58 24-28q-6 5-12 0-6 5-12 0-6 5-12 0-6 5-12 0z" fill="${color}"/><path d="M-12-28Q-8-44 0-43q8-1 12 15-6 5-12 0-6 5-12 0z" fill="#fff"/></g>`;
}
function plant(a: number, b: number, z: number) {
  const [x, y] = at(a, b, z);
  return `<g transform="translate(${n(x)} ${n(y)})"><circle cy="-9" r="7" fill="#5fcf8f"/><path d="M-5-4H5L4 3h-8z" fill="#e8784a"/></g>`;
}

const PAINTS: [wall: string, trim: string][] = [
  ['#ffb3cf', '#e8387a'], ['#ffd59a', '#f0702e'], ['#bfe6ff', '#3f8fe0'], ['#d8c4ff', '#8a4fe0'], ['#bff0d4', '#23a06b'], ['#fff0c4', '#e0284f'], ['#ffc9b8', '#b8386a'],
];

/** The size of a drawing of a place, and where its corner of the street is in it. */
export const SHEET = { width: 280, height: 216, x: 140, y: 212 };

/** A place without colour, for one the player hasn't been to. */
const pale = (svg: string) => svg.replace(/#([0-9a-f]{6}|[0-9a-f]{3})\b/g, (c) => {
  const full = c.length === 4 ? `#${[...c.slice(1)].map((d) => d + d).join('')}` : c;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16));
  const grey = Math.round(r * 0.3 + g * 0.59 + b * 0.11).toString(16).padStart(2, '0');
  return mix(mix(full, `#${grey}${grey}${grey}`, 0.7), '#ffe6f3', 0.55);
});

const svg = (width: number, height: number, box: string, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${box}">${body}</svg>`)}`;

/** The address of the drawing of a place. `seed` picks its colours, and the trees at its sides. */
export function placeUrl(kind: Kind, name: SignName | undefined, seed: number, visited: boolean): string {
  const [wall, trim] = PAINTS[(seed * 3 + Math.floor(seed / 7)) % PAINTS.length];
  const draw: (paint: Paint) => string = BUILDINGS[kind];
  const alone = ['shop', 'house', 'tall', 'roof', 'hall', 'stage', 'glass', 'dome', 'tower', 'stall'].includes(kind);
  const green = seed % 2 ? '#8fdc7a' : '#5fcf8f';
  const behind = alone ? tree(134, 66, 1.2, green) + tree(66, 134, 1.1, green) : '';
  const before = alone ? tree(112, 36, 0.8, green) + (seed % 3 ? lamp(34, 108) : tree(36, 114, 0.8, green)) : '';
  const art = behind + draw({ wall, trim, sign: name }) + before;
  return svg(SHEET.width * 2, SHEET.height * 2, `${-SHEET.x} ${-SHEET.y} ${SHEET.width} ${SHEET.height}`, visited ? art : pale(art));
}

/** A park for the blocks by the sign of a district, where there is no level. */
export const parkUrl = () => svg(SHEET.width * 2, SHEET.height * 2, `${-SHEET.x} ${-SHEET.y} ${SHEET.width} ${SHEET.height}`, BUILDINGS.park({ wall: PAINTS[0][0], trim: PAINTS[0][1] }));

/** The streets repeat every two levels, so one small picture covers a district of any size. */
export const TILE = { width: 360, height: 216 };
/** The streets cross at the corners where the levels stand: 90 across and 54 up in the tile, and 270 across and 162 up. */
export function streetsUrl(lawn: string): string {
  const { width: w, height: h } = TILE;
  const all = times(7, (k) => `M-60 ${162 - 150 * SLOPE + (k - 3) * h}l480 ${480 * SLOPE}M-60 ${162 + 150 * SLOPE + (k - 3) * h}l480-${480 * SLOPE}`);
  const wide = (color: string, width: number, more = '') => `<path d="${all}" stroke="${color}" stroke-width="${width}" fill="none" ${more}/>`;
  return svg(w, h, `0 0 ${w} ${h}`, `<path d="M0 0h${w}v${h}H0z" fill="${lawn}"/>${wide(dark(lawn, 0.12), 50)}${wide('#fff3f8', 46)}${wide('#dcc3e6', 30)}`);
}
/** The way from level to level, drawn over the streets. */
export const ROUTE_URL = svg(TILE.width, TILE.height, `0 0 ${TILE.width} ${TILE.height}`, `<path d="M90 162L270 54 90-54M90 162L270 270" stroke="#ff5fa2" stroke-width="22" fill="none" stroke-linejoin="round"/><path d="M90 162L270 54 90-54M90 162L270 270" stroke="#fff" stroke-width="4" stroke-dasharray="9 9" fill="none" stroke-linecap="round"/>`);
/** Homes for the blocks beside the route, which show on a wide screen. This picture is two tiles high. */
export const homesUrl = (): string => {
  const [w, h] = [TILE.width, TILE.height * 2];
  const paint = (i: number): Paint => ({ wall: PAINTS[i][0], trim: PAINTS[i][1] });
  const sides = tree(134, 66, 1.2) + tree(66, 134, 1.1, '#8fdc7a');
  const blocks: [x: number, y: number, art: string][] = [
    [270, 54, sides + BUILDINGS.tall(paint(4)) + lamp(34, 108)],
    [90, 162, sides + BUILDINGS.house(paint(2)) + tree(112, 36, 0.8)],
    [270, 270, sides + BUILDINGS.shop(paint(1))],
    [90, 378, sides + BUILDINGS.house(paint(6)) + lamp(108, 34)],
  ];
  // What sticks out at one edge comes back in at the other. From the back to the front.
  const all = blocks.flatMap(([x, y, art]) => [-w, 0, w].flatMap((dx) => [0, h].map((dy) => ({ x: x + dx, y: y + dy, art })))).sort((a, b) => a.y - b.y);
  return svg(w, h, `0 0 ${w} ${h}`, all.map(({ x, y, art }) => `<g transform="translate(${x} ${y})">${art}</g>`).join(''));
};
/** A bank of clouds where one district ends and the next begins. */
export const CLOUDS_URL = svg(360, 90, '0 0 360 90', `<g fill="#ffd3e8">${times(9, (i) => `<circle cx="${i * 45}" cy="${48 + (i % 2) * 10}" r="${26 + (i % 4) * 4}"/>`)}</g><g fill="#fff">${times(9, (i) => `<circle cx="${i * 45}" cy="${44 + (i % 2) * 8}" r="${20 + (i % 4) * 5}"/>`)}</g>`);
export const LAWNS = ['#ffc4dd', '#c9efd3', '#ffdcb8', '#dccfff', '#c4e8fb'];
