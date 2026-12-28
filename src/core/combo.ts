import type { Turn } from './types';

/** What a turn earns by its number of cascades or items cleared, whichever is better. The biggest come last. */
const LEVELS = [
  { steps: 3, clears: 15 },
  { steps: 4, clears: 20 },
  { steps: 5, clears: 28 },
  { steps: 6, clears: 40 },
];
/** From this level on, a combo is big enough for the huge kiss. A casual player sees about one a game level. */
export const BIG_COMBO = 2;
/** From this level on, Cupid's arrow bursts a huge heart in place of the kiss. About two in five of the big combos are this big. */
export const HUGE_COMBO = 3;

/** Each one is also spoken, so a new message needs a clip from `tools/voices.py`. */
export const WORDS = [
  ['Sweet!', 'Cute move!', 'Hey, you!', 'Well, hello!'],
  ['Charming!', 'So smooth!', 'Heart flutter!', 'Total crush!'],
  ['Smitten!', 'Mwah!', 'What a kiss!', 'Swoon!'],
  ['Swept away!', 'Head over heels!', 'Love at first swipe!', 'Irresistible!'],
];

export const COMBO_LEVELS = WORDS.length;

/** How big a combo the turn was, from 0 to 3, or null when it was an ordinary move. */
export function comboLevel({ steps, pair }: Turn): number | null {
  const cleared = steps.reduce((sum, step) => sum + step.clears.length, 0);
  // A potion working, a belt moving, a rival walking, portals changing places or ivy spreading is not a cascade.
  const links = steps.filter((step) => !step.slides?.length && !step.grown?.length && !step.brewed && !step.walks?.length && !step.jumped).length;
  const level = LEVELS.filter((l) => links >= l.steps || cleared >= l.clears).length - 1;
  // Two special pieces swapped together are always a big one, even when they clear little.
  if (pair) return Math.max(level, BIG_COMBO);
  return level < 0 ? null : level;
}

/** A message for a combo, never the one that was shown last. */
export function comboWord(level: number, last = '', random = Math.random): string {
  const words = WORDS[level].filter((word) => word !== last);
  return words[Math.floor(random() * words.length)];
}
