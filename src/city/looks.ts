import { picture } from './canvas';
import { GLASS, paintGlass } from './glass';
import { METAL, paintMetal } from './metal';

/** What the level numbers and the bar at the top are made of. The player picks one in the settings. */
export const LOOKS = { glass: 'Glass', metal: 'Metal', plain: 'Plain' };
export type Look = keyof typeof LOOKS;

/** Paints each button once, as a picture. Gradients in the styles would be drawn again for every number, which slows scrolling. */
export function layButtons() {
  const { style } = document.documentElement;
  for (const [name, glass] of Object.entries(GLASS)) style.setProperty(`--glass-${name}`, `url("${picture((c) => paintGlass(c, glass))}")`);
  for (const [name, metal] of Object.entries(METAL)) style.setProperty(`--metal-${name}`, `url("${picture((c) => paintMetal(c, metal))}")`);
}
