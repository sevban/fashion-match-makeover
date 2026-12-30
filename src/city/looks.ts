import type { Words } from '../lang';
import { picture } from './canvas';
import { GLASS, paintGlass } from './glass';
import { METAL, paintMetal } from './metal';

/** What the level numbers and the bar at the top are made of. The player picks one in the settings. */
export const LOOKS = { glass: 'Glass', metal: 'Metal', plain: 'Plain' } satisfies Record<string, Words>;
export type Look = keyof typeof LOOKS;

/** The styles of the main buttons, drawn in src/style.css. The player picks one in the settings. */
export const BUTTONS = { glossy: 'Glossy', metallic: 'Metallic', flat: 'Flat' } satisfies Record<string, Words>;
export type ButtonStyle = keyof typeof BUTTONS;

/** Paints each kind of level number once, as a picture. Gradients in the styles would be drawn again for every number, which slows scrolling. */
export function layNumbers() {
  const { style } = document.documentElement;
  for (const [name, glass] of Object.entries(GLASS)) style.setProperty(`--glass-${name}`, `url("${picture((c) => paintGlass(c, glass))}")`);
  for (const [name, metal] of Object.entries(METAL)) style.setProperty(`--metal-${name}`, `url("${picture((c) => paintMetal(c, metal))}")`);
}
