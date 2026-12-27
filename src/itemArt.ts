import type { ItemId } from './core/shop';
import { picture, pieceSvg } from './view/art';
import { icon, type IconName } from './view/icons';

const ICONS: Record<Exclude<ItemId, 'wings' | 'ball'>, IconName> = {
  kiss: 'hammer', switch: 'switch', mixtape: 'mixtape', moves: 'moves', unlimited: 'unlimited', arrow: 'arrow', firework: 'firework',
};

export function itemSvg(id: ItemId): string {
  // These two have no icon of their own yet, so they show the piece from the board.
  if (id === 'ball') return pieceSvg(-1, 'ball', 120);
  if (id === 'wings') return pieceSvg(0, 'wings', 120);
  return picture([icon(ICONS[id], id === 'firework' ? 116 : 100)], 120);
}

export const COIN = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#d18a06"/><circle cx="12" cy="12" r="8.500" fill="#ffd34d"/><path d="M12 17.500C5 12.500 7 7.500 9.800 7.500q1.500 0 2.200 1.600.7-1.600 2.200-1.600c2.800 0 4.800 5-2.200 10z" fill="#d18a06"/></svg>';
