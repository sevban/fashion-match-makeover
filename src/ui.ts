import type { Goal, Level } from './core/level';
import { LEVELS } from './core/levels';
import { KINDS, type KindName, type Obstacle } from './core/types';
import { obstacleSvg, pieceSvg } from './view/art';

export const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const ITEM_NAMES: Record<KindName, string> = {
  rose: 'roses', coffee: 'coffees', letter: 'love letters', chocolates: 'chocolates', teddy: 'teddy bears', ticket: 'tickets',
};
const ONE: Record<string, string> = {
  'love letters': 'love letter', chocolates: 'box of chocolates', wings: 'pair of wings',
};
const PIECE_NAMES = { wings: 'wings', arrow: 'arrows', firework: 'fireworks', ball: 'disco balls' };

const OBSTACLE_NAMES: Record<Obstacle, string> = { puddle: 'puddles', lock: 'love locks', cloud: 'rain clouds' };
export const VERBS: Record<Goal['type'], string> = { collect: 'Collect', make: 'Make', clear: 'Clear' };

export function goalText(g: Goal, count: number): string {
  const name = g.type === 'collect' ? ITEM_NAMES[KINDS[g.kind]] : g.type === 'make' ? PIECE_NAMES[g.piece] : OBSTACLE_NAMES[g.obstacle];
  return `${count} ${count === 1 ? ONE[name] ?? name.replace(/s$/, '') : name}`;
}
const goalIcon = (g: Goal) =>
  g.type === 'clear' ? obstacleSvg(g.obstacle, 120) : g.type === 'collect' ? pieceSvg(g.kind, 'none', 120) : pieceSvg(g.piece === 'ball' ? -1 : 0, g.piece === 'arrow' ? 'row' : g.piece, 120);

/** The goals with what is left of each. A finished goal shows a tick. */
export function goalsHtml(level: Level, done: number[]): string {
  return level.goals
    .map((g, i) => {
      const left = Math.max(0, g.count - done[i]);
      return `<li class="${left ? '' : 'done'}" aria-label="${VERBS[g.type]}: ${goalText(g, left)} left">${goalIcon(g)}<b>${left || '✓'}</b></li>`;
    })
    .join('');
}

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500l3.2 6.7 7.3 1-5.3 5.1 1.3 7.300L12 18l-6.5 3.6 1.3-7.300L1.5 9.200l7.3-1z"/></svg>';
export const starsHtml = (n: number) =>
  `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;

/** Where level i sits on a path that snakes back and forth, and the turn it takes to reach the next. */
function snake(i: number, columns: number) {
  const row = Math.floor(i / columns);
  const step = i % columns;
  const right = row % 2 === 0;
  return { row: row + 1, col: right ? step + 1 : columns - step, turn: step === columns - 1 ? 90 : right ? 0 : 180 };
}

export function mapHtml(stars: number[]): string {
  return LEVELS.map((_, i) => {
    const [narrow, wide] = [snake(i, 3), snake(i, 5)];
    const state = i < stars.length ? 'beaten' : i === stars.length ? 'next' : 'locked';
    const last = i === LEVELS.length - 1;
    const spot = `--r3:${narrow.row};--c3:${narrow.col};--t3:${narrow.turn}deg;--r5:${wide.row};--c5:${wide.col};--t5:${wide.turn}deg`;
    const label = `Level ${i + 1}${last ? ', the hardest' : ''}, ${state === 'beaten' ? `${stars[i]} of 3 stars` : state === 'next' ? 'play now' : 'locked'}`;
    return `<li class="${state}${last ? ' last' : ''}" style="${spot}"><button type="button" data-level="${i + 1}" aria-label="${label}" ${state === 'locked' ? 'disabled' : ''}>${i + 1}</button>${state === 'beaten' ? starsHtml(stars[i]) : ''}</li>`;
  }).join('');
}
