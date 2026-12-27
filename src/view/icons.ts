/** Finished art, cut from the icon sheet. Each file is a square that its icon fills from edge to edge. */
const FILES = import.meta.glob<string>('./icons/*.webp', { eager: true, query: '?url', import: 'default' });

export type IconName =
  | 'rose' | 'coffee' | 'letter' | 'chocolates' | 'teddy' | 'ticket'
  | 'hammer' | 'switch' | 'mixtape' | 'moves' | 'unlimited'
  | 'arrow' | 'firework' | 'balloon' | 'heart' | 'star';

const urlOf = (name: IconName) => FILES[`./icons/${name}.webp`];

/** An icon in a drawing: the corner and size of its square, and a turn about its middle in degrees. */
interface Icon {
  icon: IconName;
  x: number;
  y: number;
  size: number;
  turn: number;
}

/** A drawing in layers, from the back to the front: SVG markup, or icons. */
export type Art = (string | Icon)[];

/** An icon centred on a point. By default it fills the 100x100 square that everything is drawn on. */
export const icon = (name: IconName, size = 100, x = 50, y = 50, turn = 0): Icon => ({ icon: name, x: x - size / 2, y: y - size / 2, size, turn });

/** The same drawing, smaller and moved. */
export const shift = (art: Art, x: number, y: number, scale: number): Art =>
  art.map((layer) =>
    typeof layer === 'string'
      ? `<g transform="translate(${x} ${y}) scale(${scale})">${layer}</g>`
      : { ...layer, x: x + layer.x * scale, y: y + layer.y * scale, size: layer.size * scale },
  );

/** The drawing as markup, for the page. */
export const markup = (art: Art) =>
  art
    .map((layer) => {
      if (typeof layer === 'string') return layer;
      const { icon: name, x, y, size, turn } = layer;
      return `<image href="${urlOf(name)}" x="${x}" y="${y}" width="${size}" height="${size}"${turn ? ` transform="rotate(${turn} ${x + size / 2} ${y + size / 2})"` : ''}/>`;
    })
    .join('');

export async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

const loaded = new Map<IconName, Promise<HTMLImageElement>>();
export function loadIcon(name: IconName) {
  if (!loaded.has(name)) loaded.set(name, loadImage(urlOf(name)));
  return loaded.get(name)!;
}
