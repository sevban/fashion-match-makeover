import { chapter1 } from './chapters/chapter1';
import { chapter2 } from './chapters/chapter2';
import { chapter3 } from './chapters/chapter3';
import { chapter4 } from './chapters/chapter4';
import { chapter5 } from './chapters/chapter5';
import { chapter6 } from './chapters/chapter6';
import { chapter7 } from './chapters/chapter7';
import { chapter8 } from './chapters/chapter8';
import { chapter9 } from './chapters/chapter9';
import { chapter10 } from './chapters/chapter10';
import { chapter11 } from './chapters/chapter11';
import { chapter12 } from './chapters/chapter12';
import { chapter13 } from './chapters/chapter13';
import { chapter14 } from './chapters/chapter14';
import { chapter15 } from './chapters/chapter15';
import { chapter16 } from './chapters/chapter16';
import { chapter17 } from './chapters/chapter17';
import { chapter18 } from './chapters/chapter18';
import { chapter19 } from './chapters/chapter19';
import { chapter20 } from './chapters/chapter20';
import type { Level } from './level';

export interface Chapter {
  /** The mechanic it introduces. */
  brings: string;
  /** Always 15 of them, and the last is the hardest. */
  levels: Level[];
}

/**
 * Move limits come from `npm run difficulty`, which plays each level many times with a casual
 * simulated player. Run it again after changing a goal or the rules.
 * `Layout` in board.ts, `PortalMap` in portals.ts, `BeltMap` in belts.ts, `IceMap` in matches.ts and `WheelMap` in wheels.ts explain the maps.
 */
export const CHAPTERS: Chapter[] = [
  { brings: 'Obstacles', levels: chapter1 },
  { brings: 'Portals', levels: chapter2 },
  { brings: 'Separate sections', levels: chapter3 },
  { brings: 'Golden portals', levels: chapter4 },
  { brings: 'Flower delivery', levels: chapter5 },
  { brings: 'Sushi belts', levels: chapter6 },
  { brings: 'Ivy', levels: chapter7 },
  { brings: 'Lights out', levels: chapter8 },
  { brings: 'Keys and doors', levels: chapter9 },
  { brings: 'Party cake', levels: chapter10 },
  { brings: 'Balloons', levels: chapter11 },
  { brings: 'Alarm clocks', levels: chapter12 },
  { brings: 'Ice rink', levels: chapter13 },
  { brings: 'Secret diaries', levels: chapter14 },
  { brings: 'Ferris wheel', levels: chapter15 },
  { brings: 'Dance partners', levels: chapter16 },
  { brings: 'Love potions', levels: chapter17 },
  { brings: 'The rival', levels: chapter18 },
  { brings: 'Moving portals', levels: chapter19 },
  { brings: 'The love meter', levels: chapter20 },
];

export const LEVELS: Level[] = CHAPTERS.flatMap((chapter) => chapter.levels);
