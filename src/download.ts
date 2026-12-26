interface Downloads {
  save(file: { filename: string; data: Blob }): Promise<unknown>;
}
declare global {
  interface Window {
    /** Only there while the game runs as a claude.ai artifact, which blocks ordinary downloads. */
    claude?: { use?(name: 'downloads'): Promise<Downloads | null> };
  }
}

// Asked for at the start, because the answer can be slow and a save should follow the tap.
const host = window.claude?.use?.('downloads').catch(() => null);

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

/** Saves a picture to the player's device. Rejects if it can't, or if the player says no. */
export async function download(url: string, name: string): Promise<void> {
  const data = await jpeg(url);
  const filename = `${name}.jpg`;
  if (host) {
    const downloads = await host;
    if (!downloads) throw new Error('Downloads are blocked here');
    await downloads.save({ filename, data });
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(data);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
