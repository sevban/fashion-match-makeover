import { finished } from './closing';

const DROP_MS = 520;
const PART_MS = 700;

const curtain = document.getElementById('curtain')!;
const [left, right] = [...curtain.children] as HTMLElement[];
/** Whether they cover the page, or are on their way. */
let shut = false;
/** One move at a time. */
let moving = Promise.resolve();
let still = true;

const calm = matchMedia('(prefers-reduced-motion: reduce)');

function move(run: () => Promise<unknown>): Promise<void> {
  moving = moving.then(async () => {
    still = false;
    await run();
    still = true;
  });
  return moving;
}

/** Drops the curtains over the page. Whatever is slow to load belongs behind them. If something `covers` the page, they are just there when it goes. */
export function drop(onMove = () => {}, covers = false): Promise<void> {
  return move(async () => {
    if (shut) return;
    shut = true;
    curtain.hidden = false;
    if (calm.matches || covers) return;
    onMove();
    // They land, lift a little and settle.
    const fall = [
      { transform: 'translateY(-101%)', easing: 'cubic-bezier(.5, 0, .9, .6)' },
      { transform: 'none', offset: 0.68, easing: 'ease-out' },
      { transform: 'translateY(-1.8%)', offset: 0.82, easing: 'ease-in' },
      { transform: 'none' },
    ];
    await finished(curtain.animate(fall, DROP_MS), DROP_MS);
  });
}

/** Draws them apart, once the page behind them is ready. */
export function part(onMove = () => {}): Promise<void> {
  return move(async () => {
    if (!shut) return;
    let halves: Animation[] = [];
    if (!calm.matches) {
      // What was just put behind them is laid out and drawn before they move, so they run smoothly.
      for (let i = 0; i < 3; i++) await new Promise((done) => requestAnimationFrame(done));
      onMove();
      // Each half gathers its folds against its own side of the page.
      const aside = (half: HTMLElement, sign: number) =>
        half.animate({ transform: ['none', `translateX(${sign * 34}%) scaleX(.33)`] }, { duration: PART_MS, easing: 'cubic-bezier(.6, 0, .3, 1)', fill: 'forwards' });
      halves = [aside(left, -1), aside(right, 1)];
      await finished(halves[1], PART_MS);
    }
    curtain.hidden = true;
    for (const half of halves) half.cancel();
    shut = false;
  });
}

// Nothing on the page can be used while they cover it. A dialog on top of them still can.
for (const type of ['click', 'keydown', 'pointerdown'] as const) {
  window.addEventListener(type, (e) => {
    if ((still && !shut) || (e.target as Element).closest?.('dialog')) return;
    e.stopPropagation();
    e.preventDefault();
  }, { capture: true });
}
