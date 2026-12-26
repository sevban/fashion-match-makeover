import { finished } from './closing';

const CLOSE_MS = 600;
const PART_MS = 700;

const curtain = document.getElementById('curtain')!;
const home = curtain.parentElement!;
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

/** Each half gathers its folds against its own side of the page, out of sight. */
const aside = (sign: number) => `translateX(${sign * 34}%) scaleX(.33)`;

/** Two frames for what was just put on the page to be laid out and drawn, so that what moves next runs smoothly, and one to spare. */
export async function drawn() {
  for (let i = 0; i < 3; i++) await new Promise((done) => requestAnimationFrame(done));
}

/** Draws the curtains together from both sides. Whatever is slow to load belongs behind them. `inFront` of the glass island too, to cover the whole screen. */
export function close(onMove = () => {}, inFront = false): Promise<void> {
  return move(async () => {
    if (shut) return;
    shut = true;
    curtain.classList.toggle('front', inFront);
    curtain.hidden = false;
    if (calm.matches) return;
    onMove();
    const draw = (half: HTMLElement, sign: number) =>
      half.animate({ transform: [aside(sign), 'none'] }, { duration: CLOSE_MS, easing: 'cubic-bezier(.5, 0, .3, 1)' });
    draw(left, -1);
    await finished(draw(right, 1), CLOSE_MS);
  });
}

/** Hangs the closed curtains in front of a dialog that fills the screen, until they have parted. Nothing outside a dialog can be in front of it. */
export function hangIn(dialog: HTMLDialogElement) {
  dialog.append(curtain);
}

/** Draws them apart, once the page behind them is ready. */
export function part(onMove = () => {}): Promise<void> {
  return move(async () => {
    if (!shut) return;
    let halves: Animation[] = [];
    if (!calm.matches) {
      await drawn();
      onMove();
      const draw = (half: HTMLElement, sign: number) =>
        half.animate({ transform: ['none', aside(sign)] }, { duration: PART_MS, easing: 'cubic-bezier(.6, 0, .3, 1)', fill: 'forwards' });
      halves = [draw(left, -1), draw(right, 1)];
      await finished(halves[1], PART_MS);
    }
    curtain.hidden = true;
    for (const half of halves) half.cancel();
    home.append(curtain);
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
