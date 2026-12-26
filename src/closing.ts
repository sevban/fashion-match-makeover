const CLOSE_MS = 180;
/** A story screen takes its time, as the picture gives way to the level. */
const FADE_MS = 500;
const closing = new WeakSet<HTMLDialogElement>();

/** Resolves when an animation ends. Animations can stand still in a page that isn't showing, and the game must still go on. */
export const finished = (animation: Animation, ms: number): Promise<unknown> =>
  Promise.race([animation.finished, new Promise((done) => setTimeout(done, ms * 2))]);

/**
 * Closes a pop-up by dropping it the way it came. `moving` is the part that moves, if that isn't all of it.
 * The page brightens as it drops, unless it `leadsOn` to another pop-up. Closing makes the browser restyle the whole page,
 * which takes a phone a few frames, so nothing may still be moving after it.
 * False if it was already on its way out, so a second tap does nothing.
 */
export async function shut(dialog: HTMLDialogElement, { moving = dialog as HTMLElement, leadsOn = false } = {}): Promise<boolean> {
  if (!dialog.open || closing.has(dialog)) return false;
  // A story screen fades. Any other that fills the screen just goes, as it came.
  const fades = dialog.classList.contains('story');
  if ((dialog.classList.contains('full') && !fades) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    dialog.close();
    return true;
  }
  closing.add(dialog);
  dialog.dataset.closing = leadsOn ? 'on' : 'away';
  // It starts from wherever the pop-up is, which can be part of the way through opening.
  const ms = fades ? FADE_MS : CLOSE_MS;
  const drop = moving.animate(fades ? { opacity: 0 } : { opacity: 0, transform: 'translateY(70px) scale(.8)' }, { duration: ms, easing: fades ? 'ease-in-out' : 'ease-in', fill: 'forwards' });
  await finished(drop, ms);
  dialog.close();
  drop.cancel();
  delete dialog.dataset.closing;
  closing.delete(dialog);
  return true;
}
