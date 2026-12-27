/**
 * Clear glass for the bar at the top of the album, after https://codepen.io/shingidad/pen/jEPxMgW. What is behind it shows almost sharp in the
 * middle, and is stretched along the rim as if through a thick lens. The styles use the filters made here as `url(#lens-...)`.
 */

/** How far the blur in the styles reaches past the glass, in points. */
const PAST = 30;
/** The furthest the rim bends what is behind it, and how wide the bent part is. */
const BEND = 15;
const RIM = 24;
const RADIUS = 26;

/** A picture whose red and green say how far to look sideways and up or down for what each point of the glass shows. */
function bends(width: number, height: number): string {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [width + PAST * 2, height + PAST * 2];
  const c = canvas.getContext('2d')!;
  const image = c.createImageData(canvas.width, canvas.height);
  const radius = Math.min(RADIUS, width / 2, height / 2);
  for (let row = 0; row < canvas.height; row++) {
    for (let col = 0; col < canvas.width; col++) {
      // From the middle of the glass, and from the nearest point of the line that its rounded corners turn about.
      const [x, y] = [col + 0.5 - canvas.width / 2, row + 0.5 - canvas.height / 2];
      const [ox, oy] = [Math.max(0, Math.abs(x) - (width / 2 - radius)), Math.max(0, Math.abs(y) - (height / 2 - radius))];
      const out = Math.hypot(ox, oy);
      const depth = radius - out;
      const bend = depth < 0 || !out ? 0 : BEND * Math.max(0, 1 - depth / RIM) ** 2.5;
      image.data.set([127.5 - ((Math.sign(x) * ox) / (out || 1)) * (bend / BEND) * 127.5, 127.5 - ((Math.sign(y) * oy) / (out || 1)) * (bend / BEND) * 127.5, 128, 255], (row * canvas.width + col) * 4);
    }
  }
  c.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/** Keeps a filter called `lens-<name>` in the shape of a piece of glass. Only Chrome and its relatives can bend what is behind an element. */
export function layLens(glass: HTMLElement, name: string) {
  if (!/Chrome\/\d/.test(navigator.userAgent)) return;
  document.documentElement.dataset.lens = '';
  const holder = document.createElement('div');
  document.body.append(holder);
  let last = '';
  new ResizeObserver(() => {
    const [width, height] = [Math.round(glass.offsetWidth), Math.round(glass.offsetHeight)];
    if (!width || !height || last === `${width} ${height}`) return;
    last = `${width} ${height}`;
    holder.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="lens-${name}" filterUnits="userSpaceOnUse" x="0" y="0" width="${width + PAST * 2}" height="${height + PAST * 2}" color-interpolation-filters="sRGB"><feImage href="${bends(width, height)}" x="0" y="0" width="${width + PAST * 2}" height="${height + PAST * 2}" result="bends"/><feDisplacementMap in="SourceGraphic" in2="bends" scale="${BEND * 2}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
  }).observe(glass);
}
