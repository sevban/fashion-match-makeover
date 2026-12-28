import { describe, expect, it } from 'vitest';
import { gapsIn, sectionsAround } from '../src/core/board';
import { LEVELS } from '../src/core/levels';
import { COLS, ROWS } from '../src/core/types';
import { outline, pinched } from '../src/view/panels';

const EVEN = { edge: 14, gap: 10 };
const FULL = Array(ROWS).fill('........');
const panels = (layout: string[], margin = EVEN) => sectionsAround(gapsIn(layout)).map((section) => outline(section, margin));
/** The left, top, right and bottom of a path, from the points that its curves and lines run between. */
function box(path: string) {
  const points = [...path.replace(/A\S+ \S+ 0 0 [01] /g, 'L').matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
const curves = (path: string) => path.split('A').length - 1;

describe('the panels of a board', () => {
  it('is one rounded square without gaps', () => {
    const [[path, ...inside], ...others] = panels(FULL);
    expect([inside, others]).toEqual([[], []]);
    expect(box(path)).toEqual([-14, -14, COLS * 100 + 14, ROWS * 100 + 14]);
    expect(curves(path)).toBe(4);
  });

  it('gives each side of a gap four round corners of its own', () => {
    const [left, right] = panels(Array(ROWS).fill('....#...'));
    expect(box(left[0])).toEqual([-14, -14, 410, 814]);
    expect(box(right[0])).toEqual([490, -14, 814, 814]);
    expect([curves(left[0]), curves(right[0])]).toEqual([4, 4]);
  });

  it('goes round a gap inside a section', () => {
    const [[, hole, ...more]] = panels(FULL.map((row, i) => (i === 3 ? '...#....' : row)));
    expect(more).toEqual([]);
    expect(box(hole)).toEqual([310, 310, 390, 390]);
  });

  it('knows when squares meet only at a corner', () => {
    expect(pinched(gapsIn(LEVELS[39].layout))).toBe(true);
    expect(pinched(gapsIn(LEVELS[30].layout))).toBe(false);
    expect(pinched(gapsIn(LEVELS[44].layout))).toBe(false);
  });

  it('gives every section of every level one outline', () => {
    for (const { layout } of LEVELS) for (const loops of panels(layout ?? FULL)) expect(loops).toHaveLength(1);
  });
});
