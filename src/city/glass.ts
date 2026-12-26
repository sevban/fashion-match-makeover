import { blend } from './canvas';

/** Glass of one colour. The light falls from the upper left and gathers at the bottom. */
interface Glass {
  top: string; low: string;
  /** The light that gathers at the bottom. */
  glow: string;
  /** What the edge bends into view: darker glass, or the colours of a prism. */
  edge: string;
  rim: string;
}

const PINK: Glass = { top: '#f0246f', low: '#ff5f9c', glow: '#ffc9a8', edge: '#b0064e', rim: '#ffffff' };
const CLEAR: Glass = { top: '#ffffffb0', low: '#ffffffcc', glow: '#ffffff', edge: '#a58fd0', rim: '#ffffff' };
const GOLD: Glass = { top: '#ffb31f', low: '#ffd23f', glow: '#fffbd0', edge: '#d9760a', rim: '#ffffff' };
const GOLD_RIM = '#ffc72e';

/** The glass under each kind of level number. The last level of a chapter has a gold rim. */
export const GLASS: Record<string, Glass> = {
  beaten: PINK, 'beaten-last': { ...PINK, rim: GOLD_RIM },
  locked: CLEAR, 'locked-last': { ...CLEAR, rim: GOLD_RIM },
  next: GOLD,
};

export function paintGlass(c: CanvasRenderingContext2D, { top, low, glow, edge, rim }: Glass) {
  const circle = (y: number, radius: number) => c.arc(0, y, radius, 0, Math.PI * 2);
  const disc = (radius: number, fill: CanvasGradient) => {
    c.fillStyle = fill;
    c.beginPath();
    circle(0, radius);
    c.fill();
  };
  const arc = (radius: number, from: number, to: number, width: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, 0, radius, from * Math.PI, to * Math.PI);
    c.stroke();
  };

  disc(0.96, blend(c.createLinearGradient(0, -1, 0, 1), [[0.1, top], [0.9, low]]));
  c.save();
  c.scale(1, 0.62);
  c.translate(0, 1.25);
  c.fillStyle = blend(c.createRadialGradient(0, 0, 0, 0, 0, 0.8), [[0, glow], [1, `${glow}00`]]);
  c.beginPath();
  c.ellipse(0, -1.25, 0.96, 0.96 / 0.62, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
  // The edge bends what is behind it, so it is darker, and its lower half catches a little of every colour.
  disc(0.96, blend(c.createRadialGradient(0, 0.05, 0.66, 0, 0, 0.96), [[0, `${edge}00`], [0.7, `${edge}40`], [1, `${edge}c0`]]));
  arc(0.85, 0.02, 0.2, 0.07, '#ffe9a0b0');
  arc(0.85, 0.7, 0.86, 0.07, '#a9d8ffb0');

  // A window mirrored in the upper edge, with a sharp lower side.
  c.save();
  c.beginPath();
  circle(0, 0.84);
  c.clip();
  c.fillStyle = blend(c.createLinearGradient(-0.7, -0.7, 0.75, -0.2), [[0, '#fffffff2'], [0.5, '#ffffff8c'], [1, '#ffffff40']]);
  c.beginPath();
  c.rect(-1, -1, 2, 2);
  circle(0.42, 0.98);
  c.fill('evenodd');
  c.restore();
  // Light that leaves through the lower edge.
  arc(0.83, 0.24, 0.46, 0.09, '#ffffffe6');
  arc(0.83, 0.54, 0.58, 0.08, '#ffffffb0');
  arc(0.96, 0, 2, 0.055, rim);
}
