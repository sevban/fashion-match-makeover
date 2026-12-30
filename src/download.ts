import { t } from './lang';

interface Downloads {
  save(file: { filename: string; data: Blob }): Promise<unknown>;
}
declare global {
  interface Window {
    /** Only there while the game runs as a claude.ai artifact, which blocks ordinary downloads. */
    claude?: { use?(name: 'downloads'): Promise<Downloads | null> };
  }
}

/** A claude.ai artifact runs in a frame, where ordinary downloads do nothing and show no error. */
const framed = window.self !== window.top;

let asked: Promise<Downloads | null> | undefined;
/** The way to save inside claude.ai. The first answer can be slow, so opening a photo asks for it ahead of the tap. */
export function prepare(): Promise<Downloads | null> | undefined {
  asked ??= window.claude?.use?.('downloads').catch(() => null);
  return asked;
}
const WAIT_MS = 15_000;
const late = () => new Promise<null>((resolve) => setTimeout(resolve, WAIT_MS, null));

/** The picture as a JPEG, which every phone gallery opens. The drawings are SVG, and most of the art is WebP. */
async function jpeg(url: string): Promise<Blob> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  canvas.getContext('2d')!.drawImage(image, 0, 0);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/jpeg', 0.92));
}

const BLOCKED = 'This app can’t save files. Open the game in your phone’s browser to download.';
/** What to tell the player when claude.ai didn't save the file. */
function reason(thing: 'photo' | 'video', code = 'unknown'): string {
  if (code === 'declined') return t('Download cancelled.');
  if (code === 'rate_limited') return t('Wait a moment, then try again.');
  if (/unavailable|granted|capability/.test(code)) return `${t(BLOCKED)} (${code})`;
  return `${t(`The ${thing} didn’t save. Try again.`)} (${code})`;
}

/** Saves a picture to the player's device, and says how that went in words for the player. */
export const downloadPhoto = (url: string, name: string) => download('photo', `${name}.jpg`, () => jpeg(url));

/** Saves an ending as the file it is, an MP4 or an animated WebP. */
export const downloadEnding = (url: string, name: string, type: 'mp4' | 'webp') =>
  download('video', `${name}.${type}`, async () => {
    const file = await fetch(url);
    if (!file.ok) throw new Error('No video');
    return file.blob();
  });

async function download(thing: 'photo' | 'video', filename: string, read: () => Promise<Blob>): Promise<string> {
  let data: Blob;
  try {
    data = await read();
  } catch {
    return reason(thing, 'file');
  }
  const host = prepare();
  if (host || framed) {
    const downloads = await Promise.race([host ?? null, late()]);
    if (!downloads) return reason(thing, 'unavailable');
    return downloads.save({ filename, data }).then(() => t(thing === 'photo' ? 'Photo saved.' : 'Video saved.'), (error) => reason(thing, error?.code));
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(data);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  return t('Download started.');
}
