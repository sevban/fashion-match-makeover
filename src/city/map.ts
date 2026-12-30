import { CHAPTERS } from '../core/levels';
import { CHAPTER } from '../core/shop';
import { language, t, tr } from '../lang';
import { girlFor } from '../story/story';
import { starsHtml } from '../ui';
import { CLOUDS_URL, FRONT, LAWNS, SHEET, groundUrl, placeUrl } from './buildings';
import { extrasHtml, homesUrl } from './homes';
import { DISTRICTS, WIDTH, sideShift, signAt, type District, type Lot, type Point } from './layout';
import { SPOTS } from './places';

/** The city: a district for each girl, with the first at the bottom, and a place in it for each level. It ends with the chapter the player has reached. */
export function mapHtml(stars: number[]): string {
  const open = CHAPTERS.slice(0, Math.floor(stars.length / CHAPTER) + 1);
  const districts = open.map(({ brings }, c) => {
    const first = c * CHAPTER;
    const district = DISTRICTS[c];
    const name = t('Chapter {n}: {name}', { n: c + 1, name: girlFor(first + 1)!.name });
    const sign = `<h2 id="chapter${c + 1}" style="--y:${signAt(c)}">${name}<small>${t('New: {what}', { what: tr(brings).toLocaleLowerCase(language()) })}</small></h2>`;
    const levels = district.stops.map((stop, i) => levelHtml(first + i, stars, stop, district.lots[i])).join('');
    return `<section style="--high:${district.height};--lawn:var(--lawn${c % LAWNS.length});--shift:${sideShift(c)}">${groundHtml(district, stars.length - first + 1)}${sign}<ol aria-labelledby="chapter${c + 1}">${levels}</ol></section>`;
  });
  return extrasHtml(new Set(DISTRICTS.slice(0, open.length).flatMap(({ extras }) => extras.map(({ what }) => what)))) + districts.join('');
}

/** The road through a district, pink as far as the player has come, and the homes and trees around it. */
function groundHtml({ height, roads, extras }: District, reached: number): string {
  const line = (d: string, color: string, width: number, more = '') => `<path d="${d}" stroke="${color}" stroke-width="${width}" ${more}/>`;
  const all = roads.join('');
  const walked = roads.slice(0, Math.max(0, reached)).join('');
  const homes = extras.map(({ x, y, what }) => `<use href="#${what}" x="${Math.round(x)}" y="${Math.round(height - y)}"/>`).join('');
  return `<svg class="ground" viewBox="0 0 ${WIDTH} ${height}" aria-hidden="true"><g fill="none" stroke-linecap="round">${line(all, '#c98fb8', 36)}${line(all, '#fff', 32)}${line(all, '#e3cdec', 24)}${walked && line(walked, '#ff5fa2', 24)}${line(all, '#fff', 3.5, 'stroke-dasharray="8 10"')}</g>${homes}</svg>`;
}

function levelHtml(i: number, stars: number[], stop: Point, lot: Lot): string {
  const state = i < stars.length ? 'beaten' : i === stars.length ? 'next' : 'locked';
  const last = i % CHAPTER === CHAPTER - 1;
  const name = tr(SPOTS[i].name);
  const label = `${t('Level {n}', { n: i + 1 })}, ${name}${last ? `, ${t('the hardest')}` : ''}, ${state === 'beaten' ? t('{n} of 3 stars', { n: stars[i] }) : t(state === 'next' ? 'play now' : 'locked')}`;
  // The drawing hangs from its bottom corner. A place that is nearer covers one that is further up.
  const [x, y] = [lot.x - stop.x - SHEET.x * lot.scale, stop.y - lot.y - (SHEET.y - FRONT) * lot.scale].map(Math.round);
  const depth = 1000 + Math.round((DISTRICTS[Math.floor(i / CHAPTER)].bottom + lot.y) / -50 + 900);
  return `<li class="${state}${last ? ' last' : ''}" style="--x:${stop.x};--y:${Math.round(stop.y)}"><button type="button" data-level="${i + 1}" aria-label="${label}" ${state === 'locked' ? 'disabled' : ''}><img alt="" style="--dx:${x};--dy:${y};--scale:${lot.scale};z-index:${depth}"><b>${i + 1}</b><span>${name}</span></button>${state === 'beaten' ? starsHtml(stars[i]) : ''}</li>`;
}

/** Gives the map its ground, once. */
export function layGround(path: HTMLElement) {
  LAWNS.forEach((lawn, i) => path.style.setProperty(`--lawn${i}`, `url("${groundUrl(lawn)}")`));
  path.style.setProperty('--homes', `url("${homesUrl()}")`);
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
