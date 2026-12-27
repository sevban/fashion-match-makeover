/**
 * Paints what is behind the bar at the top. WebGL can't read the page, so this draws the same things again on a canvas:
 * the city of the map, or the gradient behind everything else.
 */
import BACKDROP from './backdrop.svg';

/** A part of what is behind the glass, in points from the top of the scenery. */
export interface Part { left: number; top: number; width: number; height: number }

const pictures = new Map<string, HTMLImageElement>();
/** A picture by its address. It is null until it has loaded. */
function pictureOf(url: string): HTMLImageElement | null {
  let image = pictures.get(url);
  if (!image) {
    image = new Image();
    image.src = url;
    pictures.set(url, image);
  }
  return image.complete && image.naturalWidth ? image : null;
}
const urlIn = (background: string) => /url\("([^"]+)"\)/.exec(background)?.[1];

const grounds = new Map<Element, string>();
/** The roads, homes and trees of a district as a picture of their own, with the drawings that they refer to. */
function groundOf(section: Element, streets: Element): string {
  let url = grounds.get(section);
  if (!url) {
    const svg = section.querySelector('.ground')!;
    const defs = streets.querySelector('defs')!.outerHTML;
    const [, , width, height] = svg.getAttribute('viewBox')!.split(' ');
    const art = `<svg xmlns="http://www.w3.org/2000/svg" width="${Number(width) * 2}" height="${Number(height) * 2}" viewBox="0 0 ${width} ${height}">${defs}${svg.innerHTML}</svg>`;
    url = URL.createObjectURL(new Blob([art], { type: 'image/svg+xml' }));
    grounds.set(section, url);
  }
  return url;
}

/** Forgets the districts, for when the map is drawn anew. */
export function forgetGrounds() {
  for (const url of grounds.values()) {
    URL.revokeObjectURL(url);
    pictures.delete(url);
  }
  grounds.clear();
}

/** Paints a part of the city. Returns whether every picture in it had loaded. */
export function paintCity(c: CanvasRenderingContext2D, streets: HTMLElement, part: Part): boolean {
  let whole = true;
  const origin = streets.getBoundingClientRect();
  const boxOf = (element: Element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { x: left - part.left, y: top - origin.top - part.top, width, height };
  };
  const inside = ({ y, height }: { y: number; height: number }) => y < part.height && y + height > 0;
  const draw = (url: string | undefined, x: number, y: number, width: number, height: number) => {
    const image = url ? pictureOf(url) : null;
    if (image) c.drawImage(image, x, y, width, height);
    else whole = false;
  };
  /** Repeats a picture from a corner on, over a box. */
  const repeat = (url: string | undefined, x: number, y: number, width: number, height: number, bottom: number) => {
    while (x > 0) x -= width;
    while (y > 0) y -= height;
    for (; y < Math.min(part.height, bottom); y += height) {
      if (y + height > 0) for (let at = x; at < part.width; at += width) draw(url, at, y, width, height);
    }
  };
  /** A number, a name or a sign: its background, and its words in the middle. */
  const plate = (element: HTMLElement) => {
    const box = boxOf(element);
    if (!inside(box)) return;
    const style = getComputedStyle(element);
    const url = urlIn(style.backgroundImage);
    if (url) draw(url, box.x, box.y, box.width, box.height);
    else {
      c.fillStyle = style.backgroundColor;
      c.beginPath();
      c.roundRect(box.x, box.y, box.width, box.height, Math.min(parseFloat(style.borderRadius) || 0, box.height / 2));
      c.fill();
    }
    const lines = [...element.childNodes].filter((node) => node.textContent);
    lines.forEach((line, i) => {
      const { font, color } = line instanceof HTMLElement ? getComputedStyle(line) : style;
      c.font = font;
      c.fillStyle = color;
      c.fillText(line.textContent!, box.x + box.width / 2, box.y + (box.height * (i + 0.5)) / lines.length + 1);
    });
  };
  c.textAlign = 'center';
  c.textBaseline = 'middle';

  const middle = origin.left - part.left + origin.width / 2;
  const unit = Math.min(innerWidth, 460) / 400;
  const sections = [...streets.querySelectorAll('section')].map((section) => ({ section, box: boxOf(section) }));
  const clouds = urlIn(getComputedStyle(streets, '::after').backgroundImage);
  for (const { section, box } of sections) {
    if (!inside(box)) continue;
    const bottom = box.y + box.height;
    c.save();
    c.beginPath();
    c.rect(0, box.y, part.width, box.height);
    c.clip();
    repeat(urlIn(getComputedStyle(section).backgroundImage), middle - 180 * unit, bottom - 216 * unit, 360 * unit, 216 * unit, bottom);
    const side = middle - 205 * unit;
    if (side > 0) {
      c.save();
      c.beginPath();
      c.rect(0, 0, side, part.height);
      c.rect(part.width - side, 0, side, part.height);
      c.clip();
      repeat(urlIn(getComputedStyle(section, '::before').backgroundImage), middle - 360 * unit, bottom - 432 * unit, 720 * unit, 432 * unit, bottom);
      c.restore();
    }
    c.restore();
    draw(groundOf(section, streets), middle - 200 * unit, box.y, 400 * unit, box.height);
  }
  // Clouds hang where a district ends, behind every building.
  for (const { box } of sections) {
    const y = box.y - 45 * unit;
    if (inside({ y, height: 90 * unit })) for (let x = ((middle - 180 * unit) % (360 * unit)) - 360 * unit; x < part.width; x += 360 * unit) draw(clouds, x, y, 360 * unit, 90 * unit);
  }
  for (const { section, box } of sections) {
    if (!inside({ y: box.y - 200, height: box.height + 400 })) continue;
    const near = [...section.querySelectorAll('li')].filter((level) => inside({ y: boxOf(level).y - 260, height: 520 }));
    for (const level of near) {
      const image = level.querySelector('img')!;
      const at = boxOf(image);
      if (inside(at)) draw(image.getAttribute('src') ?? undefined, at.x, at.y, at.width, at.height);
    }
    for (const level of near) {
      for (const element of level.querySelectorAll<HTMLElement>('button > :is(b, span)')) plate(element);
      for (const star of level.querySelectorAll('.stars svg')) {
        const at = boxOf(star);
        if (!inside(at)) continue;
        const { fill, stroke } = getComputedStyle(star);
        const [, , size] = star.getAttribute('viewBox')!.split(' ').map(Number);
        c.save();
        c.translate(at.x, at.y);
        c.scale(at.width / size, at.width / size);
        const shape = new Path2D(star.querySelector('path')!.getAttribute('d')!);
        c.fillStyle = fill;
        c.strokeStyle = stroke;
        c.lineWidth = 2;
        c.fill(shape);
        c.stroke(shape);
        c.restore();
      }
    }
    const sign = section.querySelector('h2');
    if (sign) plate(sign);
  }
  return whole;
}

/** Paints the gradient behind everything, the same as `body::before` in the styles. */
export function paintBackdrop(c: CanvasRenderingContext2D, part: Part): boolean {
  const [w, h] = [innerWidth, innerHeight];
  c.save();
  c.translate(-part.left, -part.top);
  const fill = (gradient: CanvasGradient, stops: [number, string][]) => {
    for (const [at, color] of stops) gradient.addColorStop(at, color);
    c.fillStyle = gradient;
  };
  fill(c.createLinearGradient(0, 0, 0, h), [[0, '#ff72bd'], [0.42, '#ff9fcf'], [0.74, '#ffc4dc'], [1, '#ffd9cf']]);
  c.fillRect(0, 0, w, h);
  const glow = (x: number, y: number, rx: number, ry: number, color: string, alpha: number) => {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    fill(c.createRadialGradient(0, 0, 0, 0, 0, 1), [[0, `rgba(${color}, ${alpha})`], [1, `rgba(${color}, 0)`]]);
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  glow(0, h * 0.3, w * 0.8, h * 0.34, '255, 205, 165', 0.6);
  glow(w, 0, w * 0.9, h * 0.4, '202, 214, 255', 0.75);
  const image = pictureOf(BACKDROP);
  if (image) {
    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    const [iw, ih] = [image.naturalWidth * scale, image.naturalHeight * scale];
    c.drawImage(image, (w - iw) / 2, h - ih, iw, ih);
  }
  c.restore();
  return !!image;
}
