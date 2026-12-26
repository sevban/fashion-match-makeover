/**
 * The rewarded video. This is a stand-in: it shows a countdown where the ad will play.
 * A real ad service replaces `watchVideo` and nothing else in the game has to change.
 */
const SECONDS = 5;

/** Plays a video over everything, for a `prize`. True if it was watched to the end, false if the player closed it early. */
export function watchVideo(prize: string): Promise<boolean> {
  const screen = document.createElement('dialog');
  screen.className = 'full video';
  screen.setAttribute('aria-label', 'Test video');
  screen.innerHTML = `<div><h2>Test video</h2><p>A real ad will play here.</p><p><b></b></p><progress max="${SECONDS}" value="0" aria-label="Video"></progress></div><button type="button">Close without the ${prize}</button>`;
  document.body.append(screen);
  return new Promise((resolve) => {
    let left = SECONDS;
    const show = () => {
      screen.querySelector('b')!.textContent = `${left} ${left === 1 ? 'second' : 'seconds'} left`;
      screen.querySelector('progress')!.value = SECONDS - left;
    };
    const end = (watched: boolean) => {
      clearInterval(timer);
      screen.close();
      screen.remove();
      resolve(watched);
    };
    const timer = setInterval(() => {
      // Time in the background doesn't count as watching.
      if (document.hidden) return;
      left--;
      if (left) show();
      else end(true);
    }, 1000);
    screen.querySelector('button')!.onclick = () => end(false);
    screen.oncancel = (e) => {
      e.preventDefault();
      end(false);
    };
    show();
    screen.showModal();
  });
}
