import { INK } from './ink';

/** Where a story picture happens. `back` goes behind the character and `front` before them, on a 360x300 sheet. */
interface Place {
  back: string;
  front?: string;
}

const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');
/** A steady stand-in for chance, so a picture is the same every time. */
const noise = (i: number) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const sky = (id: string, ...stops: string[]) =>
  `<linearGradient id="${id}" x2="0" y2="1">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient><rect width="360" height="300" fill="url(#${id})" stroke="none"/>`;
const stars = (n: number, height: number) => repeat(n, (i) => `<circle cx="${noise(i) * 360}" cy="${noise(i + 90) * height}" r="${0.7 + noise(i + 40) * 1.3}" fill="#fff" stroke="none" opacity="${0.4 + noise(i + 7) * 0.6}"/>`);
const bulbs = (path: [number, number][]) => path.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#ffd34d" stroke="none" opacity=".25"/><circle cx="${x}" cy="${y}" r="4.500" fill="#fff0b0"/>`).join('');
const garland = (y: number, dip: number) => {
  const at = (t: number): [number, number] => [t * 360, y + dip * 4 * t * (1 - t)];
  return `<path d="M0 ${y}Q180 ${y + dip * 2} 360 ${y}" stroke="#4a1030" stroke-width="2" fill="none"/>${bulbs(repeat(9, (i) => `${i},`).split(',').filter(Boolean).map((i) => at((Number(i) + 0.5) / 9)))}`;
};
const skyline = (color: string, windows: string, base: number, seed: number) =>
  repeat(11, (i) => {
    const h = 50 + noise(i + seed) * 90;
    const x = i * 34 - 8;
    return `<rect x="${x}" y="${base - h}" width="33" height="${h + 60}" fill="${color}"/>${repeat(8, (k) => (noise(i * 9 + k + seed) > 0.45 ? `<rect x="${x + 6 + (k % 2) * 13}" y="${base - h + 9 + Math.floor(k / 2) * 17}" width="8" height="9" rx="1" fill="${windows}"/>` : ''))}`;
  });
const plant = (x: number, y: number, size: number) =>
  `<g transform="translate(${x} ${y}) scale(${size})"><path d="M0 0C-22-8-28-30-20-46-6-34 0-20 0 0zM0 0c22-8 28-30 20-46C6-34 0-20 0 0zM0 0c-10-20-8-44 0-60 8 16 10 40 0 60z" fill="#2f9e63"/><path d="M0 0c-6-18-5-34 0-50M0 0c-12-8-15-20-16-32M0 0c12-8 15-20 16-32" stroke="#1d7547" stroke-width="2" fill="none"/><path d="M-16-2h32l-5 26h-22z" fill="#e8731a"/><path d="M-18-4h36v8h-36z" fill="#ff9440"/></g>`;

export const PLACES = {
  cafe: {
    back: `${sky('g', '#ffe1cf', '#ffc9b8')}
      <rect x="14" y="66" width="104" height="124" rx="8" fill="#fff4ec"/><rect x="21" y="73" width="90" height="110" rx="4" fill="#9fdcf5"/><path d="M21 150q22-22 44-6t46-8v47H21z" fill="#7bc47f"/><path d="M66 73v110M21 126h90" stroke="#fff4ec" stroke-width="6"/>
      <path d="M0 30h360v14H0z" fill="#4a1030"/>${repeat(9, (i) => `<path d="M${i * 40} 0h40v36a20 20 0 0 1-40 0z" fill="${i % 2 ? '#fff4ec' : '#e0284f'}"/>`)}
      <rect x="250" y="70" width="96" height="78" rx="6" fill="#4a1030"/><rect x="256" y="76" width="84" height="66" rx="3" fill="#2f5b4a"/><path d="M266 92h38M266 106h54M266 120h30" stroke="#d8f0df" stroke-width="4" stroke-linecap="round"/><path d="M324 126c-14-9-9-17-4-16 3 1 4 3 4 4 0-1 1-3 4-4 5-1 10 7-4 16z" fill="#ff8fb0"/>
      <path d="M246 178h108v8H246z" fill="#a65a33"/>${repeat(4, (i) => `<path d="M${256 + i * 24} 158h16l-2 20h-12z" fill="${['#2f9bff', '#ffd34d', '#ff5b8d', '#2fc27a'][i]}"/>`)}
      <path d="M0 208h360v92H0z" fill="#c97a4e"/><path d="M0 208h360v10H0z" fill="#7d3f22"/>${plant(24, 200, 0.75)}`,
  },
  street: {
    back: `${sky('g', '#5a6f9e', '#8fa4c9', '#b9c3dd')}${skyline('#5b6690', '#ffe08a', 190, 3)}
      <path d="M0 226h360v74H0z" fill="#59658a"/><path d="M0 226h360v7H0z" fill="#8a95b8"/><ellipse cx="66" cy="272" rx="56" ry="10" fill="#9fc6ee"/><ellipse cx="310" cy="256" rx="42" ry="8" fill="#9fc6ee"/>
      <path d="M40 232V84q0-20 20-20" stroke="#33304f" stroke-width="7" fill="none"/><circle cx="64" cy="70" r="38" fill="#ffd34d" stroke="none" opacity=".25"/><path d="M52 62h26l5 16H47z" fill="#ffe9a0"/>`,
    front: repeat(46, (i) => {
      const [x, y] = [noise(i) * 380, noise(i + 50) * 290];
      // The umbrella keeps the middle dry.
      return x > 84 && x < 322 && y > 60 ? '' : `<path d="M${x} ${y}l-5 17" stroke="#e3f1ff" stroke-width="2.500" stroke-linecap="round" opacity=".75"/>`;
    }),
  },
  bridge: {
    back: `${sky('g', '#8fd3ff', '#d8f1ff', '#ffe6d2')}<circle cx="296" cy="58" r="26" fill="#fff3b8"/><path d="M34 62c4-16 26-16 30-4 16-4 24 14 10 20H30c-14-2-10-16 4-16zM214 34c4-12 20-12 24-3 12-3 18 11 7 16h-34c-10-2-8-13 3-13z" fill="#fff"/>
      <path d="M0 150q60-34 130-10t230-14v90H0z" fill="#7bc48f"/><path d="M0 172h360v50H0z" fill="#4fb3e6"/><path d="M20 186h50M96 200h70M230 184h60M280 204h50M10 210h40" stroke="#c5ecff" stroke-width="4" stroke-linecap="round"/>
      <path d="M0 208h360v92H0z" fill="#b98a6a"/><g stroke="#5c6484" stroke-width="7"><path d="M0 168h360M0 268h360"/>${repeat(10, (i) => `<path d="M${i * 40} 168v100" stroke-width="4"/>`)}</g>
      ${repeat(13, (i) => {
        const [x, y] = [noise(i + 3) * 340 + 10, 186 + noise(i + 60) * 60];
        return `<path d="M${x - 5} ${y - 4}v-5a5 5 0 0 1 10 0v5" stroke="#dfe6f2" stroke-width="3" fill="none"/><rect x="${x - 8}" y="${y - 5}" width="16" height="14" rx="4" fill="${['#ffc21f', '#ff5b8d', '#a765ff', '#2fc27a'][i % 4]}"/>`;
      })}`,
  },
  cinema: {
    back: `${sky('g', '#2a0d3a', '#4a1546')}<path d="M54 16h252v96H54z" fill="#f4ecff"/><path d="M54 112l-60 188h372l-60-188z" fill="#fff" stroke="none" opacity=".07"/>
      <path d="M54 80q50-34 96-8t74-10 82 14v36H54z" fill="#8fd9a8"/><circle cx="262" cy="42" r="14" fill="#ffd34d"/><path d="M98 54l10-16 10 16v20H98z" fill="#ff8fb0"/>
      <path d="M0 0h42q14 80-8 190H0zM360 0h-42q-14 80 8 190h34z" fill="#c4183f"/><path d="M14 0q8 90-4 188M30 0q12 90-4 184M346 0q-8 90 4 188M330 0q-12 90 4 184" stroke="#8f0d2c" stroke-width="4" fill="none"/>
      ${repeat(5, (i) => `<path d="M${i * 82 - 24} 300v-68q0-24 24-24h24q24 0 24 24v68z" fill="${i % 2 ? '#a3183c' : '#b81f46'}"/><path d="M${i * 82 - 12} 234q0-14 14-14h20" stroke="#e0486c" stroke-width="4" fill="none" stroke-linecap="round"/>`)}`,
  },
  golf: {
    back: `${sky('g', '#7fd0ff', '#dff5ff')}<path d="M40 50c4-16 26-16 30-4 16-4 24 14 10 20H36c-14-2-10-16 4-16z" fill="#fff"/><path d="M0 170q90-40 190-12t170-14v156H0z" fill="#4db36b"/><path d="M0 222q120-34 360-6v84H0z" fill="#6fd083"/>
      <g transform="translate(292 108)"><path d="M-26 66l8-70h36l8 70z" fill="#fff4ec"/><path d="M-22-2L0-26 22-2z" fill="#e0284f"/><path d="M-8 66V46q8-10 16 0v20z" fill="#7d3f22"/><g stroke="#4a1030" stroke-width="4"><path d="M0-8l34-30M0-8l30 34M0-8l-34 30M0-8l-30-34"/></g>${[45, 135, 225, 315].map((a) => `<path d="M8-6h34v12H8z" transform="translate(0 -8) rotate(${a})" fill="#ffd34d" stroke="#4a1030" stroke-width="2"/>`).join('')}<circle cy="-8" r="5" fill="#4a1030"/></g>
      <ellipse cx="62" cy="248" rx="18" ry="6" fill="#1d5c38"/><path d="M62 248V146" stroke="#fff" stroke-width="5"/><path d="M62 146l42 15-42 15z" fill="#ff3d6e"/><circle cx="104" cy="262" r="8" fill="#fff"/><path d="M0 284h360" stroke="#a65a33" stroke-width="10"/>`,
  },
  studio: {
    back: `${sky('g', '#fff0e0', '#ffe0cc')}<path d="M0 214h360v86H0z" fill="#d49a6c"/><path d="M0 240h360M0 268h360" stroke="#b97d50" stroke-width="3"/>
      <path d="M36 300L66 56l30 244" stroke="#7d3f22" stroke-width="7" fill="none"/><rect x="14" y="78" width="104" height="116" rx="3" fill="#fff" stroke="#e8cdb4" stroke-width="4"/><path d="M16 160q30-30 54-12t46-12v56H16z" fill="#7cc6f2"/><circle cx="88" cy="108" r="15" fill="#ff9440"/><path d="M16 130q40-20 100 4" stroke="#ff8fb0" stroke-width="10" fill="none" opacity=".7"/><path d="M8 194h116v9H8z" fill="#7d3f22"/>
      <g stroke="#7d3f22" stroke-width="5"><rect x="246" y="36" width="54" height="66" fill="#ffd9e4"/><rect x="310" y="54" width="44" height="50" fill="#d5ecff"/><rect x="254" y="118" width="84" height="54" fill="#fff6d8"/></g>
      <path d="M273 88c-20-14-13-25-6-23 4 1 6 4 6 6 0-2 2-5 6-6 7-2 14 9-6 23z" fill="#e0284f"/><path d="M322 92v-10q10-14 20 0v10z" fill="#2f9bff"/><path d="M262 164q20-34 36-10t32-8v18z" fill="#2fc27a"/>
      ${plant(330, 214, 0.9)}`,
  },
  fair: {
    back: `${sky('g', '#2b1a66', '#7a3b9a', '#ff8d86')}${stars(34, 130)}
      <g transform="translate(286 108)"><path d="M0 0l-34 110M0 0l34 110" stroke="#ffd9f0" stroke-width="6"/><circle r="70" fill="none" stroke="#ffd9f0" stroke-width="5"/>${repeat(8, (i) => {
        const a = (i * Math.PI) / 4 + 0.2;
        const [x, y] = [70 * Math.cos(a), 70 * Math.sin(a)];
        return `<path d="M0 0L${x} ${y}" stroke="#ffd9f0" stroke-width="3"/><path d="M${x - 11} ${y}h22q0 16-11 16t-11-16z" fill="${['#ff5b8d', '#ffd34d', '#5fdf9f', '#5fb8ff'][i % 4]}"/>`;
      })}<circle r="9" fill="#ffd34d"/></g>
      <path d="M-6 300V130h104v170z" fill="#4a1030"/><path d="M4 150h84v70H4z" fill="#ffb3c9"/>${repeat(5, (i) => `<path d="M${-8 + i * 23} 108h23v30a11.500 11.500 0 0 1-23 0z" fill="${i % 2 ? '#fff4ec' : '#e0284f'}"/>`)}
      ${[[20, 176], [48, 176], [74, 176], [32, 204], [62, 204]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="10" fill="${['#ff9440', '#2f9bff', '#a765ff', '#2fc27a', '#ffd34d'][i]}"/><circle cx="${x - 7}" cy="${y - 8}" r="4" fill="${['#ff9440', '#2f9bff', '#a765ff', '#2fc27a', '#ffd34d'][i]}"/><circle cx="${x + 7}" cy="${y - 8}" r="4" fill="${['#ff9440', '#2f9bff', '#a765ff', '#2fc27a', '#ffd34d'][i]}"/>`).join('')}
      <path d="M0 246h360v54H0z" fill="#5a2a6e"/>${garland(22, 24)}`,
  },
  home: {
    back: `${sky('g', '#ffd9c4', '#ffc7b5')}<circle cx="60" cy="70" r="80" fill="#fff0b0" stroke="none" opacity=".35"/><path d="M42 46h40l12 40H30z" fill="#fff0b0"/><path d="M62 86v130" stroke="#7d3f22" stroke-width="6"/>
      <g fill="none" stroke="#a65a33" stroke-width="5"><rect x="262" y="40" width="70" height="54" fill="#fff"/></g><path d="M266 84q16-24 30-8t32-8v22h-62z" fill="#8fd9a8"/><path d="M0 226h360v74H0z" fill="#c98a62"/>
      <path d="M34 300v-72q0-36 36-36h220q36 0 36 36v72z" fill="#5fa8a0"/><path d="M70 192h220q36 0 36 36v10H34v-10q0-36 36-36z" fill="#74bdb4"/><path d="M180 194v106" stroke="#4a8c85" stroke-width="4"/>
      <rect x="54" y="222" width="46" height="46" rx="9" transform="rotate(-9 77 245)" fill="#ffd34d"/><rect x="262" y="222" width="46" height="46" rx="9" transform="rotate(9 285 245)" fill="#ff8fb0"/>`,
  },
  kitchen: {
    back: `${sky('g', '#e6f6f0', '#d2ebe2')}${repeat(5, (r) => repeat(9, (c) => `<rect x="${c * 41 + (r % 2) * 20 - 20}" y="${108 + r * 21}" width="38" height="18" rx="2" fill="#fff" stroke="none" opacity=".7"/>`))}
      <path d="M0 20h120v72H0zM246 20h114v72H246z" fill="#ff9fbf"/><path d="M58 28v56M304 28v56" stroke="#d9668f" stroke-width="4"/><circle cx="50" cy="60" r="4" fill="#ffd34d"/><circle cx="66" cy="60" r="4" fill="#ffd34d"/><circle cx="296" cy="60" r="4" fill="#ffd34d"/><circle cx="312" cy="60" r="4" fill="#ffd34d"/>
      <path d="M0 212h360v88H0z" fill="#ff9fbf"/><path d="M0 206h360v13H0z" fill="#7d3f22"/><path d="M26 162h72v36q0 8-8 8H34q-8 0-8-8z" fill="#e0284f"/><path d="M20 158h84v9H20z" fill="#a3123a"/><path d="M12 174h14M98 174h14" stroke="#a3123a" stroke-width="7" stroke-linecap="round"/>
      <path d="M44 146q-8-12 0-22t0-22M66 148q-8-12 0-22t0-22" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".9"/>${plant(326, 200, 0.8)}`,
  },
  concert: {
    back: `${sky('g', '#1c0b3f', '#5a1a78')}<g opacity=".4" stroke="none"><path d="M60 0L-30 240h120zM60 0l70 240h90z" fill="#ff5b8d"/><path d="M300 0l-90 240h110zM300 0l30 240h90z" fill="#5fb8ff"/><path d="M180 0l-40 220h80z" fill="#ffd34d"/></g>
      <path d="M0 0h360v14H0z" fill="#120726"/>${[60, 180, 300].map((x) => `<path d="M${x - 12} 8h24l5 18h-34z" fill="#33203a"/><ellipse cx="${x}" cy="27" rx="15" ry="5" fill="#fff6c8"/>`).join('')}
      <path d="M0 190h360v26H0z" fill="#120726"/><rect x="8" y="104" width="50" height="86" rx="5" fill="#120726"/><circle cx="33" cy="128" r="13" fill="#4a3a6a"/><circle cx="33" cy="164" r="18" fill="#4a3a6a"/><rect x="302" y="104" width="50" height="86" rx="5" fill="#120726"/><circle cx="327" cy="128" r="13" fill="#4a3a6a"/><circle cx="327" cy="164" r="18" fill="#4a3a6a"/>
      ${repeat(9, (i) => `<circle cx="${i * 44 + 4}" cy="${246 + (i % 2) * 10}" r="18" fill="#2a1150"/><path d="M${i * 44 - 22} 306q0-46 26-46t26 46z" fill="#2a1150"/>`)}`,
    front: repeat(26, (i) => Math.abs(noise(i + 5) * 360 - 180) < 60 ? '' : `<rect x="${noise(i + 5) * 360}" y="${noise(i + 70) * 230}" width="7" height="4" rx="1" transform="rotate(${noise(i) * 180} ${noise(i + 5) * 360} ${noise(i + 70) * 230})" fill="${['#ffd34d', '#ff5b8d', '#5fdf9f', '#5fb8ff'][i % 4]}"/>`),
  },
  beach: {
    back: `${sky('g', '#ff7f8e', '#ffb07a', '#ffe39a')}<circle cx="86" cy="150" r="42" fill="#fff0b0" stroke="none" opacity=".5"/><circle cx="86" cy="150" r="30" fill="#fff6cf"/>
      <path d="M0 156h360v66H0z" fill="#e8708c"/><path d="M58 164h56M44 176h84M64 188h44M52 200h68" stroke="#fff0b0" stroke-width="5" stroke-linecap="round"/><path d="M190 170h40M260 186h56M210 200h34" stroke="#ff9db0" stroke-width="4" stroke-linecap="round"/>
      <path d="M0 214q90-14 180 0t180 0v86H0z" fill="#f6c98f"/><path d="M0 214q90-14 180 0t180 0" stroke="#fff" stroke-width="6" fill="none"/>
      <path d="M330 300q-22-90-6-176" stroke="#7d3f22" stroke-width="10" fill="none" stroke-linecap="round"/>${[-160, -120, -60, -20, 30].map((a) => `<path d="M0 0q28-20 62 6-32-6-62-6z" transform="translate(324 124) rotate(${a})" fill="#2a7d5a"/>`).join('')}`,
  },
  rooftop: {
    back: `${sky('g', '#12344f', '#2b6470', '#e8963c', '#ffc93f', '#ff7a3a')}${stars(60, 80)}<g stroke="none" fill="#f2683c"><path d="M-10 92q40-20 84-8 30-14 64 0-36 12-70 8-40 10-78 0z"/><path d="M196 74q38-16 74-4 40-14 100 0-44 14-88 8-44 8-86-4z"/><path d="M96 124q44-12 88 0-46 10-88 0z" fill="#ff9a4a"/><path d="M270 116q40-14 100-4v12q-50 6-100-8z" fill="#d94a4a"/></g><path d="M66 34a22 22 0 1 0 14 34 18 18 0 0 1-14-34z" fill="#fff3c4"/>${skyline('#1f4a5e', '#ffe08a', 216, 21)}
      <path d="M0 226h360v74H0z" fill="#4a2a5e"/><path d="M0 220h360v9H0z" fill="#7d5290"/>${garland(26, 26)}${plant(26, 268, 1)}${plant(338, 268, 1)}`,
  },
  airport: {
    back: `${sky('g', '#e3eefa', '#cfe0f2')}<path d="M12 24h336v128H12z" fill="#fff"/><path d="M20 32h320v112H20z" fill="#8fd3ff"/><path d="M20 118h320v26H20z" fill="#8a95b8"/><path d="M52 92q8-14 30-14h110l30-30h16l-10 44q-4 12-20 12H76q-24 0-24-12z" fill="#fff"/><path d="M110 92h70l-44 32h-18z" fill="#e0284f"/><path d="M212 74l26-26h14l-10 30z" fill="#e0284f"/>${repeat(8, (i) => `<circle cx="${92 + i * 14}" cy="88" r="3.500" fill="#5f8fc0"/>`)}<path d="M126 32v112M234 32v112" stroke="#fff" stroke-width="6"/>
      <rect x="258" y="6" width="96" height="44" rx="5" fill="#1f2440"/><path d="M268 18h40M268 28h52M268 38h34" stroke="#ffd34d" stroke-width="4"/><path d="M326 18h18M332 28h12M326 38h18" stroke="#5fdf9f" stroke-width="4"/>
      <path d="M0 196h360v104H0z" fill="#b8c4dd"/><path d="M0 214h360v40H0z" fill="#3b3f5c"/><path d="M0 214h360v7H0zM0 250h360v7H0z" fill="#dfe6f2"/><rect x="22" y="178" width="58" height="46" rx="7" fill="#2fc27a"/><path d="M40 178v-9h22v9M36 180v44M66 180v44" stroke="#1c7a4c" stroke-width="5" fill="none"/><rect x="282" y="186" width="62" height="38" rx="7" fill="#ff9440"/><path d="M302 186v-9h22v9M296 188v36M330 188v36" stroke="#b8560c" stroke-width="5" fill="none"/>`,
  },
  town: {
    back: `${sky('g', '#8fd8ff', '#e6f7ff')}<path d="M150 40c4-16 26-16 30-4 16-4 24 14 10 20h-44c-14-2-10-16 4-16z" fill="#fff"/>
      ${[[-6, 74, '#ff9fbf'], [68, 100, '#ffd98a'], [128, 84, '#9fd8c4'], [200, 104, '#ffb08a'], [268, 66, '#a9c4f0']].map(([x, y, c], i) => `<path d="M${x} ${y}h${i % 2 ? 60 : 72}v160h-${i % 2 ? 60 : 72}z" fill="${c}"/><path d="M${Number(x) - 4} ${y}l${i % 2 ? 34 : 40}-34 ${i % 2 ? 34 : 40} 34z" fill="#b8503f"/>${[0, 1, 2, 3].map((k) => `<rect x="${Number(x) + 10 + (k % 2) * 28}" y="${Number(y) + 14 + Math.floor(k / 2) * 38}" width="18" height="24" rx="9" fill="#fff4ec"/><rect x="${Number(x) + 13 + (k % 2) * 28}" y="${Number(y) + 17 + Math.floor(k / 2) * 38}" width="12" height="21" rx="6" fill="#4a7fa8"/>`).join('')}`).join('')}
      <path d="M0 214h360v86H0z" fill="#d8c0b0"/>${repeat(18, (i) => `<ellipse cx="${(i % 6) * 66 + (Math.floor(i / 6) % 2) * 33}" cy="${232 + Math.floor(i / 6) * 24}" rx="26" ry="8" fill="#c4a896"/>`)}
      <path d="M322 214V120" stroke="#4a1030" stroke-width="6"/><path d="M296 112h46l12 10-12 10h-46zM346 138h-44l-12 10 12 10h44z" fill="#fff4ec" stroke="#4a1030" stroke-width="3"/>`,
  },
  market: {
    back: `${sky('g', '#1f1446', '#4a1f5e', '#8a3a5a')}${stars(26, 90)}
      ${[0, 1].map((s) => `<g transform="translate(${s * 232} 0)"><path d="M0 116h128v110H0z" fill="#5a2410"/><path d="M8 146h112v46H8z" fill="#ffc97a"/>${repeat(4, (i) => `<path d="M${18 + i * 27} 192v-16q0-10 10-10t10 10v16z" fill="${['#e0284f', '#2fc27a', '#ff7a1c', '#a765ff'][(i + s) % 4]}"/>`)}${repeat(5, (i) => `<path d="M${i * 26 - 1} 104h26v26a13 13 0 0 1-26 0z" fill="${i % 2 ? '#fff4ec' : ['#e0284f', '#2f9bff'][s]}"/>`)}<path d="M0 192h128v12H0z" fill="#7d3f22"/></g>`).join('')}
      <path d="M0 40q90 40 180 16t180-10" stroke="#ffd34d" stroke-width="2" fill="none"/>${[[34, 60], [92, 76], [152, 74], [214, 62], [276, 60], [330, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26" fill="#ff9440" stroke="none" opacity=".22"/><ellipse cx="${x}" cy="${y}" rx="14" ry="16" fill="#ff5b3d"/><path d="M${x - 6} ${y - 14}q-7 14 0 28M${x + 6} ${y - 14}q7 14 0 28" stroke="#ffc97a" stroke-width="2" fill="none"/><path d="M${x - 6} ${y - 17}h12M${x - 6} ${y + 17}h12" stroke="#ffd34d" stroke-width="4"/>`).join('')}
      <path d="M0 226h360v74H0z" fill="#3a1f4a"/>`,
  },
  mountain: {
    back: `${sky('g', '#ff9d8a', '#ffd0a0', '#fff0c8')}<circle cx="272" cy="112" r="50" fill="#fff" stroke="none" opacity=".35"/><circle cx="272" cy="112" r="28" fill="#fff8dc"/>
      <path d="M-20 220L78 60l50 78 44-52 70 104 60-60 80 90z" fill="#9a7ab8"/><path d="M78 60l-26 44 16-8 12 12 14-12 14 14zM172 86l-18 22 12-3 8 8 10-7 10 11z" fill="#fff"/><path d="M-10 230q80-70 160-34t220-30v134H-10z" fill="#5f8f7a"/><path d="M-10 262q120-46 220-20t160-14v72H-10z" fill="#3f7058"/>
      ${[[24, 226, 1], [58, 238, 0.8], [318, 228, 1.1], [346, 240, 0.8]].map(([x, y, k]) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0-56l18 30h-9l15 26h-48l15-26h-9z" fill="#2a5744"/>`).join('')}<path d="M84 210q14-10 28 0M240 190q12-9 24 0" stroke="#fff" stroke-width="5" fill="none" opacity=".6" stroke-linecap="round"/>`,
  },
  camp: {
    back: `${sky('g', '#0c1440', '#23306b', '#4a5a96')}${stars(90, 190)}<path d="M0 90Q160 10 360 60" stroke="#c9d4ff" stroke-width="34" opacity=".12" fill="none"/><path d="M296 30l-34 16" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>
      <path d="M0 204${repeat(15, (i) => `l12-${40 + noise(i) * 34} 12 ${40 + noise(i) * 34}`)}v96H0z" fill="#142347"/><path d="M0 222q180-24 360 0v78H0z" fill="#22385a"/>
      <path d="M2 262L70 150l68 112z" fill="#ff9440"/><path d="M70 150l68 112H98z" fill="#d8661a"/><path d="M70 178l24 84H46z" fill="#ffe9a0"/>
      <circle cx="308" cy="246" r="52" fill="#ff9440" stroke="none" opacity=".25"/><path d="M284 266l48-10M284 256l48 10" stroke="#7d3f22" stroke-width="9" stroke-linecap="round"/><path d="M308 258c-24-4-20-26-8-38 0 10 6 10 8 4 2-8-2-16 4-26 4 16 20 26 18 42-1 12-10 18-22 18z" fill="#ff7a1c"/><path d="M309 258c-12-2-10-14-3-20 2 6 5 4 6-4 7 8 9 22-3 24z" fill="#ffe07d"/>`,
  },
  gallery: {
    back: `${sky('g', '#fbf6f2', '#efe4de')}${[62, 298].map((x) => `<path d="M${x} 0l-52 60h104z" fill="#fff3c4" stroke="none" opacity=".8"/><path d="M${x - 9} 0h18l5 12h-28z" fill="#4a1030"/>`).join('')}
      <rect x="14" y="48" width="98" height="116" fill="#33203a"/><rect x="21" y="55" width="84" height="102" fill="#ffd0a0"/><path d="M21 157v-34l28-36 22 30 14-16 20 26v30z" fill="#9a7ab8"/><circle cx="84" cy="78" r="10" fill="#fff8dc"/>
      <rect x="248" y="48" width="98" height="116" fill="#33203a"/><rect x="255" y="55" width="84" height="102" fill="#8fd3ff"/><circle cx="297" cy="100" r="20" fill="#f0be94"/><path d="M277 98c0-28 40-28 40 0-8-8-32-8-40 0z" fill="#5a2a1c"/><path d="M286 102q4 4 8 0M300 102q4 4 8 0M290 110q7 5 14 0" stroke="#4a1030" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="M266 157c0-44 62-44 62 0z" fill="#2fc27a"/>
      <path d="M42 174h42M276 174h42" stroke="#b9a8a0" stroke-width="7"/><path d="M0 216h360v84H0z" fill="#c9a88e"/><path d="M0 212h360v7H0z" fill="#fff"/>`,
  },
} satisfies Record<string, Place>;

export type PlaceName = keyof typeof PLACES;

/** The colours a comic would print over a scene: warm light from one side, deep ink from the other. */
const grade = (warm: string, deep: string) => `<linearGradient id="warm" x2="1" y2=".7"><stop offset="0" stop-color="${warm}" stop-opacity=".55"/><stop offset=".55" stop-color="${warm}" stop-opacity="0"/></linearGradient>
  <linearGradient id="deep" x1=".3" y1=".2" x2=".9" y2="1"><stop offset=".3" stop-color="${deep}" stop-opacity="0"/><stop offset="1" stop-color="${deep}" stop-opacity=".5"/></linearGradient>
  <rect width="360" height="300" fill="url(#deep)" style="mix-blend-mode:multiply"/><rect width="360" height="300" fill="url(#warm)" style="mix-blend-mode:soft-light"/>`;
/** Print dots that swell towards the corners. */
const DOTS = Array.from({ length: 34 * 28 }, (_, i) => {
  const [col, row] = [i % 34, Math.floor(i / 34)];
  const [x, y] = [col * 11 + (row % 2) * 5.5, row * 11];
  const r = (Math.hypot((x - 180) / 180, (y - 130) / 150) - 0.72) * 5.2;
  return r > 0.4 ? `<circle cx="${x}" cy="${y}" r="${Math.min(r, 3.6).toFixed(1)}"/>` : '';
}).join('');

/** A place in ink and print colours. Shapes with no line of their own get an ink one from the group. */
export function place(name: PlaceName): Place {
  const { back, front }: Place = PLACES[name];
  return {
    back: `<g stroke="${INK}" stroke-width="1.700" stroke-linejoin="round">${back}</g>${grade('#ffb02e', '#4a1470')}<g fill="${INK}" opacity=".2">${DOTS}</g>`,
    front,
  };
}
