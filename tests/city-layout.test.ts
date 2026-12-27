import { describe, expect, it } from 'vitest';
import { CHAPTER } from '../src/core/shop';
import { HOME_HIGH, HOME_SORTS, sideKinds } from '../src/city/homes';
import { DISTRICTS, WIDTH, covers, lotOverStreet, nearRoad, overStreet, sideKindsNear } from '../src/city/layout';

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
      expect(Math.hypot(lot.x - stops[i].x, lot.y + 50 - stops[i].y), `level ${i + 1}`).toBeLessThan(230);
    }
  });
  it('gives every place ground of its own', () => {
    for (const [i, lot] of lots.entries()) for (const other of lots.slice(i + 1, i + 5)) expect(covers(lot, { x: other.x, y: other.y + 50 }), `level ${i + 1}`).toBe(false);
  });
});

describe('the homes between the places', () => {
  it('stand off the road and the streets, as the trees do', () => {
    for (const { extras, stops, bottom } of DISTRICTS) {
      const road = stops.flatMap((_, i) => nearRoad(DISTRICTS.findIndex((d) => d.bottom === bottom) * CHAPTER + i, 1));
      for (const { what, scale, ...p } of extras) {
        const home = what.startsWith('home');
        expect(home ? lotOverStreet({ ...p, scale, plot: false }) : overStreet(p, -7, 7), what).toBe(0);
        expect(road.filter((r) => covers({ x: p.x, y: p.y + bottom, scale, plot: false }, r, 17)), what).toEqual([]);
      }
    }
  });
  it('are few, and of many kinds', () => {
    for (const { extras } of DISTRICTS) {
      const homes = extras.filter(({ what }) => what.startsWith('home')).map(({ what }) => what.split('-')[0]);
      expect(homes.length).toBeGreaterThan(4);
      expect(homes.length).toBeLessThan(13);
      expect(new Set(homes).size).toBe(homes.length);
      const sorts = homes.map((home) => HOME_SORTS[Number(home.slice(4))]);
      expect(new Set(sorts).size).toBeGreaterThan(2);
    }
  });
  it('are not the same as one nearby at the sides', () => {
    for (const [c, { extras }] of DISTRICTS.entries()) {
      for (const { what, ...p } of extras.filter((extra) => extra.what.startsWith('home'))) expect(sideKindsNear(p, c)).not.toContain(Number(what.slice(4).split('-')[0]));
    }
  });
  it('are tall buildings in most districts', () => {
    const tall = DISTRICTS.filter(({ extras }) => extras.some(({ what }) => what.startsWith('home') && HOME_SORTS[Number(what.slice(4).split('-')[0])] === 1));
    expect(tall.length).toBeGreaterThan(DISTRICTS.length / 2);
  });
  it('never hide the road behind a tall building', () => {
    for (const [c, { extras, bottom }] of DISTRICTS.entries()) {
      const road = Array.from({ length: CHAPTER }, (_, i) => nearRoad(c * CHAPTER + i, 1)).flat();
      for (const { what, scale, ...p } of extras.filter((extra) => extra.what.startsWith('home'))) {
        const high = HOME_HIGH[Number(what.slice(4).split('-')[0])];
        expect(road.filter((r) => covers({ x: p.x, y: p.y + bottom, scale, plot: false, high }, r, 17)), what).toEqual([]);
      }
    }
  });
  it('differ from their neighbours at the sides too', () => {
    const sorts = sideKinds(40).map((kind) => HOME_SORTS[kind]);
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 4; col++) {
        const here = sorts[row * 4 + col];
        const below = ((row + 1) % 10) * 4;
        expect([sorts[row * 4 + ((col + 1) % 4)], sorts[below + col], sorts[below + ((col + (row % 2 ? 3 : 1)) % 4)]]).not.toContain(here);
      }
    }
  });
  it('leave most places clear of the streets too', () => {
    const over = DISTRICTS.flatMap(({ lots }) => lots).filter((lot) => lotOverStreet(lot) > 3);
    expect(over.length).toBeLessThan(25);
  });
});
