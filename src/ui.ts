import { BUTTONS, LOOKS } from './city/looks';
import { LOVE_FULL, type Goal, type Level } from './core/level';
import { CHAPTERS } from './core/levels';
import { BOOSTS, CHAPTER, POWERUPS, SHOP, type Boost, type ItemId, type PowerUp, type Wallet } from './core/shop';
import { KINDS, type KindName, type Obstacle } from './core/types';
import { COIN, itemSvg } from './itemArt';
import { LANGUAGES, language, t, tr, type Words } from './lang';
import type { Save } from './storage';
import type { Aim } from './view/boardView';
import { hasVoices } from './view/sound';
import { beltSvg, bouquetSvg, goldenSvg, iceSvg, loveSvg, movingSvg, obstacleSvg, pieceSvg, portalSvg, wheelSvg } from './view/art';

export const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const ITEM_NAMES: Record<KindName, string> = {
  rose: 'roses', coffee: 'coffees', letter: 'love letters', chocolates: 'chocolates', teddy: 'teddy bears', ticket: 'tickets',
};
const ONE: Record<string, string> = {
  'love letters': 'love letter', chocolates: 'box of chocolates', 'squares of ivy': 'square of ivy',
};
const OBSTACLE_NAMES: Record<Obstacle, string> = { bubble: 'bubbles', lock: 'love locks', wall: 'stone walls', gift: 'gift boxes', ivy: 'squares of ivy', dark: 'dark squares', door: 'doors', cake: 'party cakes', balloon: 'balloons', clock: 'alarm clocks', diary: 'secret diaries', partner: 'dance partners', potion: 'love potions', rival: 'rivals' };
const VERBS: Record<Goal['type'], Words> = { collect: 'Collect', clear: 'Clear', send: 'Send', deliver: 'Deliver', love: 'Fill' };

export function goalText(g: Goal, count: number): string {
  if (language() === 'tr') return turkishGoal(g, count);
  if (g.type === 'send') return `${count} ${count === 1 ? 'item' : 'items'} through portals`;
  if (g.type === 'deliver') return `${count} ${count === 1 ? 'bouquet' : 'bouquets'}`;
  if (g.type === 'love') return 'the love meter';
  const name = g.type === 'collect' ? ITEM_NAMES[KINDS[g.kind]] : OBSTACLE_NAMES[g.obstacle];
  return `${count} ${count === 1 ? ONE[name] ?? name.replace(/(?<=x)es$|s$/, '') : name}`;
}
/** All the goals of a level in a few words. Goals with the same verb share it. */
export function goalsText({ goals }: Level): string {
  if (language() === 'tr') return turkishGoals(goals);
  const and = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]);
  const verbs = [...new Set(goals.map((g) => VERBS[g.type]))];
  const parts = verbs.map((verb) => `${verb.toLowerCase()} ${and(goals.filter((g) => VERBS[g.type] === verb).map((g) => goalText(g, g.count)))}`);
  // A list inside a list needs a comma to keep them apart.
  const all = parts.length > 1 && goals.length > parts.length ? `${parts.slice(0, -1).join(', ')}, and ${parts.at(-1)}` : and(parts);
  return `${all[0].toUpperCase()}${all.slice(1)}`;
}

/** In Turkish a noun stays the same after a number, and the verb comes last. */
function turkishGoal(g: Goal, count: number): string {
  if (g.type === 'send') return `portallardan ${count} parça`;
  if (g.type === 'deliver') return `${count} buket`;
  if (g.type === 'love') return 'aşk ölçer';
  return `${count} ${g.type === 'collect' ? TURKISH_ITEMS[KINDS[g.kind]] : TURKISH_OBSTACLES[g.obstacle]}`;
}
const TURKISH_ITEMS: Record<KindName, string> = { rose: 'gül', coffee: 'kahve', letter: 'aşk mektubu', chocolates: 'kutu çikolata', teddy: 'oyuncak ayı', ticket: 'bilet' };
const TURKISH_OBSTACLES: Record<Obstacle, string> = { bubble: 'baloncuk', lock: 'aşk kilidi', wall: 'taş duvar', gift: 'hediye kutusu', ivy: 'kare sarmaşık', dark: 'karanlık kare', door: 'kapı', cake: 'parti pastası', balloon: 'balon', clock: 'çalar saat', diary: 'gizli günlük', partner: 'dans eşi', potion: 'aşk iksiri', rival: 'rakip' };
const TURKISH_VERBS: Record<Goal['type'], string> = { collect: 'topla', clear: 'temizle', send: 'geçir', deliver: 'teslim et', love: 'doldur' };

function turkishGoals(goals: Goal[]): string {
  const and = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} ve ${parts.at(-1)}` : parts[0]);
  const parts = [...new Set(goals.map((g) => g.type))].map((type) => {
    const things = goals.filter((g) => g.type === type).map((g) => (type === 'love' ? 'aşk ölçeri' : turkishGoal(g, g.count)));
    return `${and(things)} ${TURKISH_VERBS[type]}`;
  });
  const all = goals.length > parts.length ? parts.join(', ') : and(parts);
  return `${all[0].toLocaleUpperCase('tr')}${all.slice(1)}`;
}

const goalIcon = (g: Goal) =>
  g.type === 'love' ? loveSvg(120) : g.type === 'send' ? portalSvg(120) : g.type === 'deliver' ? bouquetSvg(120) : g.type === 'clear' ? obstacleSvg(g.obstacle, 120) : pieceSvg(g.kind, 'none', 120);

/** The goals with what is left of each. A finished goal shows a tick. */
export function goalsHtml(level: Level, done: number[]): string {
  return level.goals
    .map((g, i) => {
      const left = Math.max(0, g.count - done[i]);
      return `<li class="${left ? '' : 'done'}" aria-label="${t('{verb}: {goal} left', { verb: t(VERBS[g.type]), goal: goalText(g, left) })}">${goalIcon(g)}<b>${left || '✓'}</b></li>`;
    })
    .join('');
}

/** What the coach says, in place of the goals. */
export const coachHtml = (name: string, say: string) => `<h2>${name}</h2><p id="say">${say}</p>`;

/** The buttons of a lesson, in place of the power-ups. A step without a move has one to go on. */
export const lessonTrayHtml = (waits: boolean) =>
  `<button type="button" data-lesson="skip">${t('Skip')}</button>${waits ? `<button type="button" data-lesson="next">${t('Continue')}</button>` : ''}`;

/** The love meter of a level, with `love` in it. */
export function meterHtml(love: number, drain: number): string {
  const low = love <= drain * 2;
  return `${loveSvg(60)}<i role="meter" aria-label="${t('Love meter')}" aria-valuemin="0" aria-valuemax="${LOVE_FULL}" aria-valuenow="${love}" class="${low ? 'low' : ''}"><i style="width: ${(love / LOVE_FULL) * 100}%"></i></i><b>${t('−{drain} a move', { drain })}</b>`;
}

export const starsHtml = (n: number) =>
  `<span class="stars" role="img" aria-label="${t('{n} of 3 stars', { n })}">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;

export const goldHtml = (amount: number | string) => `<span class="gold">${COIN}<b>${amount}</b><span class="sr"> ${t('gold')}</span></span>`;

const youHave = ({ gold }: Wallet) => t('You have {n}', { n: goldHtml(gold) });

/** What it takes to use an item now: one the player owns, or its price. */
const costHtml = (wallet: Wallet, id: ItemId) => (wallet.items[id] ? `<span class="own">${t('You have {n}', { n: wallet.items[id] })}</span>` : goldHtml(SHOP[id].price));

/** Each item is one big button: its picture, how many the player has, and the price. Only screen readers get its name. */
export function shopHtml(wallet: Wallet): string {
  const tile = (id: ItemId) => {
    const { name, price } = SHOP[id];
    const own = wallet.items[id];
    return `<li><button type="button" data-buy="${id}" aria-label="${t('Buy {name} for {price} gold', { name: tr(name), price })}${own ? `, ${t('you have {n}', { n: own })}` : ''}" ${wallet.gold < price ? 'disabled' : ''}><i>${itemSvg(id)}</i>${own ? `<span class="count">${own}</span>` : ''}<span class="price">${goldHtml(price)}</span></button></li>`;
  };
  return `<h2>${t('Shop')}</h2><p class="purse">${youHave(wallet)}</p>
    <h3>${t('Power-ups, to use during a level')}</h3><ul class="shop">${POWERUPS.map(tile).join('')}</ul>
    <h3>${t('Boosts, to start a level with')}</h3><ul class="shop">${BOOSTS.map(tile).join('')}</ul>`;
}

const HELP: { icon: string; name: Words; about: Words }[] = [
  { icon: pieceSvg(0, 'wings', 120), name: 'Wings', about: 'Match a 2x2 square. Clears a plus, then flies to one more.' },
  { icon: pieceSvg(1, 'row', 120), name: 'Arrow', about: 'Match 4 in a line. Clears a row or column.' },
  { icon: pieceSvg(4, 'firework', 120), name: 'Firework', about: 'Match an L or T. Explodes twice.' },
  { icon: pieceSvg(-1, 'ball', 120), name: 'Disco ball', about: 'Match 5 in a line. Clears one item everywhere, and hits walls and other obstacles beside each one.' },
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

const BUBBLE = '<path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-5 4.500V17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/>';

const switchHtml = (id: string, label: string, on: boolean, icon = '', disabled = false) =>
  `<button id="${id}" class="switch" type="button" role="switch" aria-checked="${on}" aria-label="${label}"${disabled ? ' disabled' : ''}>${icon}${label}<b>${t(on ? 'On' : 'Off')}</b></button>`;

/** The most gold the testing setting gives. */
export const MOST_GOLD = 999_999;

/** A row of choices, each with a picture of what it looks like. */
const choicesHtml = (what: 'look' | 'style', title: string, names: Record<string, Words>, picked: string) =>
  `<h3 id="${what}s">${title}</h3><div class="looks${what === 'style' ? ' styles' : ''}" role="group" aria-labelledby="${what}s">${Object.entries(names).map(([id, name]) => `<button id="${what}-${id}" type="button" data-${what}="${id}" aria-pressed="${id === picked}"><i></i>${t(name)}</button>`).join('')}</div>`;

/** Each language is written in itself, so that anyone can find their own. */
const languagesHtml = () =>
  `<h3 id="languages">${t('Language')}</h3><div class="looks languages" role="group" aria-labelledby="languages">${Object.entries(LANGUAGES).map(([id, name]) => `<button id="language-${id}" type="button" lang="${id}" data-language="${id}" aria-pressed="${id === language()}">${name}</button>`).join('')}</div>`;

export const settingsHtml = ({ muted, voices, look, buttons, allAlbums, wallet }: Pick<Save, 'muted' | 'voices' | 'look' | 'buttons' | 'allAlbums' | 'wallet'>) =>
  `<h2>${t('Settings')}</h2>${switchHtml('sound', t('Sound'), !muted, `<svg viewBox="0 0 24 24" aria-hidden="true">${SPEAKER}${muted ? CROSS : WAVES}</svg>`)}
    ${hasVoices() ? switchHtml('voices', t('Combo voiceovers'), voices, `<svg viewBox="0 0 24 24" aria-hidden="true">${BUBBLE}</svg>`, muted) : ''}
    ${languagesHtml()}
    ${choicesHtml('look', t('Look'), LOOKS, look)}
    ${choicesHtml('style', t('Buttons'), BUTTONS, buttons)}
    <h3>${t('For testing')}</h3><button id="test-level" type="button">${t('Open the test level')}</button>
    <button id="any-level" type="button">${t('Play any level')}</button>
    ${switchHtml('all-albums', t('Unlock all albums'), allAlbums)}
    <div class="set-gold"><input id="gold-amount" type="number" inputmode="numeric" min="0" max="${MOST_GOLD}" step="1" value="${wallet.gold}" aria-label="${t('Gold amount')}"><button id="set-gold" type="button">${t('Set gold')}</button></div>
    <p role="status">${youHave(wallet)}</p>`;

export const helpHtml = () =>
  `<h2>${t('Help')}</h2><p>${t('Swap neighbours to match three. Bigger matches make special pieces. Tap one to set it off.')}</p>
    <ul class="help">${HELP.map((s) => `<li><i>${s.icon}</i><p><b>${t(s.name)}</b>${t(s.about)}</p></li>`).join('')}</ul>`;

const CHECK = '<svg class="check" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#0b6b3a" stroke="#fff" stroke-width="2"/><path d="M7 12.5l3.500 3.500 6.500-7.500" fill="none" stroke="#fff" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/** The boosts to start a level with, each with how many the player has, or a checkmark once it is picked. A plus means there are none, and a tap offers to buy one. */
export function boostsHtml(wallet: Wallet, picked: Boost[]): string {
  const buttons = BOOSTS.map((id) => {
    const own = wallet.items[id];
    return `<button type="button" data-boost="${id}" ${own ? `aria-pressed="${picked.includes(id)}"` : 'aria-haspopup="dialog"'} aria-label="${tr(SHOP[id].name)}, ${own ? t('you have {n}', { n: own }) : t('buy one')}" title="${tr(SHOP[id].name)}"><i>${itemSvg(id)}</i>${picked.includes(id) ? CHECK : `<span class="${own ? 'count' : 'count none'}">${own || '+'}</span>`}</button>`;
  });
  return `<h3>${t('Start with a boost?')}</h3><div class="starters">${buttons.join('')}</div>`;
}

/** What an item does and costs, for a player who has none. `poor` says how to get the gold that is missing. */
export function buyHtml(wallet: Wallet, id: ItemId, poor = t('Beat levels to earn more.')): string {
  const { name, about, price } = SHOP[id];
  const gold = wallet.gold < price ? `<p>${t('It costs {price} and you have {gold}.', { price: goldHtml(price), gold: goldHtml(wallet.gold) })} ${poor}</p>` : `<p>${youHave(wallet)}</p>`;
  return `<i class="big">${itemSvg(id)}</i><h2>${tr(name)}</h2><p>${tr(about)}</p>${gold}`;
}

/** Picks how many to buy, up to all that the gold is enough for. */
export const howManyHtml = (count: number, most: number) =>
  `<div class="many" role="group" aria-label="${t('How many')}"><button type="button" data-count="${count - 1}" aria-label="${t('One less')}" ${count > 1 ? '' : 'disabled'}>−</button><b role="status">${count}</b>
    <button type="button" data-count="${count + 1}" aria-label="${t('One more')}" ${count < most ? '' : 'disabled'}>+</button><button type="button" data-count="${most}" aria-label="${t('As many as possible')}" ${count < most ? '' : 'disabled'}>${t('Max')}</button></div>`;

/** Ways to carry on after running out of moves. */
export function rescueHtml(wallet: Wallet): string {
  const buttons = (['moves', 'unlimited'] as const).map(
    (id) =>
      `<button type="button" data-rescue="${id}" ${wallet.items[id] || wallet.gold >= SHOP[id].price ? '' : 'disabled'}><i>${itemSvg(id)}</i>${tr(SHOP[id].name)}${costHtml(wallet, id)}</button>`,
  );
  return `<h3>${t('Keep going?')} ${youHave(wallet)}</h3><div class="boosts">${buttons.join('')}</div>`;
}

export function trayHtml(wallet: Wallet, aiming: PowerUp | null, unlimited: boolean): string {
  return POWERUPS.map((id) => {
    const own = wallet.items[id];
    const off = unlimited && (id === 'moves' || id === 'unlimited');
    return `<button type="button" data-power="${id}" aria-pressed="${aiming === id}" aria-label="${tr(SHOP[id].name)}, ${own ? t('you have {n}', { n: own }) : `${SHOP[id].price} ${t('gold')}`}" title="${tr(SHOP[id].name)}" ${off ? 'disabled' : ''}><i>${itemSvg(id)}</i><span class="${own ? 'count' : 'count none'}">${own || '+'}</span></button>`;
  }).join('');
}

/** Every level by chapter, for testing. `next` is the one the player has reached. */
export const anyLevelHtml = (next: number) =>
  `<h2>${t('Play any level')}</h2><p>${t('It starts at once. It earns no stars or gold, and the map stays as it is.')}</p>
    ${CHAPTERS.map(({ brings, levels }, i) => `<h3>${i + 1}. ${tr(brings)}</h3><div class="any">${levels.map((_, j) => i * CHAPTER + j + 1).map((n) => `<button type="button" data-any="${n}" aria-label="${t('Level {n}', { n })}"${n === next ? ' aria-current="true"' : ''}>${n}</button>`).join('')}</div>`).join('')}`;

/** The tray of the level for testing: special pieces to put on the board, and power-ups that cost nothing. */
export function testTrayHtml(aiming: Aim | null): string {
  const tools: [id: Aim | 'mixtape', name: string, icon: string][] = [
    ['wings', t('Wings'), pieceSvg(0, 'wings', 120)],
    ['row', t('Arrow across'), pieceSvg(1, 'row', 120)],
    ['col', t('Arrow down'), pieceSvg(1, 'col', 120)],
    ['firework', t('Firework'), pieceSvg(4, 'firework', 120)],
    ['ball', t('Disco ball'), pieceSvg(-1, 'ball', 120)],
    ...(['kiss', 'switch', 'mixtape'] as const).map((id): [typeof id, string, string] => [id, tr(SHOP[id].name), itemSvg(id)]),
  ];
  return tools.map(([id, name, icon]) => `<button type="button" data-tool="${id}" aria-pressed="${aiming === id}" aria-label="${name}" title="${name}"><i>${icon}</i></button>`).join('');
}

/** Icons for an open photo. The ad one means a video plays first. */
const icon = (body: string, width = 24) => `<svg viewBox="0 0 ${width} 24" width="${width}" height="24" aria-hidden="true">${body}</svg>`;
const line = (d: string) => icon(`<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);
export const CLOSE_ICON = line('M6 6l12 12M18 6L6 18');
export const BACK_ICON = line('M15 5l-7 7 7 7');
export const MORE_ICON = line('M5 5l7 6 7-6M5 13l7 6 7-6');
export const DOWNLOAD_ICON = line('M12 4v11M6.5 10l5.5 5.5 5.5-5.5M5 20h14');
export const AD_ICON = icon('<rect x="1" y="3" width="36" height="18" rx="4.5" fill="#fff"/><path d="M6 7.5v9l7-4.5z" fill="#e0284f"/><path d="M17.5 16.5l3.2-9 3.2 9M18.7 13.6h4M27.5 7.5v9h1.5a4.5 4.5 0 0 0 0-9z" fill="none" stroke="#e0284f" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>', 38);
