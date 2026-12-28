import { describe, expect, it } from 'vitest';
import type { Blast, Step } from '../src/core/types';
import { WORDS } from '../src/core/combo';
import { blastCues, makesSpecial, patter, voiceFile, voiceFor } from '../src/view/sound';

const blast = (type: Blast['type'], delay: number, targets: number[] = []): Blast => ({ type, cell: 0, delay, reach: 0, targets });

describe('blast sounds', () => {
  it('gives each special piece its own sound at the time it goes off', () => {
    const cues = blastCues([blast('ball', 0, [4, 5, 6]), blast('row', 100), blast('firework', 200), blast('wings', 300)]);
    expect(cues).toEqual([
      { sound: 'ball', at: 0, size: 3 },
      { sound: 'arrow', at: 100, size: 0 },
      { sound: 'firework', at: 200, size: 0 },
      { sound: 'wings', at: 300, size: 0 },
    ]);
  });

  it('plays one swish for a crossed pair of arrows', () => {
    expect(blastCues([blast('row', 0), blast('col', 0)])).toHaveLength(1);
  });

  it('adds one thump to the three lines of an arrow and firework', () => {
    const lines = [0, 0, 0, 440, 440, 440].map((delay) => ({ ...blast('row', delay), heavy: true }));
    expect(blastCues(lines).map((c) => [c.sound, c.at])).toEqual([['arrow', 0], ['firework', 0], ['arrow', 440], ['firework', 440]]);
  });

  it('thins out a pile of the same sound, whatever order it comes in', () => {
    const cues = blastCues([180, 0, 22, 44, 66, 88, 110].map((delay) => blast('row', delay)));
    expect(cues.map((c) => c.at)).toEqual([0, 88, 180]);
  });
});

it('chimes for a new special piece, but not for a firework that wings deliver', () => {
  const step = (primed?: number) => ({ created: [{ cell: 0, piece: { id: 1, kind: 0, special: 'firework', primed } }] }) as unknown as Step;
  expect(makesSpecial(step())).toBe(true);
  expect(makesSpecial(step(1))).toBe(false);
  expect(makesSpecial({ created: [] } as unknown as Step)).toBe(false);
});

it('taps for a board that lands as a patter, first to last, without crowding', () => {
  expect(patter([535, 419, 441, 476, 485, 529])).toEqual([419, 476, 535]);
  expect(patter([])).toEqual([]);
});

it('has a combo message for every voice clip, and no voice for a shuffle', () => {
  const clips = Object.keys(import.meta.glob('../src/view/voices/*.mp3')).map((path) => path.split('/').pop()!);
  const spoken = WORDS.flat().filter((word) => voiceFor(word));
  expect(spoken.map((word) => `${voiceFile(word)}.mp3`).sort()).toEqual(clips.sort());
  for (const word of spoken) expect(voiceFor(word), word).toMatch(/^data:audio\/mpeg;base64,/);
  expect(voiceFor('Shuffle!')).toBeUndefined();
});
