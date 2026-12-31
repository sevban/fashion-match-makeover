/** The most lives a player can have, which is also what everyone starts with. */
export const MOST_LIVES = 5;
/** How long it takes to get one life back. */
export const LIFE_MS = 30 * 60_000;
/** Lives for watching a video, when there are none left. */
export const VIDEO_LIVES = 2;

export interface Lives {
  count: number;
  /** When the wait for the next life began, in milliseconds since 1970. It means nothing while there are all of them. */
  since: number;
}

export const newLives = (): Lives => ({ count: MOST_LIVES, since: 0 });

/** The lives there are by `now`, with the ones that came back while the game was closed. */
export function livesAt({ count, since }: Lives, now: number): Lives {
  if (count >= MOST_LIVES) return newLives();
  // A clock that was set back must not make the wait longer than it ever is.
  if (since > now) return { count, since: now };
  const back = Math.floor((now - since) / LIFE_MS);
  return count + back >= MOST_LIVES ? newLives() : { count: count + back, since: since + back * LIFE_MS };
}

/** One life fewer. The wait for the next one goes on if it had begun already. */
export function loseLife(lives: Lives, now: number): Lives {
  const { count, since } = livesAt(lives, now);
  return { count: Math.max(0, count - 1), since: count < MOST_LIVES ? since : now };
}

export function addLives(lives: Lives, more: number, now: number): Lives {
  const { count, since } = livesAt(lives, now);
  return count + more >= MOST_LIVES ? newLives() : { count: count + more, since };
}

/** Milliseconds until the next life, or 0 with all of them. */
export function nextLifeIn(lives: Lives, now: number): number {
  const { count, since } = livesAt(lives, now);
  return count >= MOST_LIVES ? 0 : since + LIFE_MS - now;
}

/** A wait as minutes and seconds, such as 29:05. It never shows 0:00, because the life is there by then. */
export function clock(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
