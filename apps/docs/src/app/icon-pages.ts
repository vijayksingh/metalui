import { ICON_CATALOG, ICON_NAMES } from '@unlocalhosted/metalui/icons';
import { FROSTED_CATALOG, FROSTED_CATEGORIES, FROSTED_ICON_NAMES } from '@unlocalhosted/metalui/icons/frosted';
import { LIFE_CATALOG, LIFE_ICON_NAMES, LIFE_CATEGORIES } from '@unlocalhosted/metalui/icons/life';

export const ICON_PAGES = [
  ...ICON_NAMES.map(name => ({ kind: 'product' as const, name, to: `/icons/${name}`, label: ICON_CATALOG[name].label, category: ICON_CATALOG[name].category, description: ICON_CATALOG[name].hover, keywords: '' })),
  ...LIFE_ICON_NAMES.map(name => ({ kind: 'life' as const, name, to: `/icons/life/${name}`, label: LIFE_CATALOG[name].label, category: LIFE_CATEGORIES[LIFE_CATALOG[name].category], description: LIFE_CATALOG[name].hover, keywords: LIFE_CATALOG[name].synonyms.join(' ') })),
];

/** The frosted set has its own gallery and pages (React only, tones, a selected state), so it is listed apart. */
export const FROSTED_PAGES = FROSTED_ICON_NAMES.map(name => ({ kind: 'frosted' as const, name, to: `/icons/frosted/${name}`, label: FROSTED_CATALOG[name].label, category: FROSTED_CATEGORIES[FROSTED_CATALOG[name].category], description: FROSTED_CATALOG[name].hover, keywords: FROSTED_CATALOG[name].keywords.join(' ') }));
