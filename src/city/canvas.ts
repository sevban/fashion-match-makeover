/** Sharp on a phone with three pixels to a point, at the size of the next level's number. */
const SIZE = 210;

/** Draws on a square that reaches from -1 to 1, and returns the picture. */
export function picture(draw: (c: CanvasRenderingContext2D) => void): string {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d')!;
  c.scale(SIZE / 2, SIZE / 2);
  c.translate(1, 1);
  draw(c);
  return canvas.toDataURL();
}

export function blend(gradient: CanvasGradient, stops: [at: number, color: string][]): CanvasGradient {
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  return gradient;
}
