/** The heart fills this square, with a little room left on every side. */
const HEART_BOX = 200;
const HEART_PATH = 'M100 184C84 170 14 122 14 66 14 36 37 16 62 16 80 16 93 26 100 40 107 26 120 16 138 16 163 16 186 36 186 66 186 122 116 170 100 184z';

/** The colours of a glossy heart, from its light top to its outline. */
interface Gloss {
  light: string;
  middle: string;
  deep: string;
  edge: string;
}
const RED: Gloss = { light: '#ff7d90', middle: '#f93456', deep: '#c30c3c', edge: '#980a33' };
/** The little hearts that the big one bursts into. */
const BITS: Gloss[] = [
  RED,
  { light: '#ffb8dc', middle: '#ff5fae', deep: '#d92583', edge: '#a3145f' },
  { light: '#fff3bf', middle: '#ffd043', deep: '#ee9a0c', edge: '#b0640a' },
];

/** A plump glass heart, drawn like the icons: a dark outline, a lit rim inside it, and shine at the top left. */
function heartArt({ light, middle, deep, edge }: Gloss, px: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${HEART_BOX} ${HEART_BOX}">
    <defs>
      <radialGradient id="body" gradientUnits="userSpaceOnUse" cx="72" cy="58" r="128"><stop offset="0" stop-color="${light}"/><stop offset=".42" stop-color="${middle}"/><stop offset="1" stop-color="${deep}"/></radialGradient>
      <linearGradient id="rim" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".45" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity=".5"/></linearGradient>
      <linearGradient id="shine" x2=".5" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient>
      <radialGradient id="bounce" gradientUnits="userSpaceOnUse" cx="112" cy="168" r="62"><stop offset="0" stop-color="${light}" stop-opacity=".75"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>
      <clipPath id="in"><path d="${HEART_PATH}"/></clipPath>
    </defs>
    <path d="${HEART_PATH}" fill="url(#body)" stroke="${edge}" stroke-width="10" stroke-linejoin="round"/>
    <g clip-path="url(#in)"><path d="${HEART_PATH}" fill="url(#bounce)"/><path d="${HEART_PATH}" fill="none" stroke="url(#rim)" stroke-width="9"/></g>
    <path d="M29 68C27 45 42 29 62 28 74 28 80 35 74 41 64 48 49 50 42 67 38 78 30 79 29 68z" fill="url(#shine)"/>
    <path d="M122 36C129 27 147 26 156 34 160 39 155 43 148 41 139 39 134 41 128 43 121 44 119 40 122 36z" fill="#fff" fill-opacity=".6"/>
    <ellipse cx="37" cy="92" rx="5" ry="8" transform="rotate(-18 37 92)" fill="#fff" fill-opacity=".55"/>
    <path d="M168 98C160 117 146 133 131 146" stroke="#fff" stroke-opacity=".32" stroke-width="7" stroke-linecap="round" fill="none"/>
  </svg>`;
}

/** How long Cupid's arrow is, in board units, and how high its picture is. */
export const ARROW_LENGTH = 780;
export const ARROW_HEIGHT = 130;

/** Cupid's arrow, flying to the right: feathers, a gold shaft and a heart for its point. */
function arrowArt(): string {
  const feather = (x: number, up: 1 | -1) =>
    `<path d="M${x + 46} 65C${x + 34} ${65 - 14 * up} ${x + 18} ${65 - 44 * up} ${x - 18} ${65 - 52 * up}C${x - 24} ${65 - 34 * up} ${x - 16} ${65 - 12 * up} ${x} 65z" fill="url(#${up > 0 ? 'top' : 'under'})" stroke="#a3145f" stroke-width="5" stroke-linejoin="round"/>
    <path d="M${x - 6} ${65 - 39 * up}Q${x + 6} ${65 - 24 * up} ${x + 22} ${65 - 9 * up}" stroke="#fff" stroke-opacity=".75" stroke-width="4" stroke-linecap="round" fill="none"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ARROW_LENGTH * 1.5}" height="${ARROW_HEIGHT * 1.5}" viewBox="0 0 ${ARROW_LENGTH} ${ARROW_HEIGHT}">
    <defs>
      <linearGradient id="gold" x2="0" y2="1"><stop offset="0" stop-color="#ffdf75"/><stop offset=".3" stop-color="#fff6cf"/><stop offset=".55" stop-color="#ffc02e"/><stop offset="1" stop-color="#c9760b"/></linearGradient>
      <linearGradient id="top" x2="0" y2="1"><stop offset="0" stop-color="#ffd9ec"/><stop offset="1" stop-color="#ff74b8"/></linearGradient>
      <linearGradient id="under" x2="0" y2="1"><stop offset="0" stop-color="#ff62ad"/><stop offset="1" stop-color="#d92583"/></linearGradient>
    </defs>
    <rect x="22" y="56" width="${ARROW_LENGTH - 110}" height="18" rx="9" fill="url(#gold)" stroke="#8f4d06" stroke-width="5"/>
    ${[36, 74, 112].map((x) => feather(x, -1) + feather(x, 1)).join('')}
    <svg x="${ARROW_LENGTH - 124}" y="3" width="124" height="124" viewBox="0 0 ${HEART_BOX} ${HEART_BOX}"><g transform="rotate(-90 100 100)">${heartArt(BITS[1], HEART_BOX)}</g></svg>
  </svg>`;
}

/** Every picture of the big heart, by name. */
export const cupidPictures = (): [name: string, svg: string][] => [
  ['cupid-heart', heartArt(RED, 860)],
  ['cupid-arrow', arrowArt()],
  ...BITS.map((gloss, i): [string, string] => [`cupid-bit-${i}`, heartArt(gloss, 160)]),
];
export const BIT_KINDS = BITS.length;
