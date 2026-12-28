import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LESSONS, lessonFor, looksAt, startLesson } from '../src/core/lessons';
import { CHAPTERS, LEVELS } from '../src/core/levels';
import { load, store } from '../src/storage';
import { problem } from '../tools/lessons';

describe('lessons', () => {
  it.each(LESSONS.map((lesson) => [lesson.level, lesson.name, lesson] as const))('level %i, %s: every move does what the coach says', (_, __, lesson) => {
    expect(problem(lesson)).toBeNull();
  });
  it('come with the first level of every chapter after the first, and with each thing chapter 1 brings', () => {
    for (let chapter = 2; chapter <= CHAPTERS.length; chapter++) expect(lessonFor((chapter - 1) * 15 + 1)).toBeDefined();
    const taught = [...'~xog'].map((mark) => LEVELS.findIndex((l) => l.layout?.some((row) => row.includes(mark))) + 1);
    for (const level of taught) expect(lessonFor(level)).toBeDefined();
  });
  it('lead on to a level with a single goal', () => {
    for (const { level } of LESSONS) expect(LEVELS[level - 1].goals).toHaveLength(1);
  });
  it('show the squares of every move, and end on words alone', () => {
    for (const lesson of LESSONS) {
      const { board } = startLesson(lesson).run;
      for (const step of lesson.steps) {
        const move = step.swap ?? (step.tap === undefined ? [] : [step.tap]);
        const look = looksAt(step, board);
        for (const cell of move) expect(look).toContain(cell);
        if (step.swap) board.swap(...step.swap);
        else if (step.tap !== undefined) board.activate(step.tap);
      }
      const last = lesson.steps.at(-1)!;
      expect([last.swap, last.tap]).toEqual([undefined, undefined]);
    }
  });
});

describe('a saved game', () => {
  const kept = new Map<string, string>();
  beforeEach(() => vi.stubGlobal('localStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value) }));
  afterEach(() => vi.unstubAllGlobals());
  it('remembers the lessons that are over', () => {
    expect(load().taught).toEqual([]);
    store({ ...load(), taught: [1, 16] });
    expect(load().taught).toEqual([1, 16]);
  });
});
