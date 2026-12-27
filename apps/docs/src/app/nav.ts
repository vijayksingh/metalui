import { LAYERS, membersOf, partLabel } from './parts';

export interface NavItem {
  to: string;
  label: string;
  /** Short readout shown on the right of the row, e.g. a count. */
  meta?: string;
  /** Listed under its group's heading in the sidebar. Without it, only the group's own page links here. */
  sidebar?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
  to?: string;
  description?: string;
}

/* The part pages, grouped by layer from each part's meta.json (app/parts.ts); nothing is filed by hand.
 * The nav reads from what people reach for to what it is made of: the controls, then the icons with each set
 * named, then the foundations and the blocks, then objects, what the hand and the canvas use, and the parts
 * everything is cut from. The build order (LAYERS, docs/COMPOSITION.md) is unchanged; this is only reading order. */
const READING_ORDER = ['component', 'object', 'instrument', 'place', 'part'] as const;
const LAYER_INDEXES = {
  component: { to: '/components', description: 'Buttons, fields, menus and the other controls. Try each one on the page, then open it for the code.' },
  object: { to: '/objects', description: 'Things on a canvas that stand for something of yours, such as folders, cards and connectors.' },
  instrument: { to: '/instruments', description: 'What appears while you work on a canvas: selection frames, drawing tools and guides.' },
  place: { to: '/places', description: 'Areas of a canvas: named regions, filtered views, and what it looked like before.' },
  part: { to: '/parts', description: 'The small pieces that the rest is built from: labels, icons, status lights, keycaps and surfaces.' },
};
const LAYER_GROUPS: NavGroup[] = [...LAYERS].sort((a, b) => READING_ORDER.indexOf(a.layer) - READING_ORDER.indexOf(b.layer)).map(({ layer, label }) => ({
  label,
  ...LAYER_INDEXES[layer],
  items: membersOf(layer)
    .filter((m) => m.page)
    .map((m) => ({ to: m.page!, label: partLabel(m) })),
}));

export const NAV: NavGroup[] = [
  {
    label: 'Start',
    items: [
      { to: '/overview', label: 'Overview' },
      { to: '/layers', label: 'How it fits together' },
      { to: '/wip', label: 'Work in progress' },
      { to: '/changelog', label: 'Changelog' },
      { to: '/performance', label: 'Performance' },
    ],
  },
  LAYER_GROUPS[0],
  {
    label: 'Icons',
    to: '/icons',
    description: 'Browse MetalUI product, life, frosted and morphing icons, then open one for its motion, code and SVG downloads.',
    items: [
      { to: '/icons/frosted', label: 'Frosted icons', sidebar: true },
      { to: '/icons/morph', label: 'Morphing icons', sidebar: true },
      { to: '/icons/life', label: 'Life icons', sidebar: true },
      { to: '/icons/guide', label: 'Product icon guide' },
      { to: '/icons/life/guide', label: 'Life icon guide' },
    ],
  },
  {
    label: 'Foundations',
    to: '/foundations',
    description: 'The rules every MetalUI piece is built from: materials, color, type, spacing, and motion.',
    items: [
      { to: '/foundations/principles', label: 'Principles' },
      { to: '/foundations/color', label: 'Color & ink' },
      { to: '/foundations/typography', label: 'Typography' },
      { to: '/foundations/radius', label: 'Radius' },
      { to: '/foundations/spacing', label: 'Spacing' },
      { to: '/foundations/sizing', label: 'Sizing' },
      { to: '/foundations/elevation', label: 'Elevation' },
      { to: '/foundations/materials', label: 'Materials' },
      { to: '/foundations/sound', label: 'Sound' },
      { to: '/foundations/motion', label: 'Motion' },
      { to: '/foundations/transitions', label: 'Transitions' },
    ],
  },
  {
    label: 'Blocks',
    to: '/blocks',
    description: 'Complete interface examples composed from MetalUI: sharing, settings, tasks, and more.',
    items: [
      { to: '/blocks/studio-week', label: 'Studio week' },
      { to: '/blocks/ai-composer', label: 'AI composer' },
      { to: '/blocks/share-panel', label: 'Share panel' },
      { to: '/blocks/availability-picker', label: 'Availability picker' },
      { to: '/blocks/task-inbox', label: 'Task inbox' },
      { to: '/blocks/settings', label: 'Settings' },
    ],
  },
  ...LAYER_GROUPS.slice(1),
];
