import { CHAPTER } from '../core/shop';
import { endingFor, pictureFor } from './story';

/** The pictures are files of their own, so each is loaded ahead of the moment it shows. They are kept so that the browser has them at hand. */
const pictures = new Map<number, Promise<unknown>>();
let video: HTMLVideoElement | undefined;

/** Loads the picture a level opens on, and resolves once it can be drawn at once. */
export function loadPicture(level: number): Promise<unknown> {
  const url = pictureFor(level);
  if (!url) return Promise.resolve();
  let loading = pictures.get(level);
  if (!loading) {
    const image = new Image();
    image.src = url;
    // Without a connection the game goes on without the picture, and tries again the next time.
    loading = image.decode().then(() => image, () => pictures.delete(level));
    pictures.set(level, loading);
  }
  return loading;
}

/** While a level is played, loads what comes after it: the next picture, and the ending of the story if this is its last level. */
export function loadAfter(level: number) {
  void loadPicture(level + 1);
  const ending = level % CHAPTER ? null : endingFor(level);
  if (!ending) return;
  if (ending.video) {
    video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    video.src = ending.url;
  } else new Image().src = ending.url;
}

const WAIT_MS = 6000;
/** The picture, or a few seconds without it on a very slow connection. It then appears once it has loaded. */
export const pictureReady = (level: number) => Promise.race([loadPicture(level), new Promise((done) => setTimeout(done, WAIT_MS))]);
