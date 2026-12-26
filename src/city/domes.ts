/** The colours that a polished metal dome mirrors, and those around its rim. */
interface Metal {
  top: string; middle: string; low: string;
  /** The pools of light at the top and at the bottom. */
  shine: string; glow: string;
  /** What the sides mirror. */
  left: string; right: string;
  rim: [light: string, dark: string, cool: string];
}

const GOLD_RIM: Metal['rim'] = ['#ffeb9c', '#c27a08', '#ffc72e'];
const PINK: Metal = { top: '#ff3fd0', middle: '#8a0f6c', low: '#f224b4', shine: '#ff9cf4', glow: '#ff6fe6', left: '#a8003a', right: '#35187e', rim: ['#ffd9f6', '#b3126f', '#7a4be0'] };
const SILVER: Metal = { top: '#f6effc', middle: '#cbb9df', low: '#efe4f8', shine: '#ffffff', glow: '#ffffff', left: '#a88fc4', right: '#8b80c2', rim: ['#ffffff', '#ab9bc4', '#b9b2e2'] };
const GOLD: Metal = { top: '#ffd84a', middle: '#f0a21c', low: '#ffcf3a', shine: '#fff6c4', glow: '#fff0a0', left: '#c2620a', right: '#a9560f', rim: ['#fff3bd', '#b8690c', '#e0932a'] };

/** The dome under each kind of level number. The last level of a chapter has a gold rim. */
const DOMES: Record<string, Metal> = {
  beaten: PINK, 'beaten-last': { ...PINK, rim: GOLD_RIM },
  locked: SILVER, 'locked-last': { ...SILVER, rim: GOLD_RIM },
  next: GOLD,
};

/** Sharp on a phone with three pixels to a point, at the size of the next level's number. */
const SIZE = 210;

function paint(metal: Metal): string {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d')!;
  c.scale(SIZE / 2, SIZE / 2);
  c.translate(1, 1);
  const disc = (radius: number, fill: string | CanvasGradient) => {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fill();
  };
  const blend = (gradient: CanvasGradient, stops: [number, string][]) => {
    for (const [at, color] of stops) gradient.addColorStop(at, color);
    return gradient;
  };

  disc(0.99, '#fff');
  const [light, dark, cool] = metal.rim;
  disc(0.945, blend(c.createConicGradient(-Math.PI / 2, 0, 0), [[0, '#fff'], [0.17, cool], [0.28, dark], [0.42, light], [0.56, light], [0.72, dark], [0.88, light], [1, '#fff']]));
  disc(0.84, 'rgb(90 0 70 / .35)');

  const FACE = 0.81;
  c.beginPath();
  c.arc(0, 0, FACE, 0, Math.PI * 2);
  c.clip();
  c.scale(FACE, FACE);
  c.fillStyle = blend(c.createLinearGradient(0, -1, 0, 1), [[0.18, metal.top], [0.5, metal.middle], [0.58, metal.middle], [0.84, metal.low]]);
  c.fillRect(-1, -1, 2, 2);
  /** A soft oval of light or shade. */
  const pool = (x: number, y: number, width: number, height: number, color: string, solid = 0) => {
    c.save();
    c.translate(x, y);
    c.scale(width, height);
    c.fillStyle = blend(c.createRadialGradient(0, 0, 0, 0, 0, 1), [[solid, color], [1, `${color}00`]]);
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  pool(0.9, 0, 0.72, 0.84, metal.right, 0.2);
  pool(-0.88, 0.04, 0.68, 0.8, metal.left, 0.2);
  pool(0, 0.86, 1.16, 0.52, metal.glow);
  pool(0, -0.72, 1.24, 0.68, metal.shine);
  pool(0, -0.78, 0.84, 0.3, '#ffffff');
  return canvas.toDataURL();
}

/** Paints each dome once, as a picture. Gradients in the styles would be drawn again for every number, which slows scrolling. */
export function layDomes(path: HTMLElement) {
  for (const [name, metal] of Object.entries(DOMES)) path.style.setProperty(`--${name}`, `url("${paint(metal)}")`);
}
