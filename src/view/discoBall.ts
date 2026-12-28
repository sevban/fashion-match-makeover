import { Container, Graphics, Sprite } from 'pixi.js';
import { ballCapTexture, ballShadeTexture } from './art';

const BANDS = 10;
/** Tiles round the middle band. The others have fewer, so that all are about as wide. */
const AROUND = 22;
/** How much of its place a tile fills. The rest is the line between tiles. */
const FILLS = 0.86;
const LINE = 0x7a3aa0;
/** The colours of the icon's tiles, as red, green and blue. */
const COLORS = [[240, 120, 214], [214, 84, 200], [122, 222, 236], [84, 176, 214], [150, 96, 200], [250, 200, 84], [248, 176, 226], [196, 240, 248]];
/** Towards the lamp, up and to the left of the player. A tile that faces it flashes. */
const LAMP = [-0.42, -0.5, 0.757];

interface Tile {
  /** The angles between which it lies, up and down and around. */
  top: number;
  bottom: number;
  from: number;
  to: number;
  color: number[];
}

const TILES: Tile[] = Array.from({ length: BANDS }, (_, band) => {
  const high = Math.PI / BANDS;
  const middle = -Math.PI / 2 + (band + 0.5) * high;
  const count = Math.max(5, Math.round(AROUND * Math.cos(middle)));
  const wide = (Math.PI * 2) / count;
  return Array.from({ length: count }, (_, i): Tile => ({
    top: middle - (high / 2) * FILLS,
    bottom: middle + (high / 2) * FILLS,
    from: (i - FILLS / 2) * wide,
    to: (i + FILLS / 2) * wide,
    // Looks random, and is the same every time.
    color: COLORS[Math.floor(Math.abs(Math.sin(i * 12.9 + band * 78.2) * 43758.5)) % COLORS.length],
  }));
}).flat();

/** A disco ball that turns like a real one: its tiles come round from one side and go out of sight at the other. */
export class DiscoBall extends Container {
  private tiles = new Graphics();

  /** `radius` is without the cap that it hangs by. */
  constructor(private radius: number) {
    super();
    const cap = new Sprite({ texture: ballCapTexture(), anchor: { x: 0.5, y: 1 }, y: -radius * 0.96 });
    cap.setSize(radius * 0.44, radius * 0.42);
    const shade = new Sprite({ texture: ballShadeTexture(), anchor: 0.5 });
    shade.setSize(radius * 2);
    this.addChild(new Graphics().circle(0, 0, radius).fill(LINE), this.tiles, shade, cap);
    this.turn(0);
  }

  /** Show it turned this far, in radians. */
  turn(angle: number) {
    const { tiles, radius } = this;
    // A little inside the edge, which stays as an outline.
    const r = radius * 0.965;
    tiles.clear();
    for (const { top, bottom, from, to, color } of TILES) {
      const middle = (from + to) / 2 + angle;
      if (Math.cos(middle) < -0.1) continue;
      // Tiles stop at the edge of the side that shows.
      const turned = [from, to].map((a) => {
        const out = Math.atan2(Math.sin(a + angle), Math.cos(a + angle));
        return Math.max(-Math.PI / 2, Math.min(Math.PI / 2, out));
      });
      if (turned[1] <= turned[0]) continue;
      const [left, right] = turned.map(Math.sin);
      const [wideTop, wideBottom, y0, y1] = [Math.cos(top) * r, Math.cos(bottom) * r, Math.sin(top) * r, Math.sin(bottom) * r];
      const up = (top + bottom) / 2;
      const facing = Math.cos(up) * Math.sin(middle) * LAMP[0] + Math.sin(up) * LAMP[1] + Math.cos(up) * Math.cos(middle) * LAMP[2];
      const flash = Math.max(0, (facing - 0.93) / 0.07) ** 2;
      const [red, green, blue] = color.map((c) => Math.round(c + (255 - c) * Math.min(1, flash)));
      tiles.poly([left * wideTop, y0, right * wideTop, y0, right * wideBottom, y1, left * wideBottom, y1]).fill((red << 16) | (green << 8) | blue);
    }
  }
}
