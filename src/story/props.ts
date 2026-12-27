import { DRAWN } from '../view/art';
import type { KindName } from '../core/types';

/** Things to hold, about 100 units wide around 0,0. The game's own pieces turn up in the story too. */
const piece = (name: KindName) => `<g transform="translate(-50 -50)">${DRAWN[name]}</g>`;

const DOTS = [[20, 20], [80, 20], [20, 80], [80, 80], [22, 50], [78, 50], [50, 82]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ffc4e2"/>`).join('');
const HEART = 'M0 .95C-1.25 .1-1.05-.85-.5-.85-.2-.85 0-.62 0-.4 0-.62 .2-.85 .5-.85 1.05-.85 1.25 .1 0 .95z';

export const PROPS = {
  rose: piece('rose'),
  coffee: piece('coffee'),
  letter: piece('letter'),
  chocolates: piece('chocolates'),
  teddy: `<g transform="scale(1.3)">${piece('teddy')}</g>`,
  ticket: piece('ticket'),
  gift: `<g transform="translate(-54 -54) scale(1.08)"><path d="M14 2h72a12 12 0 0 1 12 12v72a12 12 0 0 1-12 12H14A12 12 0 0 1 2 86V14A12 12 0 0 1 14 2z" fill="#ff5fae"/><path d="M2 80v6a12 12 0 0 0 12 12h72a12 12 0 0 0 12-12v-6z" fill="#d93a8b"/>${DOTS}<path d="M42 2h16v96H42zM2 42h96v16H2z" fill="#fff6d8"/><path d="M54 2h4v96h-4zM2 54h96v4H2z" fill="#f0cf7a"/><path d="M50 48C36 20 12 22 14 42c2 16 24 14 36 6zM50 48c14-28 38-26 36-6-2 16-24 14-36 6z" fill="#fff6d8" stroke="#a3195f" stroke-width="4" stroke-linejoin="round"/><path d="M48 50L32 78l12-3 6 9 6-9 12 3-16-28z" fill="#fff6d8" stroke="#a3195f" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="48" r="9" fill="#ffd34d" stroke="#a3195f" stroke-width="4"/></g>`,
  lock: `<g transform="translate(-92.500 -86) scale(1.250)"><path d="M61 62v-9a13 13 0 0 1 26 0v9" stroke="#33203a" stroke-width="13" fill="none"/><path d="M61 63V53a13 13 0 0 1 26 0v10" stroke="#dfe6f2" stroke-width="6.5" fill="none"/>
  <path transform="translate(74 77) scale(25)" d="${HEART}" fill="#33203a"/><path transform="translate(74 76.500) scale(21)" d="${HEART}" fill="#ffc21f"/><path d="M59 69c0-5 3-7 7-7" stroke="#fff3c4" stroke-width="4" fill="none" stroke-linecap="round"/>
  <circle cx="74" cy="74" r="4.5" fill="#33203a"/><path d="M74 75v9" stroke="#33203a" stroke-width="4.5" stroke-linecap="round"/></g>`,
  brush: '<path d="M0 50L6-20" stroke="#ffb35c" stroke-width="9" stroke-linecap="round"/><path d="M4-16L7-34" stroke="#c4cbdc" stroke-width="13"/><path d="M0-34h15q4-20-6-36-14 14-9 36z" fill="#ff5b8d"/>',
  popcorn: '<g fill="#fff3c4" stroke="#e8b84a" stroke-width="3"><circle cx="-26" cy="-22" r="14"/><circle cx="26" cy="-22" r="14"/><circle cx="-8" cy="-34" r="16"/><circle cx="12" cy="-32" r="15"/><circle cx="0" cy="-18" r="15"/></g><path d="M-42-16h84l-12 66h-60z" fill="#fff"/><path d="M-42-16h18l6 66h-12zM-7-16H9l-3 66H-4zM24-16h18l-12 66H18z" fill="#e0284f"/>',
  pan: '<path d="M30 6h64" stroke="#33203a" stroke-width="13" stroke-linecap="round"/><path d="M-52-6h92q0 34-28 34h-36q-28 0-28-34z" fill="#4a4a62"/><path d="M-44-8q10-16 22-6 8-14 20-2 14-12 34 8z" fill="#ffe07d"/><path d="M-30-30q-8-12 0-22M-6-32q-8-12 0-22M18-30q-8-12 0-22" stroke="#8a8aa0" stroke-width="6" fill="none" stroke-linecap="round"/>',
  camera: '<path d="M-20-34l6-12h28l6 12z" fill="#33203a"/><rect x="-50" y="-36" width="100" height="70" rx="11" fill="#33203a"/><path d="M-50-14h100v28H-50z" fill="#c96a3a"/><circle r="27" fill="#dfe6f2"/><circle r="20" fill="#24304f"/><circle r="11" fill="#5f8fd8"/><circle cx="-6" cy="-7" r="4.500" fill="#fff"/><circle cx="36" cy="-25" r="5" fill="#ffd34d"/>',
  noodles: '<path d="M18-20L46-64M28-18l32-38" stroke="#7d3f22" stroke-width="6" stroke-linecap="round"/><path d="M-48-10q48-24 96 0z" fill="#ffe07d"/><path d="M-36-12q10-10 18 0t18 0 18 0 18 0" stroke="#d18a06" stroke-width="4" fill="none"/><circle cx="-14" cy="-17" r="9" fill="#fff"/><circle cx="-14" cy="-17" r="4.500" fill="#ff9440"/><path d="M-52-10H52q-4 48-36 52h-32q-32-4-36-52z" fill="#e0284f"/><path d="M-48 4h96" stroke="#ffd34d" stroke-width="5"/>',
  map: '<path d="M-56-34l37-10 38 10 37-10v74L19 40-19 30l-37 10z" fill="#fff4d8"/><path d="M-19-44v74M19-34v74" stroke="#d8c08a" stroke-width="3"/><path d="M-46 18q14-30 30-14t26-10 28-20" stroke="#e0284f" stroke-width="5" fill="none" stroke-dasharray="7 7"/><path d="M38-30c-16-12-9-22-4-20 3 0 4 3 4 4 0-1 1-4 4-4 5-2 12 8-4 20z" fill="#e0284f"/><path d="M-50-24l20-5v14l-20 6z" fill="#8fd3ff"/>',
  suitcase: '<path d="M-18-34v-18h36v18" stroke="#33203a" stroke-width="8" fill="none"/><rect x="-52" y="-36" width="104" height="80" rx="12" fill="#2f9bff"/><path d="M-28-36v80M28-36v80" stroke="#1668d6" stroke-width="8"/><circle cx="2" cy="2" r="13" fill="#ffd34d"/><path d="M-4 24l12-6 6 10-12 6z" fill="#fff"/>',
} satisfies Record<string, string>;

export type PropName = keyof typeof PROPS;
