import type { Ticker } from 'pixi.js';

export type Ease = (t: number) => number;
export const easeOut: Ease = (t) => 1 - (1 - t) ** 3;
export const easeInOut: Ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
export const backOut: Ease = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
/** How far through a fall the piece lands. */
export const LANDED = 0.8;
/** Speeds up like gravity, lands, then gives one small bounce. */
export const fall: Ease = (t) => (t < LANDED ? (t / LANDED) ** 2 : 1 - 0.05 * Math.sin(((t - LANDED) / (1 - LANDED)) * Math.PI));

interface Job {
  wait: number;
  ms: number;
  at: number;
  run: (t: number) => void;
  ease: Ease;
  done: () => void;
}

export class Tweens {
  private jobs = new Set<Job>();

  constructor(ticker: Ticker) {
    ticker.add((t) => this.advance(t.deltaMS));
  }

  /** Runs `run` with 0..1 over `ms`, after `wait`. Resolves when finished. */
  to(ms: number, run: (t: number) => void, { wait = 0, ease = easeOut as Ease } = {}): Promise<void> {
    return new Promise((done) => this.jobs.add({ wait, ms, at: 0, run, ease, done }));
  }

  /** True when nothing is moving or waiting to. */
  get idle(): boolean {
    return this.jobs.size === 0;
  }

  after(ms: number): Promise<void> {
    return this.to(ms, () => {});
  }

  private advance(dt: number) {
    for (const job of this.jobs) {
      job.at += dt;
      if (job.at < job.wait) continue;
      const t = Math.min(1, (job.at - job.wait) / Math.max(1, job.ms));
      job.run(t === 1 ? job.ease(1) : job.ease(t));
      if (t === 1) {
        this.jobs.delete(job);
        job.done();
      }
    }
  }
}
