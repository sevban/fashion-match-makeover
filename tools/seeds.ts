import { LESSONS } from '../src/core/lessons';
import { findSeed, problem } from './lessons';

// The seed for each lesson. Run it after changing a lesson, or the rules.
for (const lesson of LESSONS) console.log(`${String(lesson.level).padStart(3)}  ${lesson.name.padEnd(18)} ${problem(lesson) ? `needs seed ${findSeed(lesson)}` : `works with seed ${lesson.seed}`}`);
