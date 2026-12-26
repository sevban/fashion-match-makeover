import { CHAPTER } from '../core/shop';
import { AD_ICON, CLOSE_ICON, DOWNLOAD_ICON, MORE_ICON } from '../ui';
import type { Girl } from './girls';
import { GIRLS } from './girls';
import { SCENES } from './scenes';
import { endingFor, girlFor, pictureFor, portrait, sceneFor } from './story';

/** What a level ends with: its picture and caption, or the caption alone while there is no picture. */
export function photoHtml(level: number): string {
  const picture = pictureFor(level);
  const text = sceneFor(level)?.text ?? '';
  if (!text) return '';
  return `<figure class="photo${picture ? '' : ' words'}">${picture ? `<img src="${picture}" alt="">` : ''}<figcaption>${text}</figcaption></figure>`;
}

/** The animation that ends a girl's story, or nothing if this level has none. With reduced motion it is the level's picture. */
export function endingHtml(level: number): string {
  const ending = endingFor(level);
  if (!ending) return '';
  return `<h2>You and ${girlFor(level)!.name}</h2><figure class="photo ending"><picture><source media="(prefers-reduced-motion: reduce)" srcset="${pictureFor(level)}"><img src="${ending}" alt=""></picture></figure>`;
}

/** The next girl, once the last level of a chapter is beaten. `soon` means her levels aren't in the game yet. */
export function meetHtml(girl: Girl, from: number, soon: boolean): string {
  return `<h2>Meet ${girl.name}</h2><figure class="photo"><img src="${portrait(girl)}" alt=""><figcaption><b>${girl.job}, ${girl.age}</b>${girl.about}</figcaption></figure>
    <p>${soon ? 'You unlocked her. Her levels are on the way.' : `You unlocked her. Her story starts at level ${from}.`}</p>`;
}

/** A small picture for the album, or the level number while there is none. */
function thumbnail(level: number): string {
  const picture = pictureFor(level);
  return picture ? `<img src="${picture}" alt="">` : `<b>${level}</b>`;
}

/** What the download button says. The ad icon means a video plays first. */
export const downloadHtml = (free: boolean) => `${free ? DOWNLOAD_ICON : AD_ICON}Download`;

/** Every picture so far at full size, each a pop-up of its own on a page of its own to scroll through. `free` are the ones that can be downloaded. */
export function swipeHtml(beaten: number, free: number[] = []): string {
  const two = (n: number) => String(n).padStart(2, '0');
  const slides = Array.from({ length: beaten }, (_, i) => {
    const level = i + 1;
    const picture = pictureFor(level);
    const name = girlFor(level)!.name;
    const ending = endingFor(level) ? '<button type="button" data-do="ending">Play ending</button>' : '';
    const download = picture ? `<button type="button" data-do="download"${free.includes(level) ? '' : ' aria-label="Download, after a video"'}>${downloadHtml(free.includes(level))}</button>` : '';
    const more = level < beaten ? `<button type="button" data-do="next" aria-label="Next photo">${MORE_ICON}</button>` : '';
    return `<li data-level="${level}"><article${picture ? '' : ' class="words"'}>${picture ? `<img src="${picture}" alt="">` : ''}${ending}<p>${sceneFor(level)!.text}</p>
      <div><b aria-label="${name}, photo ${(i % CHAPTER) + 1} of ${CHAPTER}">${two((i % CHAPTER) + 1)}/${CHAPTER}</b>${ending}${download}</div>
      <button type="button" data-do="close" aria-label="Close">${CLOSE_ICON}</button></article>${more}</li>`;
  });
  return `<ul id="swipe" tabindex="0" aria-label="Photos, scroll for more">${slides.join('')}</ul>`;
}

/** Every girl unlocked so far with her pictures, and a hint of who comes next. */
export function albumHtml(beaten: number): string {
  const parts = SCENES.flatMap((scenes, c) => {
    const first = c * CHAPTER + 1;
    if (beaten < first - 1) return [];
    const photos = scenes.map((_, i) => {
      const level = first + i;
      return level <= beaten
        ? `<li><button type="button" data-photo="${level}" aria-label="Picture from level ${level}">${thumbnail(level)}</button></li>`
        : `<li class="empty" aria-label="Beat level ${level} to see this">${level}</li>`;
    });
    return [`<h3>${GIRLS[c].name}</h3><ul class="album">${photos.join('')}</ul>`];
  });
  const next = Math.floor(beaten / CHAPTER) + 1;
  const hint = GIRLS[next] ? `<p>Beat level ${next * CHAPTER} to unlock the next girl.</p>` : '';
  return `<h2>Photos</h2><div id="album">${parts.join('')}</div>${hint}`;
}
