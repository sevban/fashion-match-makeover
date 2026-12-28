import { describe, expect, it } from 'vitest';
import { LASER_CHARGE_MS } from '../src/core/board';
import { cellAt, type Blast } from '../src/core/types';
import { centerX, centerY } from '../src/view/grid';
import { isOver, shove, wavesOf } from '../src/view/shockwave';

const blast = (type: Blast['type'], cell: number, reach = 0, delay = 0, targets: number[] = []): Blast => ({ type, cell, delay, reach, targets });
const at = (blasts: Blast[], cell: number, now: number) => shove(blasts.flatMap((b) => wavesOf(b, 0)), centerX(cell), centerY(cell), now);

describe('shockwaves', () => {
  const firework = blast('firework', cellAt(3, 3), 1);

  it('push the pieces round a firework outward and swell them', () => {
    const right = at([firework], cellAt(3, 5), 160);
    expect(right.dx).toBeGreaterThan(10);
    expect(right.dy).toBeCloseTo(0);
    expect(right.swell).toBeGreaterThan(1.05);
    expect(at([firework], cellAt(1, 3), 160).dy).toBeLessThan(-10);
  });

  it('fade with distance', () => {
    expect(at([firework], cellAt(3, 6), 200).dx).toBeLessThan(at([firework], cellAt(3, 5), 160).dx);
    expect(at([firework], cellAt(7, 7), 230)).toEqual({ dx: 0, dy: 0, swell: 1 });
  });

  it('push away from the line of an arrow, not along it', () => {
    const { dx, dy } = at([blast('row', cellAt(3, 0))], cellAt(4, 2), 150);
    expect(dx).toBe(0);
    expect(dy).toBeGreaterThan(5);
  });

  it('nudge the next item as a laser burns the one beside it', () => {
    const laser = blast('laser', cellAt(4, 3));
    expect(at([laser], cellAt(0, 1), LASER_CHARGE_MS - 1).dx).toBe(0);
    expect(at([laser], cellAt(0, 1), LASER_CHARGE_MS + 90).dx).not.toBe(0);
    expect(at([laser], cellAt(6, 3), LASER_CHARGE_MS + 90)).toEqual({ dx: 0, dy: 0, swell: 1 });
  });

  it('wait for a blast that goes off late', () => {
    const late = blast('firework', cellAt(3, 3), 1, 500);
    expect(at([late], cellAt(3, 5), 160).dx).toBe(0);
    expect(at([late], cellAt(3, 5), 660).dx).toBeGreaterThan(10);
  });

  it('keep the pieces on the board, and together never push too far', () => {
    expect(at([blast('firework', cellAt(3, 5), 2)], cellAt(3, 7), 160).dx).toBeLessThanOrEqual(8);
    const many = Array.from({ length: 6 }, () => firework);
    expect(at(many, cellAt(3, 5), 160).dx).toBeLessThanOrEqual(46);
  });

  it('leave everything where it was when they are over', () => {
    const [wave] = wavesOf(blast('all', cellAt(0, 0)), 0);
    const end = 2000;
    expect(isOver(wave, end)).toBe(true);
    expect(at([blast('all', cellAt(0, 0))], cellAt(7, 7), end)).toEqual({ dx: 0, dy: 0, swell: 1 });
  });
});
