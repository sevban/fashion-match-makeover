import { describe, expect, it } from 'vitest';
import { CHAPTER } from '../src/core/shop';
import { DISTRICTS, WIDTH, covers, nearRoad } from '../src/city/layout';

describe('the road through the city', () => {
  const stops = DISTRICTS.flatMap((d) => d.stops.map((s) => ({ x: s.x, y: s.y + d.bottom })));
  const lots = DISTRICTS.flatMap((d) => d.lots.map((l) => ({ ...l, y: l.y + d.bottom })));
  it('stops at every level on its way up, inside the screen', () => {
    expect(stops).toHaveLength(300);
    for (const [i, { x, y }] of stops.entries()) {
      if (i) expect(y - stops[i - 1].y).toBeGreaterThan(90);
      expect(x).toBeGreaterThan(75);
      expect(x).toBeLessThan(WIDTH - 75);
    }
    for (const { x } of stops.flatMap((_, i) => nearRoad(i, 0))) expect(Math.abs(x - WIDTH / 2)).toBeLessThan(WIDTH / 2 - 60);
  });
  it('bends, and does not turn back at every level', () => {
    for (let c = 0; c < DISTRICTS.length; c++) {
      const steps = stops.slice(c * CHAPTER, (c + 1) * CHAPTER).map((s, i, all) => (i && Math.abs(s.x - all[i - 1].x) > 10 ? Math.sign(s.x - all[i - 1].x) : 0)).filter(Boolean);
      expect(steps.filter((s, i) => i && s !== steps[i - 1]).length).toBeLessThanOrEqual(5);
    }
  });
  it('is never covered by a place, and every place is near its level', () => {
    for (const [i, lot] of lots.entries()) {
      expect(nearRoad(i, 3).filter((p) => covers(lot, p, 8)), `level ${i + 1}`).toEqual([]);
      expect(Math.hypot(lot.x - stops[i].x, lot.y + 50 - stops[i].y), `level ${i + 1}`).toBeLessThan(200);
    }
  });
  it('gives every place ground of its own', () => {
    for (const [i, lot] of lots.entries()) for (const other of lots.slice(i + 1, i + 5)) expect(covers(lot, { x: other.x, y: other.y + 50 }), `level ${i + 1}`).toBe(false);
  });
});
