import { CHAPTERS } from '../core/levels';
import { CHAPTER } from '../core/shop';
import { girlFor } from '../story/story';
import { starsHtml } from '../ui';
import { CLOUDS_URL, LAWNS, ROUTE_URL, homesUrl, parkUrl, placeUrl, streetsUrl } from './buildings';
import { SPOTS } from './places';

/** Rows of streets in a district. The levels stand on 15 of them, with room below for the sign with the girl's name. It has to be even, because the streets repeat every two rows. */
const ROWS = 18;
const FIRST_ROW = 2;
/** Streets below the first level of all, behind the Continue button. */
const START_ROWS = 2;

/** The city: a district for each girl, with the first at the bottom, and a place in it for each level. */
export function mapHtml(stars: number[]): string {
  const districts = CHAPTERS.map(({ brings }, c) => {
    const first = c * CHAPTER;
    const below = c ? 0 : START_ROWS;
    // A girl's name stays a surprise until she is unlocked.
    const name = `Chapter ${c + 1}${stars.length >= first ? `: ${girlFor(first + 1)!.name}` : ''}`;
    const sign = `<h2 id="chapter${c + 1}" style="--row:${below + 0.9}">${name}<small>New: ${brings.toLowerCase()}</small></h2>`;
    const parks = [...Array(below + FIRST_ROW).keys(), ROWS + below - 1].map((row) => `<i class="${row % 2 ? 'right' : ''}" style="--row:${row}"></i>`).join('');
    const levels = Array.from({ length: CHAPTER }, (_, i) => levelHtml(first + i, stars, below + FIRST_ROW + i)).join('');
    return `<section style="--rows:${ROWS + below};--lawn:var(--lawn${c % LAWNS.length})">${sign}${parks}<ol aria-labelledby="chapter${c + 1}">${levels}</ol></section>`;
  });
  return districts.join('');
}

function levelHtml(i: number, stars: number[], row: number): string {
  const state = i < stars.length ? 'beaten' : i === stars.length ? 'next' : 'locked';
  const last = i % CHAPTER === CHAPTER - 1;
  const { name } = SPOTS[i];
  const label = `Level ${i + 1}, ${name}${last ? ', the hardest' : ''}, ${state === 'beaten' ? `${stars[i]} of 3 stars` : state === 'next' ? 'play now' : 'locked'}`;
  // A place that is nearer covers one that is further up.
  return `<li class="${state}${last ? ' last' : ''}${row % 2 ? ' right' : ''}" style="--row:${row}"><button type="button" data-level="${i + 1}" aria-label="${label}" ${state === 'locked' ? 'disabled' : ''}><img alt="" style="z-index:${CHAPTERS.length * CHAPTER - i}"><b>${i + 1}</b><span>${name}</span></button>${state === 'beaten' ? starsHtml(stars[i]) : ''}</li>`;
}

/** Gives the map its streets, once. */
export function paveStreets(path: HTMLElement) {
  LAWNS.forEach((lawn, i) => path.style.setProperty(`--lawn${i}`, `url("${streetsUrl(lawn)}")`));
  path.style.setProperty('--route', `url("${ROUTE_URL}")`);
  path.style.setProperty('--homes', `url("${homesUrl()}")`);
  path.style.setProperty('--park', `url("${parkUrl()}")`);
  path.style.setProperty('--clouds', `url("${CLOUDS_URL}")`);
}

let watcher: IntersectionObserver | undefined;
/** Draws each place shortly before it scrolls into view, because drawing all 300 at once would keep a phone busy. */
export function drawPlaces(path: HTMLElement) {
  watcher?.disconnect();
  watcher = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      watcher!.unobserve(target);
      const level = Number(target.querySelector<HTMLElement>('[data-level]')!.dataset.level);
      const { kind, sign } = SPOTS[level - 1];
      target.querySelector('img')!.src = placeUrl(kind, sign, level, !target.classList.contains('locked'));
    }
  }, { root: path, rootMargin: '100% 0px' });
  for (const place of path.querySelectorAll('li')) watcher.observe(place);
}
