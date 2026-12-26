import { LOVE_FULL, type Goal } from '../level';
import { KINDS, type KindName, type Obstacle } from '../types';

export const collect = (name: KindName, count: number): Goal => ({ type: 'collect', kind: KINDS.indexOf(name), count });
export const clear = (obstacle: Obstacle, count: number): Goal => ({ type: 'clear', obstacle, count });
export const send = (count: number): Goal => ({ type: 'send', count });
export const deliver = (count: number): Goal => ({ type: 'deliver', count });
/** Fill the love meter once. */
export const love: Goal = { type: 'love', count: LOVE_FULL };
export const without = (name: KindName) => KINDS.map((_, k) => k).filter((k) => KINDS[k] !== name);
export const ALL = KINDS.map((_, k) => k);
