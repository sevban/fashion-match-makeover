import { LOVE_FULL, type Goal, type Level } from './core/level';
import { CHAPTERS } from './core/levels';
import { BOOSTS, CHAPTER, POWERUPS, SHOP, type Boost, type ItemId, type PowerUp, type Wallet } from './core/shop';
import { KINDS, type KindName, type Obstacle } from './core/types';
import { COIN, itemSvg } from './itemArt';
import type { Save } from './storage';
import { girlFor } from './story/story';
import { beltSvg, bouquetSvg, goldenSvg, iceSvg, loveSvg, movingSvg, obstacleSvg, pieceSvg, portalSvg, wheelSvg } from './view/art';

export const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const ITEM_NAMES: Record<KindName, string> = {
  rose: 'roses', coffee: 'coffees', letter: 'love letters', chocolates: 'chocolates', teddy: 'teddy bears', ticket: 'tickets',
};
const ONE: Record<string, string> = {
  'love letters': 'love letter', chocolates: 'box of chocolates', 'squares of ivy': 'square of ivy',
};
const OBSTACLE_NAMES: Record<Obstacle, string> = { puddle: 'puddles', lock: 'love locks', wall: 'stone walls', gift: 'gift boxes', ivy: 'squares of ivy', dark: 'dark squares', door: 'doors', cake: 'party cakes', balloon: 'balloons', clock: 'alarm clocks', diary: 'secret diaries', partner: 'dance partners', potion: 'love potions', rival: 'rivals' };
export const VERBS: Record<Goal['type'], string> = { collect: 'Collect', clear: 'Clear', send: 'Send', deliver: 'Deliver', love: 'Fill' };

export function goalText(g: Goal, count: number): string {
  if (g.type === 'send') return `${count} ${count === 1 ? 'item' : 'items'} through portals`;
  if (g.type === 'deliver') return `${count} ${count === 1 ? 'bouquet' : 'bouquets'}`;
  if (g.type === 'love') return 'the love meter';
  const name = g.type === 'collect' ? ITEM_NAMES[KINDS[g.kind]] : OBSTACLE_NAMES[g.obstacle];
  return `${count} ${count === 1 ? ONE[name] ?? name.replace(/(?<=x)es$|s$/, '') : name}`;
}
const goalIcon = (g: Goal) =>
  g.type === 'love' ? loveSvg(120) : g.type === 'send' ? portalSvg(120) : g.type === 'deliver' ? bouquetSvg(120) : g.type === 'clear' ? obstacleSvg(g.obstacle, 120) : pieceSvg(g.kind, 'none', 120);

/** The goals with what is left of each. A finished goal shows a tick. */
export function goalsHtml(level: Level, done: number[]): string {
  return level.goals
    .map((g, i) => {
      const left = Math.max(0, g.count - done[i]);
      return `<li class="${left ? '' : 'done'}" aria-label="${VERBS[g.type]}: ${goalText(g, left)} left">${goalIcon(g)}<b>${left || '✓'}</b></li>`;
    })
    .join('');
}

/** The love meter of a level, with `love` in it. */
export function meterHtml(love: number, drain: number): string {
  const low = love <= drain * 2;
  return `${loveSvg(60)}<i role="meter" aria-label="Love meter" aria-valuemin="0" aria-valuemax="${LOVE_FULL}" aria-valuenow="${love}" class="${low ? 'low' : ''}"><i style="width: ${(love / LOVE_FULL) * 100}%"></i></i><b>−${drain} a move</b>`;
}

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l3.2 6.7 7.3 1-5.3 5.1 1.3 7.3L12 18l-6.5 3.6 1.3-7.3L1.5 9.2l7.3-1z"/></svg>';
export const starsHtml = (n: number) =>
  `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;

/** Where level i sits on a path that snakes back and forth, and the turn it takes to reach the next. */
function snake(i: number, columns: number) {
  const row = Math.floor(i / columns);
  const step = i % columns;
  const right = row % 2 === 0;
  return { row: row + 1, col: right ? step + 1 : columns - step, turn: step === columns - 1 ? 90 : right ? 0 : 180 };
}

/** The levels, with a heading and a path for each chapter. */
export function mapHtml(stars: number[]): string {
  return CHAPTERS.map(
    // A girl's name stays a surprise until she is unlocked.
    ({ brings }, c) => `<h2 id="chapter${c + 1}">Chapter ${c + 1}${stars.length >= c * CHAPTER ? `: ${girlFor(c * CHAPTER + 1)!.name}` : ''}<small>New: ${brings.toLowerCase()}</small></h2><ol aria-labelledby="chapter${c + 1}">${pathHtml(stars, c * CHAPTER)}</ol>`,
  ).join('');
}

function pathHtml(stars: number[], first: number): string {
  return Array.from({ length: CHAPTER }, (_, step) => {
    const i = first + step;
    const [narrow, wide] = [snake(step, 3), snake(step, 5)];
    const state = i < stars.length ? 'beaten' : i === stars.length ? 'next' : 'locked';
    const last = step === CHAPTER - 1;
    const spot = `--r3:${narrow.row};--c3:${narrow.col};--t3:${narrow.turn}deg;--r5:${wide.row};--c5:${wide.col};--t5:${wide.turn}deg`;
    const label = `Level ${i + 1}${last ? ', the hardest' : ''}, ${state === 'beaten' ? `${stars[i]} of 3 stars` : state === 'next' ? 'play now' : 'locked'}`;
    return `<li class="${state}${last ? ' last' : ''}" style="${spot}"><button type="button" data-level="${i + 1}" aria-label="${label}" ${state === 'locked' ? 'disabled' : ''}>${i + 1}</button>${state === 'beaten' ? starsHtml(stars[i]) : ''}</li>`;
  }).join('');
}

export const goldHtml = (amount: number | string) => `<span class="gold">${COIN}<b>${amount}</b><span class="sr"> gold</span></span>`;

/** What it takes to use an item now: one the player owns, or its price. */
const costHtml = (wallet: Wallet, id: ItemId) => (wallet.items[id] ? `<span class="own">You have ${wallet.items[id]}</span>` : goldHtml(SHOP[id].price));

export function shopHtml(wallet: Wallet): string {
  const row = (id: ItemId) => {
    const { name, about, price } = SHOP[id];
    const own = wallet.items[id] ? `<span class="own">You have ${wallet.items[id]}</span>` : '';
    return `<li><i>${itemSvg(id)}</i><p><b>${name}</b>${about} ${own}</p>
      <button type="button" data-buy="${id}" aria-label="Buy ${name} for ${price} gold" ${wallet.gold < price ? 'disabled' : ''}>${goldHtml(price)}</button></li>`;
  };
  return `<h2>Shop</h2><p class="purse">You have ${goldHtml(wallet.gold)}</p>
    <h3>Power-ups, to use during a level</h3><ul class="shop">${POWERUPS.map(row).join('')}</ul>
    <h3>Boosts, to start a level with</h3><ul class="shop">${BOOSTS.map(row).join('')}</ul>`;
}

const HELP = [
  { icon: pieceSvg(0, 'wings', 120), name: 'Wings', about: 'Match a 2x2 square. Clears a plus, then flies to one more.' },
  { icon: pieceSvg(1, 'row', 120), name: 'Arrow', about: 'Match 4 in a line. Clears a row or column.' },
  { icon: pieceSvg(4, 'firework', 120), name: 'Firework', about: 'Match an L or T. Explodes twice.' },
  { icon: pieceSvg(-1, 'ball', 120), name: 'Disco ball', about: 'Match 5 in a line. Clears one item everywhere.' },
  { icon: portalSvg(120), name: 'Portals', about: 'From level 16. Items that fall in come out of the one in the same colour.' },
  { icon: goldenSvg(120), name: 'Golden portals', about: 'From level 46. When one shows a star, the next item it drops is a special piece.' },
  { icon: bouquetSvg(120), name: 'Bouquets', about: 'From level 61. Clear what is under one to bring it down to the bottom.' },
  { icon: beltSvg(120), name: 'Sushi belts', about: 'From level 76. After every move, a belt carries its items one square along.' },
  { icon: obstacleSvg('ivy', 120), name: 'Ivy', about: 'From level 91. Match beside it to clear it. It spreads after any move that clears none.' },
  { icon: obstacleSvg('dark', 120), name: 'Dark squares', about: 'From level 106. They hide their items until you match beside them.' },
  { icon: obstacleSvg('door', 120), name: 'Doors', about: 'From level 121. Clear an item that carries a key to open the nearest doors.' },
  { icon: obstacleSvg('cake', 120), name: 'Party cakes', about: 'From level 136. Each hit takes a slice. The last one blasts the whole board.' },
  { icon: obstacleSvg('balloon', 120), name: 'Balloons', about: 'From level 151. They float up after every move. Match beside one to pop it.' },
  { icon: obstacleSvg('clock', 120), name: 'Alarm clocks', about: 'From level 166. They count down with every move. Clear the item before its clock rings, or the level is lost.' },
  { icon: iceSvg(120), name: 'Ice', about: 'From level 181. An item you swap onto ice slides on until it makes a match or something stops it.' },
  { icon: obstacleSvg('diary', 120), name: 'Secret diaries', about: 'From level 196. Clear the item on the cover, right beside the diary, to open it.' },
  { icon: wheelSvg(120), name: 'Ferris wheels', about: 'From level 211. Every three moves, a wheel makes a quarter turn with everything on it.' },
  { icon: obstacleSvg('partner', 120), name: 'Dance partners', about: 'From level 226. Two items with the same badge. Clear one, and the other goes too, wherever it is.' },
  { icon: obstacleSvg('potion', 120), name: 'Love potions', about: 'From level 241. After every move, the item turns into the one shown in its bottle. Clear the item to clear the potion.' },
  { icon: obstacleSvg('rival', 120), name: 'The rival', about: 'From level 256. After every move, the rival steps onto an item and takes it. Three hits send them home, and a hit stops them for that move.' },
  { icon: movingSvg(120), name: 'Moving portals', about: 'From level 271. Every three moves, the portals jump to new squares. The number counts down, and faint portals show where they go next.' },
  { icon: loveSvg(120), name: 'Love meter', about: 'From level 286. It drains with every move and fills as items are cleared. The level is lost if it runs empty.' },
];

const SPEAKER = '<path d="M3 9v6h4l6 5V4L7 9z"/>';
const WAVES = '<path class="line" d="M16 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>';
const CROSS = '<path class="line" d="M16 9l6 6M22 9l-6 6"/>';

const switchHtml = (id: string, label: string, on: boolean, icon = '') =>
  `<button id="${id}" class="switch" type="button" role="switch" aria-checked="${on}" aria-label="${label}">${icon}${label}<b>${on ? 'On' : 'Off'}</b></button>`;

/** The most gold the testing setting gives. */
export const MOST_GOLD = 999_999;

export const settingsHtml = ({ muted, allAlbums, wallet }: Pick<Save, 'muted' | 'allAlbums' | 'wallet'>) =>
  `<h2>Settings</h2>${switchHtml('sound', 'Sound', !muted, `<svg viewBox="0 0 24 24" aria-hidden="true">${SPEAKER}${muted ? CROSS : WAVES}</svg>`)}
    <h3>For testing</h3>${switchHtml('all-albums', 'Unlock all albums', allAlbums)}
    <div class="set-gold"><input id="gold-amount" type="number" inputmode="numeric" min="0" max="${MOST_GOLD}" step="1" value="${wallet.gold}" aria-label="Gold amount"><button id="set-gold" type="button">Set gold</button></div>
    <p role="status">You have ${goldHtml(wallet.gold)}</p>`;

export const helpHtml = () =>
  `<h2>Help</h2><p>Swap neighbours to match three. Bigger matches make special pieces. Tap one to set it off.</p>
    <ul class="help">${HELP.map((s) => `<li><i>${s.icon}</i><p><b>${s.name}</b>${s.about}</p></li>`).join('')}</ul>`;

/** The boosts to start a level with, each with how many the player has. A plus means there are none, and a tap offers to buy one. */
export function boostsHtml(wallet: Wallet, picked: Boost[]): string {
  const buttons = BOOSTS.map((id) => {
    const own = wallet.items[id];
    return `<button type="button" data-boost="${id}" ${own ? `aria-pressed="${picked.includes(id)}"` : 'aria-haspopup="dialog"'} aria-label="${SHOP[id].name}, ${own ? `you have ${own}` : 'buy one'}" title="${SHOP[id].name}"><i>${itemSvg(id)}</i><span class="${own ? 'count' : 'count none'}">${own || '+'}</span></button>`;
  });
  return `<h3>Start with a boost?</h3><div class="starters">${buttons.join('')}</div>`;
}

/** What an item does and costs, for a player who has none. `poor` says how to get the gold that is missing. */
export function buyHtml(wallet: Wallet, id: ItemId, poor = 'Beat levels to earn more.'): string {
  const { name, about, price } = SHOP[id];
  const gold = wallet.gold < price ? `<p>It costs ${goldHtml(price)} and you have ${goldHtml(wallet.gold)}. ${poor}</p>` : `<p>You have ${goldHtml(wallet.gold)}</p>`;
  return `<i class="big">${itemSvg(id)}</i><h2>${name}</h2><p>${about}</p>${gold}`;
}

/** Picks how many to buy, up to all that the gold is enough for. */
export const howManyHtml = (count: number, most: number) =>
  `<div class="many" role="group" aria-label="How many"><button type="button" data-count="${count - 1}" aria-label="One less" ${count > 1 ? '' : 'disabled'}>−</button><b role="status">${count}</b>
    <button type="button" data-count="${count + 1}" aria-label="One more" ${count < most ? '' : 'disabled'}>+</button><button type="button" data-count="${most}" aria-label="As many as possible" ${count < most ? '' : 'disabled'}>Max</button></div>`;

/** Ways to carry on after running out of moves. */
export function rescueHtml(wallet: Wallet): string {
  const buttons = (['moves', 'unlimited'] as const).map(
    (id) =>
      `<button type="button" data-rescue="${id}" ${wallet.items[id] || wallet.gold >= SHOP[id].price ? '' : 'disabled'}><i>${itemSvg(id)}</i>${SHOP[id].name}${costHtml(wallet, id)}</button>`,
  );
  return `<h3>Keep going? You have ${goldHtml(wallet.gold)}</h3><div class="boosts">${buttons.join('')}</div>`;
}

export function trayHtml(wallet: Wallet, aiming: PowerUp | null, unlimited: boolean): string {
  return POWERUPS.map((id) => {
    const own = wallet.items[id];
    const off = unlimited && (id === 'moves' || id === 'unlimited');
    return `<button type="button" data-power="${id}" aria-pressed="${aiming === id}" aria-label="${SHOP[id].name}, ${own ? `you have ${own}` : `${SHOP[id].price} gold`}" title="${SHOP[id].name}" ${off ? 'disabled' : ''}><i>${itemSvg(id)}</i><span class="${own ? 'count' : 'count none'}">${own || '+'}</span></button>`;
  }).join('');
}

/** Icons for an open photo. The ad one means a video plays first. */
const icon = (body: string, width = 24) => `<svg viewBox="0 0 ${width} 24" width="${width}" height="24" aria-hidden="true">${body}</svg>`;
const line = (d: string) => icon(`<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);
export const CLOSE_ICON = line('M6 6l12 12M18 6L6 18');
export const BACK_ICON = line('M15 5l-7 7 7 7');
export const MORE_ICON = line('M5 5l7 6 7-6M5 13l7 6 7-6');
export const DOWNLOAD_ICON = line('M12 4v11M6.5 10l5.5 5.5 5.5-5.5M5 20h14');
export const AD_ICON = icon('<rect x="1" y="3" width="36" height="18" rx="4.5" fill="#fff"/><path d="M6 7.5v9l7-4.5z" fill="#e0284f"/><path d="M17.5 16.5l3.2-9 3.2 9M18.7 13.6h4M27.5 7.5v9h1.5a4.5 4.5 0 0 0 0-9z" fill="none" stroke="#e0284f" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>', 38);
