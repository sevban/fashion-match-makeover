/**
 * Draws a character from the waist up, on the 360x300 sheet the story pictures use.
 * Everyone shares one body and face, and a Look says how each one differs.
 */

export type Hair = 'long' | 'waves' | 'bob' | 'bun' | 'ponytail' | 'curls' | 'braid' | 'pixie' | 'afro' | 'braids' | 'headscarf';
export type Fringe = 'middle' | 'side' | 'bangs';
export type Cut = 'tee' | 'sweater' | 'shirt' | 'jacket' | 'dress' | 'apron' | 'dungarees';
export type Extra = 'glasses' | 'freckles' | 'hoops' | 'studs' | 'flower' | 'headband' | 'beret' | 'headphones';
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

/** Mix two #rrggbb colours. */
export function mix(a: string, b: string, t: number): string {
  const channel = (i: number) => {
    const [x, y] = [a, b].map((c) => parseInt(c.slice(i, i + 2), 16));
    return Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
  };
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}
const dark = (c: string, t = 0.22) => mix(c, '#3a0a35', t);
const light = (c: string, t = 0.25) => mix(c, '#ffffff', t);

const mirror = (body: string) => `<g transform="translate(360 0) scale(-1 1)">${body}</g>`;
const both = (body: string) => body + mirror(body);

/** The scalp every style starts from: it covers the crown and leaves the face clear. */
const FRINGES: Record<Fringe, string> = {
  middle: 'M180 82C176 104 158 112 145 134 138 120 134 66 180 66 226 66 222 120 215 134 202 112 184 104 180 82z',
  side: 'M200 80C190 104 162 108 146 130 136 118 134 64 182 65 228 66 222 118 214 132 212 112 206 98 200 80z',
  bangs: 'M145 136C134 112 138 65 180 65s46 47 35 71c-1-9-3-16-6-22-18 4-40 4-58 0-3 6-5 13-6 22z',
};

function hairBack(look: Look): string {
  const c = dark(look.hairColor, 0.18);
  const h = look.hairColor;
  switch (look.hair) {
    case 'long':
      return `<path d="M180 62c-40 0-52 32-50 66 2 40-6 72-16 108 18 14 44 12 56 4h20c12 8 38 10 56-4-10-36-18-68-16-108 2-34-10-66-50-66z" fill="${c}"/>`;
    case 'waves':
      return `<path d="M180 61c-44 0-54 34-52 60 1 14-12 18-10 34 2 14 6 16 0 30-5 14 4 34 22 36 14 1 24-6 30-10h20c6 4 16 11 30 10 18-2 27-22 22-36-6-14-2-16 0-30 2-16-11-20-10-34 2-26-8-60-52-60z" fill="${c}"/>`;
    case 'bob':
      return `<path d="M180 62c-42 0-53 30-50 62 1 20-4 32-3 46 14 8 32 6 42-2h22c10 8 28 10 42 2 1-14-4-26-3-46 3-32-8-62-50-62z" fill="${c}"/>`;
    case 'bun':
      return `<circle cx="180" cy="54" r="21" fill="${h}"/><path d="M166 50c4-12 20-16 29-6M168 60c8 6 18 6 25-1" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M180 64c-38 0-46 30-42 60 2 14 8 22 14 28h56c6-6 12-14 14-28 4-30-4-60-42-60z" fill="${c}"/>`;
    case 'ponytail':
      return `<path d="M204 70c36-16 60 10 56 48-3 30 8 48-4 76-14-6-24-22-26-46-2-28-8-52-26-62z" fill="${c}"/><path d="M214 72c26-6 40 16 38 46-2 22 4 36 2 54-10-12-14-26-16-44-2-24-8-42-24-50z" fill="${h}"/><path d="M180 64c-38 0-46 30-42 60 2 14 8 22 14 28h56c6-6 12-14 14-28 4-30-4-60-42-60z" fill="${c}"/>`;
    case 'curls': {
      const blobs = [[142, 88], [160, 70], [184, 63], [207, 72], [221, 92], [130, 112], [231, 116], [124, 138], [237, 142], [122, 164], [239, 168], [130, 188], [231, 192], [148, 200], [213, 202]];
      return `<path d="M134 100h92v96h-92z" fill="${c}"/>${blobs.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${18 + (i % 3) * 2}" fill="${i % 2 ? c : dark(h, 0.1)}"/>`).join('')}`;
    }
    case 'afro':
      return `<path d="M180 32c-26-6-46 8-54 22-20 10-28 34-22 52-6 24 8 46 28 52h96c20-6 34-28 28-52 6-18-2-42-22-52-8-14-28-28-54-22z" fill="${c}"/><path d="M180 40c-24-4-40 6-48 22-16 8-22 28-16 44" stroke="${light(h, 0.12)}" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="3 11"/>`;
    case 'braids':
      return `<path d="M180 62c-40 0-50 32-48 62l-6 60h108l-6-60c2-30-8-62-48-62z" fill="${c}"/>${[-54, -45, -36, 36, 45, 54].map((x) => `<path d="M${180 + x * 0.85} 112Q${180 + x * 1.12} 170 ${180 + x * 1.05} ${246 - Math.abs(x) * 0.3}" stroke="${c}" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M${180 + x * 0.85} 112Q${180 + x * 1.12} 170 ${180 + x * 1.05} ${246 - Math.abs(x) * 0.3}" stroke="${light(h, 0.16)}" stroke-width="7" stroke-dasharray="6 3" fill="none"/>`).join('')}`;
    case 'pixie':
      return `<path d="M180 62c-40 0-48 30-44 58 1 14 6 22 10 28h68c4-6 9-14 10-28 4-28-4-58-44-58z" fill="${c}"/>`;
    case 'braid':
      return `<path d="M180 62c-40 0-48 30-45 62 1 16 8 28 14 34h62c6-6 13-18 14-34 3-32-5-62-45-62z" fill="${c}"/>`;
    case 'headscarf':
      return `<path d="M180 58c-44 0-54 34-50 70 3 32-6 52-14 72 20 18 108 18 128 0-8-20-17-40-14-72 4-36-6-70-50-70z" fill="${c}"/>`;
  }
}

function hairFront(look: Look): string {
  const h = look.hairColor;
  const shine = light(h, 0.22);
  if (look.hair === 'headscarf') {
    return `<path fill-rule="evenodd" d="M180 62c-42 0-50 34-46 66 3 26 8 40 16 50 14 12 46 12 60 0 8-10 13-24 16-50 4-32-4-66-46-66zM180 86c26 0 34 16 33 34-1 22-15 44-33 46-18-2-32-24-33-46-1-18 7-34 33-34z" fill="${h}"/>
      <path d="M140 168c18 22 62 22 80 0 8 10 14 22 16 34-24 18-88 18-112 0 2-12 8-24 16-34z" fill="${h}"/><path d="M146 186c22 16 50 14 76-4M150 84c8-10 22-14 34-13" stroke="${shine}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  }
  let extra = '';
  if (look.hair === 'long' || look.hair === 'waves') {
    // A lock in front of each shoulder.
    extra = both(`<path d="M146 122c-12 18-10 44-14 66-2 14-6 26-12 38 14 2 24-8 27-24 4-24 2-52-1-80z" fill="${h}"/><path d="M139 146c-3 20-3 38-8 58" stroke="${shine}" stroke-width="3" fill="none" stroke-linecap="round"/>`);
  } else if (look.hair === 'bob') {
    extra = both(`<path d="M147 116c-12 14-17 34-16 54 8 2 16 0 21-6-5-14-7-30-5-48z" fill="${h}"/>`);
  } else if (look.hair === 'braid') {
    extra = [0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx="${221 + Math.sin(i / 2) * 5}" cy="${160 + i * 15}" rx="${12 - i * 0.7}" ry="10" transform="rotate(${i % 2 ? 28 : -28} 221 ${160 + i * 15})" fill="${i % 2 ? h : light(h, 0.1)}"/>`).join('') + `<path d="M218 243h12l2 16q-8 6-16 0z" fill="${h}"/><path d="M217 240h14" stroke="#ff5b8d" stroke-width="6" stroke-linecap="round"/>`;
  } else if (look.hair === 'bun' || look.hair === 'ponytail') {
    extra = both(`<path d="M147 118c-7 12-6 26-2 40 3-12 5-24 6-36z" fill="${h}"/>`);
  } else if (look.hair === 'pixie') {
    extra = both(`<path d="M145 108c-8 14-7 28-1 40 5-8 7-20 6-34z" fill="${h}"/>`);
  } else if (look.hair === 'curls') {
    extra = [[146, 98], [158, 84], [175, 77], [194, 79], [208, 90], [216, 104]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 12 : 13}" fill="${i % 2 ? h : light(h, 0.07)}"/>`).join('');
    return extra;
  } else if (look.hair === 'afro') {
    return `<path d="M144 118c0-14 6-26 16-31 14-6 28-5 40 0 10 5 16 17 16 31 10-20 4-50-36-52-40 2-46 32-36 52z" fill="${h}"/>`;
  }
  return `${extra}<path d="${FRINGES[look.fringe]}" fill="${h}"/><path d="M150 96c5-12 14-19 26-21" stroke="${shine}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
}

function face(look: Look, mood: Mood): string {
  const { skin } = look;
  const shade = mix(skin, '#b03a4a', 0.28);
  const line = mix(look.hairColor, '#2a0d22', 0.7);
  const brow = look.hair === 'headscarf' ? '#4a2c22' : mix(look.hairColor, '#2a0d22', 0.45);
  const look2 = mood === 'shy' ? 2.2 : 0;
  const open = (x: number, side: number) =>
    `<path d="M${x - 10} 124c3-9 15-11 20-1-3 8-16 10-20 1z" fill="#fff"/><circle cx="${x + look2}" cy="122.500" r="6" fill="${look.eyes}"/><circle cx="${x + look2}" cy="122.500" r="3" fill="#24101f"/><circle cx="${x + look2 + 2.2}" cy="120" r="1.900" fill="#fff"/>
     <path d="M${x - 10.5} 124c3-10 16-12 21-1" stroke="${line}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M${x + side * 10} ${side < 0 ? 123.500 : 122.500}l${side * 4}-4" stroke="${line}" stroke-width="2.600" stroke-linecap="round"/>`;
  const happy = (x: number) => `<path d="M${x - 9} 125c4-9 14-9 18 0" stroke="${line}" stroke-width="3.400" fill="none" stroke-linecap="round"/>`;
  const calm = (x: number, side: number) => `<path d="M${x - 9} 121c4 7 14 7 18 0" stroke="${line}" stroke-width="3.200" fill="none" stroke-linecap="round"/><path d="M${x + side * 8} 123l${side * 4} 2" stroke="${line}" stroke-width="2.400" stroke-linecap="round"/>`;
  const eyes = {
    smile: open(163, -1) + open(197, 1),
    soft: open(163, -1) + open(197, 1),
    shy: open(163, -1) + open(197, 1),
    wow: open(163, -1) + open(197, 1),
    laugh: happy(163) + happy(197),
    wink: open(163, -1) + happy(197),
    dreamy: calm(163, -1) + calm(197, 1),
  }[mood];
  const lip = look.lips;
  const mouth = {
    smile: `<path d="M168 145q12 4 24 0-3 11-12 11t-12-11z" fill="#8c1c38"/><path d="M170 146q10 3 20 0-1 4-10 4t-10-4z" fill="#fff"/><path d="M167.500 145q12.500 4 25 0" stroke="${lip}" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M174 156q6 2 12 0" stroke="${lip}" stroke-width="2.600" fill="none" stroke-linecap="round"/>`,
    laugh: `<path d="M165 143q15 4 30 0-2 17-15 17t-15-17z" fill="#8c1c38"/><path d="M167 144q13 3 26 0-1 6-13 6t-13-6z" fill="#fff"/><path d="M173 156q7-5 14 0-3 4-7 4t-7-4z" fill="#ff7f97"/><path d="M164.500 143q15.500 4 31 0" stroke="${lip}" stroke-width="2.600" fill="none" stroke-linecap="round"/>`,
    soft: `<path d="M170 148c4-3 7-3 10-1 3-2 6-2 10 1-5 7-15 7-20 0z" fill="${lip}"/><path d="M168 147q12 5 24 0" stroke="${dark(lip, 0.35)}" stroke-width="1.800" fill="none" stroke-linecap="round"/>`,
    shy: `<path d="M173 149c3-2 5-2 7-1 2-1 4-1 7 1-4 5-10 5-14 0z" fill="${lip}"/><path d="M171 148q9 5 18 0" stroke="${dark(lip, 0.35)}" stroke-width="1.800" fill="none" stroke-linecap="round"/>`,
    wow: `<ellipse cx="180" cy="150" rx="6" ry="7" fill="#8c1c38" stroke="${lip}" stroke-width="2.600"/>`,
    wink: `<path d="M168 146q12 6 25-1-3 11-12 11t-13-10z" fill="#8c1c38"/><path d="M170 147.500q11 3 21-1-1 4-10 4t-11-3z" fill="#fff"/><path d="M167 145.500q13 6 26-1" stroke="${lip}" stroke-width="2.600" fill="none" stroke-linecap="round"/>`,
    dreamy: `<path d="M170 148c4-3 7-3 10-1 3-2 6-2 10 1-5 7-15 7-20 0z" fill="${lip}"/><path d="M168 147q12 5 24 0" stroke="${dark(lip, 0.35)}" stroke-width="1.800" fill="none" stroke-linecap="round"/>`,
  }[mood];
  const lift = mood === 'wow' ? -4 : mood === 'laugh' ? -2 : 0;
  const blush = mood === 'shy' || mood === 'dreamy' ? 0.6 : 0.34;
  const freckles = look.extras.includes('freckles')
    ? [[156, 136], [161, 139], [166, 135], [194, 135], [199, 139], [204, 136], [176, 133], [184, 133]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.200" fill="${mix(skin, '#8a3d1c', 0.55)}"/>`).join('')
    : '';
  return `<path d="M145 108c0-34 70-34 70 0 1 25-7 42-22 53q-13 9-26 0c-15-11-23-28-22-53z" fill="${skin}"/>
    <ellipse cx="156" cy="138" rx="9" ry="5.500" fill="#ff5b7d" opacity="${blush}"/><ellipse cx="204" cy="138" rx="9" ry="5.500" fill="#ff5b7d" opacity="${blush}"/>${freckles}
    ${eyes}<g stroke="${brow}" stroke-width="3" fill="none" stroke-linecap="round"><path d="M153 ${110 + lift}q9-6 19-2"/><path d="M207 ${110 + lift}q-9-6-19-2"/></g>
    <path d="M179 131q-3 6 2 7" stroke="${shade}" stroke-width="2.200" fill="none" stroke-linecap="round"/>${mouth}`;
}

function extras(look: Look): string {
  const has = (e: Extra) => look.extras.includes(e);
  let out = '';
  if (has('glasses')) out += '<g fill="#fff" fill-opacity=".16" stroke="#3a1530" stroke-width="2.600"><circle cx="163" cy="123" r="13.500"/><circle cx="197" cy="123" r="13.500"/></g><path d="M176.500 121q3.500-3 7 0M149.500 120l-5-2M210.500 120l5-2" stroke="#3a1530" stroke-width="2.600" fill="none"/>';
  if (has('hoops')) out += '<g fill="none" stroke="#ffc933" stroke-width="2.600"><circle cx="146" cy="151" r="7"/><circle cx="214" cy="151" r="7"/></g>';
  if (has('studs')) out += '<g fill="#ffe9a8" stroke="#d18a06"><circle cx="146.500" cy="142" r="3"/><circle cx="213.500" cy="142" r="3"/></g>';
  if (has('flower')) out += `<g transform="translate(215 98)">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="6" ry="8.500" cy="-8" transform="rotate(${a})" fill="#fff"/>`).join('')}<circle r="5" fill="#ffc933"/></g>`;
  if (has('headband')) out += '<path d="M141 101c6-34 72-34 78 0" stroke="#ff5b8d" stroke-width="9" fill="none" stroke-linecap="round"/>';
  if (has('beret')) out += '<path d="M134 88c-8-24 22-42 54-38 30 3 46 20 36 38-28-12-62-12-90 0z" fill="#d1264d"/><path d="M182 50l4-9" stroke="#d1264d" stroke-width="5" stroke-linecap="round"/><path d="M137 87c26-11 58-11 84 0" stroke="#9e1638" stroke-width="5" fill="none" stroke-linecap="round"/>';
  if (has('headphones')) out += '<path d="M139 124c-6-80 88-80 82 0" stroke="#33203a" stroke-width="7" fill="none"/><rect x="131" y="112" width="15" height="28" rx="7" fill="#2f9bff"/><rect x="214" y="112" width="15" height="28" rx="7" fill="#2f9bff"/>';
  return out;
}

const BODY = 'M118 306c4-30 2-46 2-66 0-24 10-34 30-40 10-3 16-6 17-14h26c1 8 7 11 17 14 20 6 30 16 30 40 0 20-2 36 2 66z';

function torso(look: Look, { cut, color, second }: Outfit): string {
  const c = color;
  const d = dark(c);
  const { skin } = look;
  const neckShade = mix(skin, '#a03048', 0.25);
  const neck = `<path d="M167 150h26v44q-13 14-26 0z" fill="${skin}"/><path d="M167 162q13 12 26 0v8q-13 14-26 2z" fill="${neckShade}"/>`;
  const folds = `<path d="M136 236c2 22 1 40-3 66M224 236c-2 22-1 40 3 66" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const scoop = `<path d="M152 199c4 22 52 22 56 0l-15-9h-26z" fill="${skin}"/><path d="M151 199c4 24 54 24 58 0" stroke="${d}" stroke-width="3.500" fill="none"/>`;
  const base = `<path d="${BODY}" fill="${c}"/>${folds}`;
  switch (cut) {
    case 'tee':
      return `${base}${scoop}${neck}`;
    case 'sweater':
      return `${base}${neck}<path d="M163 178q17 10 34 0l3 20q-20 12-40 0z" fill="${light(c, 0.12)}" stroke="${d}" stroke-width="2"/><path d="M170 184v16M180 186v17M190 184v16" stroke="${d}" stroke-width="1.800"/><path d="M124 262h112M124 274h112" stroke="${second}" stroke-width="5"/>`;
    case 'shirt':
      return `${base}<path d="M166 190l14 28 14-28z" fill="${skin}"/>${neck}<path d="M164 186l-10 14 16 16 10-14zM196 186l10 14-16 16-10-14z" fill="${light(c, 0.3)}" stroke="${d}" stroke-width="2" stroke-linejoin="round"/><path d="M180 216v90" stroke="${d}" stroke-width="2"/><g fill="${second}"><circle cx="184" cy="232" r="2.600"/><circle cx="184" cy="254" r="2.600"/><circle cx="184" cy="276" r="2.600"/></g>`;
    case 'jacket':
      return `<path d="${BODY}" fill="${second}"/><path d="M156 199c4 16 44 16 48 0l-11-9h-26z" fill="${skin}"/>${neck}
        <path d="M118 306c4-30 2-46 2-66 0-24 10-34 30-40l8-3c2 30 8 60 6 109zM242 306c-4-30-2-46-2-66 0-24-10-34-30-40l-8-3c-2 30-8 60-6 109z" fill="${c}"/>
        <path d="M156 196c-10 8-16 18-18 30l12 2-4 8 18 26c0-24-4-46-8-66zM204 196c10 8 16 18 18 30l-12 2 4 8-18 26c0-24 4-46 8-66z" fill="${light(c, 0.14)}" stroke="${d}" stroke-width="2" stroke-linejoin="round"/>`;
    case 'dress':
      return `${base}<path d="M148 200c8 24 24 28 32 28s24-4 32-28l-19-10h-26z" fill="${skin}"/><path d="M147 200c8 26 25 30 33 30s25-4 33-30" stroke="${second}" stroke-width="4" fill="none"/>${neck}<path d="M164 189c4 20 28 20 32 0" stroke="#ffc933" stroke-width="2" fill="none"/><path d="M180 211l-4-4c-3-4 3-6 4-2 1-4 7-2 4 2z" fill="#ffc933"/><path d="M121 282q59 14 118 0" stroke="${second}" stroke-width="7" fill="none"/>`;
    case 'apron':
      return `${base}${scoop}${neck}<path d="M152 204l-4 28M208 204l4 28" stroke="${second}" stroke-width="7"/><path d="M144 230q36 10 72 0l8 76h-88z" fill="${second}"/><path d="M144 230q36 10 72 0" stroke="${dark(second)}" stroke-width="3" fill="none"/><path d="M180 274c-22-14-14-26-6-24 4 1 6 4 6 6 0-2 2-5 6-6 8-2 16 10-6 24z" fill="${c}"/>`;
    case 'dungarees':
      return `${base}<path d="M160 199c4 12 36 12 40 0l-7-9h-26z" fill="${skin}"/>${neck}<path d="M146 200l4 42M214 200l-4 42" stroke="${second}" stroke-width="10"/><path d="M142 238h76l8 68h-92z" fill="${second}"/><path d="M162 256h36v20q-18 10-36 0z" fill="none" stroke="${dark(second)}" stroke-width="2.500"/><g fill="#ffc933"><circle cx="150" cy="242" r="4.500"/><circle cx="210" cy="242" r="4.500"/></g>`;
  }
}

type Point = [number, number];
/** One arm: shoulder, elbow, hand, and which way the fingers lead. */
function arm(look: Look, { cut, color }: Outfit, [ex, ey]: Point, [hx, hy]: Point, left: boolean): string {
  const [sx, sy] = [left ? 132 : 228, 222];
  const long = cut === 'sweater' || cut === 'shirt' || cut === 'jacket';
  const d = dark(color, 0.2);
  const [px, py] = long ? [ex + (hx - ex) * 0.8, ey + (hy - ey) * 0.8] : [sx + (ex - sx) * 0.5, sy + (ey - sy) * 0.5];
  const sleeve = long ? `M${sx} ${sy}L${ex} ${ey}L${px} ${py}` : `M${sx} ${sy}L${px} ${py}`;
  const limb = (path: string, c: string, w: number) => `<path d="${path}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const whole = `M${sx} ${sy}L${ex} ${ey}L${hx} ${hy}`;
  return `${limb(whole, mix(look.skin, '#a03048', 0.3), 18)}${limb(whole, look.skin, 15)}${limb(sleeve, d, long ? 25 : 27)}${limb(sleeve, light(color, 0.06), long ? 21 : 23)}<circle cx="${hx}" cy="${hy}" r="10" fill="${look.skin}"/>`;
}

const fingers = (look: Look, x: number, y: number) =>
  `<g stroke="${mix(look.skin, '#a03048', 0.3)}" stroke-width="1.500" fill="${look.skin}">${[-9, -3, 3, 9].map((d) => `<rect x="${x - 9}" y="${y + d - 3.500}" width="18" height="7" rx="3.500"/>`).join('')}</g>`;

/** How far the head leans, in degrees. */
const TILT: Record<Mood, number> = { smile: 0, laugh: -4, soft: 3, shy: 5, wow: 0, wink: -5, dreamy: 5 };

/** `prop` is drawn 100 units wide around 0,0 and goes in the hands. */
export function figure(look: Look, outfit: Outfit, mood: Mood, pose: Pose, prop = ''): string {
  const L = (elbow: Point, hand: Point) => arm(look, outfit, elbow, hand, true);
  const R = (elbow: Point, hand: Point) => arm(look, outfit, elbow, hand, false);
  const item = (x: number, y: number, size: number) => `<g transform="translate(${x} ${y}) scale(${size / 100})">${prop}</g>`;
  const arms = {
    rest: L([114, 274], [118, 330]) + R([246, 274], [242, 330]),
    hold: L([112, 278], [146, 266]) + R([248, 278], [214, 266]) + item(180, 252, 64) + fingers(look, 151, 262) + fingers(look, 209, 262),
    show: L([114, 274], [118, 330]) + R([264, 266], [272, 212]) + item(276, 184, 60) + fingers(look, 272, 212),
    wave: L([114, 274], [118, 330]) + R([266, 256], [274, 196]) + `<g stroke="${look.skin}" stroke-width="6" stroke-linecap="round"><path d="M268 192l-5-15M273 189l-1-17M278 190l4-16M281 194l9-11M266 200l-9-4"/></g>`,
    chin: L([114, 274], [118, 330]) + R([244, 282], [209, 168]) + `<g stroke="${look.skin}" stroke-width="6" stroke-linecap="round"><path d="M207 164l5-12M211 166l7-9"/></g>`,
    cheer: L([94, 236], [88, 176]) + R([266, 236], [272, 176]) + `<g stroke="${look.skin}" stroke-width="6" stroke-linecap="round"><path d="M85 172l-5-14M89 170v-16M93 173l6-13M267 173l-6-13M271 170v-16M275 172l5-14"/></g>`,
    umbrella: L([114, 274], [118, 330]) + R([262, 276], [246, 226]) + fingers(look, 246, 224),
  }[pose];
  const pole = pose === 'umbrella' ? '<path d="M246 262V26" stroke="#5a2410" stroke-width="5" stroke-linecap="round"/><path d="M246 262q0 12-11 10" stroke="#5a2410" stroke-width="5" fill="none" stroke-linecap="round"/>' : '';
  const canopy = pose === 'umbrella' ? '<path d="M66 70C84 6 158-14 228 8c66 6 98 44 104 86-20-14-34-14-48 2-16-18-36-20-54-4-18-20-40-22-58-8-16-20-34-22-50-10-16-14-36-16-56-4z" fill="#e0284f"/><path d="M228 8c-32 14-50 42-56 76M228 8c-54 0-90 26-106 66M228 8c6 24 6 56 2 84M228 8c32 18 50 50 56 88" stroke="#a3123a" stroke-width="3" fill="none"/>' : '';
  const tilt = (head: string) => `<g transform="rotate(${TILT[mood]} 180 176)">${head}</g>`;
  return `${canopy}${tilt(hairBack(look))}${torso(look, outfit)}${tilt(face(look, mood) + hairFront(look) + extras(look))}${pole}${arms}`;
}
