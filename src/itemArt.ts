import type { ItemId } from './core/shop';
import { KISS, pieceSvg, wrap } from './view/art';

const HEART = 'M50 90C-6 50 6 12 30 12q14 0 20 14 6-14 20-14c24 0 36 38-20 78z';
const heartWith = (color: string, inside: string) =>
  `<path d="${HEART}" fill="${color}" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>${inside}`;

/** Two items trading places. */
const SWITCH = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
  <g stroke="#fff" stroke-width="24"><path d="M14 34h66M64 16l18 18-18 18"/><path d="M86 70H20M36 52L18 70l18 18"/></g>
  <path d="M14 34h66M64 16l18 18-18 18" stroke="#2f9bff" stroke-width="13"/><path d="M86 70H20M36 52L18 70l18 18" stroke="#ff7a1c" stroke-width="13"/></g>`;

const MIXTAPE = `<rect x="4" y="18" width="92" height="64" rx="10" fill="#8443e0" stroke="#fff" stroke-width="7"/><rect x="14" y="27" width="72" height="34" rx="5" fill="#fff4ec"/>
  <path d="M14 33q0-6 6-6h60q6 0 6 6z" fill="#ff5b8d"/><rect x="24" y="38" width="52" height="18" rx="9" fill="#4a1030"/>
  <circle cx="34" cy="47" r="6" fill="#ffd34d"/><circle cx="66" cy="47" r="6" fill="#ffd34d"/><path d="M26 82l5-13h38l5 13z" fill="#5f27b0"/>`;

const plus = (color: string, digit: string) =>
  heartWith(color, `<path d="M18 45h22M29 34v22${digit}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`);
const FIVE = plus('#1c9c5d', 'M72 30H54l-2 15q18-4 19 8-1 13-20 9');
const THREE = plus('#1f7de6', 'M53 31q18-5 18 6 0 8-11 8 13 0 13 9 0 13-21 8');
const UNLIMITED = heartWith('#e0284f', '<path d="M50 45C40 30 22 32 22 45s18 15 28 0 28-13 28 0-18 15-28 0z" fill="none" stroke="#ffd34d" stroke-width="9" stroke-linejoin="round"/>');

const PARTY = `<g transform="translate(-6 -6) scale(.68)">${pieceSvg(0, 'row', 100)}</g><g transform="translate(40 40) scale(.68)">${pieceSvg(4, 'firework', 100)}</g>`;

export function itemSvg(id: ItemId): string {
  if (id === 'ball') return pieceSvg(-1, 'ball', 120);
  return wrap({ kiss: KISS, switch: SWITCH, mixtape: MIXTAPE, moves: FIVE, early: THREE, unlimited: UNLIMITED, party: PARTY }[id], 120);
}

export const COIN = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#d18a06"/><circle cx="12" cy="12" r="8.500" fill="#ffd34d"/><path d="M12 17.500C5 12.500 7 7.500 9.800 7.500q1.500 0 2.200 1.600.7-1.600 2.200-1.600c2.800 0 4.800 5-2.200 10z" fill="#d18a06"/></svg>';
