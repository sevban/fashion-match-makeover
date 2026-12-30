import { CHAPTER } from '../core/shop';
import { t, tr } from '../lang';
import { AD_ICON, CLOSE_ICON, DOWNLOAD_ICON, MORE_ICON } from '../ui';
import type { Girl } from './girls';
import { GIRLS } from './girls';
import { endingFor, girlFor, pictureFor, portrait, sceneFor, type Animation } from './story';

/** A blurred copy of a picture, for the space beside it on a screen of another shape. */
const behindHtml = (picture: string) => `<img class="behind" src="${picture}" alt="" decoding="sync">`;

/** What a level opens on: its picture with the caption under it, or the caption in the picture's place while there is none. `rest` goes under them. */
export function sceneHtml(level: number, rest: string): string {
  const picture = pictureFor(level);
  const text = tr(sceneFor(level)?.text ?? '');
  // It is drawn together with the screen, so the screen never opens without it.
  const top = picture ? `${behindHtml(picture)}<img src="${picture}" alt="" decoding="sync">` : `<p>${text}</p>`;
  return `<div class="scene">${top}</div><div class="sheet">${picture ? `<p class="caption">${text}</p>` : ''}${rest}</div>`;
}

/** An animation that plays by itself, over and over, without sound. */
export const playingHtml = ({ url, video }: Animation) =>
  video ? `<video src="${url}" autoplay muted loop playsinline disablepictureinpicture aria-hidden="true"></video>` : `<img src="${url}" alt="" decoding="sync">`;

/** The animation that ends a girl's story, or nothing if this level has none. With reduced motion it is the level's picture. */
export function endingHtml(level: number): string {
  const ending = endingFor(level);
  if (!ending) return '';
  const picture = pictureFor(level)!;
  return `<div class="scene ending">${behindHtml(picture)}<img class="calm" src="${picture}" alt="" decoding="sync">${playingHtml(ending)}</div><div class="sheet"><h2>${t('You and {name}', { name: girlFor(level)!.name })}</h2></div>`;
}

/** The next girl, once the last level of a chapter is beaten. `soon` means her levels aren't in the game yet. */
export function meetHtml(girl: Girl, from: number, soon: boolean): string {
  return `<h2>${t('Meet {name}', { name: girl.name })}</h2><figure class="photo"><img src="${portrait(girl)}" alt=""><figcaption><b>${tr(girl.job)}, ${girl.age}</b>${tr(girl.about)}</figcaption></figure>
    <p>${soon ? t('You unlocked her. Her levels are on the way.') : t('You unlocked her. Her story starts at level {n}.', { n: from })}</p>`;
}

/** A small picture for the album, or the level number while there is none. */
function thumbnail(level: number): string {
  const picture = pictureFor(level);
  return picture ? `<img src="${picture}" alt="" loading="lazy">` : `<b>${level}</b>`;
}

/** What the download button says. The ad icon means a video plays first. */
export const downloadHtml = (free: boolean) => `${free ? DOWNLOAD_ICON : AD_ICON}${t('Download')}`;
const downloadButton = (free: boolean) => `<button type="button" data-do="download"${free ? '' : ` aria-label="${t('Download, after a video')}"`}>${downloadHtml(free)}</button>`;

/** One girl's pictures so far at full size, each a pop-up of its own on a page of its own to scroll through. `free` are the ones that can be downloaded. */
export function swipeHtml(chapter: number, beaten: number, free: number[] = []): string {
  const two = (n: number) => String(n).padStart(2, '0');
  const levels = levelsOf(chapter).filter((level) => level <= beaten);
  const slides = levels.map((level, i) => {
    const picture = pictureFor(level);
    const name = girlFor(level)!.name;
    const download = picture ? downloadButton(free.includes(level)) : '';
    const more = i < levels.length - 1 ? `<button type="button" data-do="next" aria-label="${t('Next photo')}">${MORE_ICON}</button>` : '';
    return `<li data-level="${level}"><article${picture ? '' : ' class="words"'}>${picture ? `<img src="${picture}" alt="">` : ''}<p>${tr(sceneFor(level)!.text)}</p>
      <div><b aria-label="${t('{name}, photo {n} of {all}', { name, n: i + 1, all: CHAPTER })}">${two(i + 1)}/${CHAPTER}</b>${download}</div>
      <button type="button" data-do="close" aria-label="${t('Close')}">${CLOSE_ICON}</button></article>${more}</li>`;
  });
  return `<ul id="swipe" tabindex="0" aria-label="${t('Album, scroll for more')}">${slides.join('')}</ul>`;
}

/** The animation that ends a girl's story, in a pop-up of its own with the same white edge all round. `free` means it can be downloaded. */
export const filmHtml = (chapter: number, free = false) =>
  `<div id="swipe" tabindex="-1"><article class="film">${playingHtml(endingFor(chapter * CHAPTER)!)}
    <div>${downloadButton(free)}</div>
    <button type="button" data-do="close" aria-label="${t('Close')}">${CLOSE_ICON}</button></article></div>`;

/** The levels of a girl's story, first to last. */
const levelsOf = (chapter: number) => Array.from({ length: CHAPTER }, (_, i) => (chapter - 1) * CHAPTER + 1 + i);

/** Every girl unlocked so far as the cover of her album, and how to unlock the next one without saying who she is. */
export function girlsHtml(beaten: number): string {
  const open = Math.min(Math.floor(beaten / CHAPTER) + 1, GIRLS.length);
  const covers = GIRLS.slice(0, open).map((girl, i) => {
    const first = i * CHAPTER + 1;
    const seen = Math.min(beaten - first + 1, CHAPTER);
    // The cover is her first picture. Before that there is only her initial.
    const cover = seen ? `<img src="${pictureFor(first) ?? portrait(girl)}" alt="" loading="lazy">` : `<i aria-hidden="true">${girl.name[0]}</i>`;
    return `<li><button type="button" data-girl="${i + 1}">${cover}<b>${girl.name}</b><span aria-label="${t('{n} of {all} photos', { n: seen, all: CHAPTER })}">${seen}/${CHAPTER}</span></button></li>`;
  });
  if (open < GIRLS.length) covers.push(`<li class="secret"><i aria-hidden="true">?</i><span>${t('Beat level {n} to meet her', { n: open * CHAPTER })}</span></li>`);
  return `<ul class="girls">${covers.join('')}</ul>`;
}

/** One girl's pictures so far, with a gap for each one still to come. Once she has them all, her ending can be played below them. */
export function albumHtml(chapter: number, beaten: number): string {
  const photos = levelsOf(chapter).map((level) =>
    level <= beaten
      ? `<li><button type="button" data-photo="${level}" aria-label="${t('Picture from level {n}', { n: level })}">${thumbnail(level)}</button></li>`
      : `<li class="empty" aria-label="${t('Beat level {n} to see this', { n: level })}">${level}</li>`,
  );
  const last = chapter * CHAPTER;
  const ending = beaten >= last && endingFor(last) ? `<button type="button" data-ending>${t('Play ending')}</button>` : '';
  return `<ul class="album">${photos.join('')}</ul>${ending}`;
}
