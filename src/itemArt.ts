import type { ItemId } from './core/shop';
import { picture } from './view/art';
import { icon, type IconName } from './view/icons';

const ICONS: Record<ItemId, IconName> = {
  kiss: 'hammer', switch: 'switch', mixtape: 'mixtape', moves: 'moves', unlimited: 'unlimited', wings: 'wings', arrow: 'arrow', firework: 'firework', ball: 'ball',
};

export const itemSvg = (id: ItemId) => picture([icon(ICONS[id], id === 'firework' ? 116 : 100)], 120);

/** The stylesheet puts the picture in, so that a page full of prices holds it once. */
export const COIN = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"></svg>';
