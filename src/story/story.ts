import { CHAPTER } from '../core/shop';
import { figure } from './figure';
import { GIRLS, type Girl } from './girls';
import { place } from './places';
import { PROPS } from './props';
import { SCENES, type Drawing, type Scene } from './scenes';

/**
 * The story knows levels only by their number, so levels can change without touching it.
 * A scene with no drawing yet shows its words alone.
 */
export const chapterOf = (level: number) => Math.ceil(level / CHAPTER);
export const girlFor = (level: number): Girl | undefined => GIRLS[chapterOf(level) - 1];
export const sceneFor = (level: number): Scene | undefined => SCENES[chapterOf(level) - 1]?.[(level - 1) % CHAPTER];

/** The girl whose story opens by beating this level: the next one, after the last level of a chapter. */
export const unlockedBy = (level: number): Girl | undefined => (level % CHAPTER === 0 ? girlFor(level + 1) : undefined);

/** Finished art: `pictures/7.webp` takes the place of the drawing after level 7. */
const FINAL = import.meta.glob<string>('./pictures/*.{webp,jpg,png,svg}', { eager: true, query: '?url', import: 'default' });

/** The animation that ends a girl's story, named by chapter: `endings/1.webp` plays after level 15. */
const ENDINGS = import.meta.glob<string>('./endings/*.webp', { eager: true, query: '?url', import: 'default' });

/** The address of the animation after the last level of a chapter, or null if there is none. */
export const endingFor = (level: number): string | null => (level % CHAPTER === 0 && ENDINGS[`./endings/${chapterOf(level)}.webp`]) || null;

const cache = new Map<string, string>();
/** Each picture is an image of its own, so the ids inside one can't clash with another's. */
function drawn(key: string, body: () => string): string {
  let url = cache.get(key);
  if (!url) {
    url = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="900" viewBox="0 0 360 300">${body()}</svg>`)}`;
    cache.set(key, url);
  }
  return url;
}

/** The address of the picture after a level, or null if there is none yet. */
export function pictureFor(level: number): string | null {
  const final = ['webp', 'jpg', 'png', 'svg'].map((type) => FINAL[`./pictures/${level}.${type}`]).find(Boolean);
  if (final) return final;
  const girl = girlFor(level);
  const scene = sceneFor(level);
  if (!girl || !scene?.place) return null;
  const drawing = scene as Drawing;
  return drawn(`level ${level}`, () => {
    const { back, front = '' } = place(drawing.place);
    const her = figure(girl.look, girl[drawing.outfit], drawing.mood, drawing.pose, drawing.prop && PROPS[drawing.prop], drawing.shades);
    return `${back}<g transform="translate(${drawing.x ?? 0} 0)">${her}</g>${front}`;
  });
}

/** A girl by herself, for when she is unlocked. */
export const portrait = (girl: Girl) =>
  drawn(girl.name, () => {
    const rays = Array.from({ length: 12 }, (_, i) => `<path d="M180 150L${(180 + 330 * Math.cos((i * Math.PI) / 6)).toFixed(1)} ${(150 + 330 * Math.sin((i * Math.PI) / 6)).toFixed(1)}L${(180 + 330 * Math.cos(((i + 0.5) * Math.PI) / 6)).toFixed(1)} ${(150 + 330 * Math.sin(((i + 0.5) * Math.PI) / 6)).toFixed(1)}z" fill="#ffb8d0"/>`).join('');
    return `<rect width="360" height="300" fill="#ff9fbf"/>${rays}${figure(girl.look, girl.work, 'smile', 'wave')}`;
  });
