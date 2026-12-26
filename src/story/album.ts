import { CHAPTER } from '../core/shop';
import type { Girl } from './girls';
import { GIRLS } from './girls';
import { SCENES } from './scenes';
import { pictureFor, portrait, sceneFor } from './story';

/** The picture after a level with its caption, or nothing if the level has none yet. */
export function photoHtml(level: number): string {
  const picture = pictureFor(level);
  const text = sceneFor(level)?.text ?? '';
  return picture ? `<figure class="photo"><img src="${picture}" alt=""><figcaption>${text}</figcaption></figure>` : '';
}

/** The next girl, once the last level of a chapter is beaten. `soon` means her levels aren't in the game yet. */
export function meetHtml(girl: Girl, from: number, soon: boolean): string {
  return `<h2>Meet ${girl.name}</h2><figure class="photo"><img src="${portrait(girl)}" alt=""><figcaption><b>${girl.job}, ${girl.age}</b>${girl.about}</figcaption></figure>
    <p>${soon ? 'You unlocked her. Her levels are on the way.' : `You unlocked her. Her story starts at level ${from}.`}</p>`;
}

/** Every girl unlocked so far with her pictures, and a hint of who comes next. */
export function albumHtml(beaten: number): string {
  const parts = SCENES.flatMap((scenes, c) => {
    const first = c * CHAPTER + 1;
    if (beaten < first - 1) return [];
    const photos = scenes.map((_, i) => {
      const level = first + i;
      return level <= beaten
        ? `<li><button type="button" data-photo="${level}" aria-label="Picture from level ${level}"><img src="${pictureFor(level)}" alt=""></button></li>`
        : `<li class="empty" aria-label="Beat level ${level} to see this">${level}</li>`;
    });
    return [`<h3>${GIRLS[c].name}</h3><ul class="album">${photos.join('')}</ul>`];
  });
  const next = Math.floor(beaten / CHAPTER) + 1;
  const hint = GIRLS[next] ? `<p>Beat level ${next * CHAPTER} to unlock the next girl.</p>` : '';
  return `<h2>Photos</h2><div id="album">${parts.join('')}</div>${hint}`;
}
