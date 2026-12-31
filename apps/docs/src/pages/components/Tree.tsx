import * as React from 'react';
import { useDialKit } from 'dialkit';
import { Surface, Tree, type TreeNode } from '@unlocalhosted/metalui';
import { Icon } from '@unlocalhosted/metalui/icons';
import { type SpringName } from '../../../../../packages/metalui/src/motion/springs.generated';
import { SPRING_NAMES, springVars } from '../../ui/springTuning';
import reactSource from '../../../../../packages/metalui/src/components/tree/tree.tsx?raw';
import swiftSource from '../../../../../swift/Sources/MetalUI/Components/MetalTree.swift?raw';
import cssSource from '../../../../../packages/metalui/src/components/theme.css?raw';
import agentSource from '../../../../../packages/metalui/src/components/tree/tree.agent.md?raw';
import { ComponentPage } from '../../ui/ComponentPage';
import { Bench } from '../../ui/doc';

const region = <Icon name="region" />;
const note = <Icon name="note" />;

/** A canvas of notes from a day on the water, as its outline. */
const OUTLINE: TreeNode[] = [
  { id: 'walk', label: 'Morning walk', icon: region, trail: 3, children: [
    { id: 'jetty', label: 'North jetty, 6:40', icon: note },
    { id: 'slip', label: 'Oystercatchers on the slip', icon: <Icon name="image" /> },
    { id: 'chain', label: 'Mooring chain', icon: <Icon name="pen" /> },
  ] },
  { id: 'tides', label: 'Tides', icon: region, trail: 4, children: [
    { id: 'table', label: 'This week’s table', icon: <Icon name="link" /> },
    { id: 'springs', label: 'Spring tides', icon: region, trail: 2, children: [
      { id: 'march', label: 'March, 5.9 m', icon: note },
      { id: 'september', label: 'September, 5.7 m', icon: note },
    ] },
    { id: 'gauge', label: 'Reading the gauge', icon: note },
  ] },
  { id: 'boat', label: 'The boat', icon: region, trail: 3, children: [
    { id: 'hull', label: 'Hull, to sand', icon: <Icon name="task" /> },
    { id: 'rope', label: 'New rope, 12 mm', icon: <Icon name="task" /> },
    { id: 'name', label: 'Names we liked', icon: note },
  ] },
  { id: 'loose', label: 'Loose thoughts', icon: note },
];

function Outline() {
  const [chosen, setChosen] = React.useState(['march']);
  return (
    <Surface material="raise" radius="plate" className="w-full max-w-[300px] h-[432px] overflow-y-auto overscroll-contain p-mu-space-8">
      <Tree aria-label="Outline" items={OUTLINE} value={chosen} onValueChange={setChosen} defaultExpanded={['walk', 'tides', 'springs']} />
    </Surface>
  );
}

/** Several rows, and a branch that loads when it is opened. */
function Kinds() {
  const [picked, setPicked] = React.useState(['jetty', 'slip']);
  const [archive, setArchive] = React.useState<TreeNode>({ id: 'archive', label: 'Last year', icon: region, branch: true });
  const timer = React.useRef(0);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const load = (open: string[]) => {
    if (!open.includes('archive') || archive.children || archive.loading) return;
    setArchive((now) => ({ ...now, loading: true }));
    timer.current = window.setTimeout(() => setArchive((now) => ({ ...now, loading: false, trail: 2, children: [
      { id: 'winter', label: 'Winter storms', icon: note },
      { id: 'survey', label: 'Harbour survey', icon: note },
    ] })), 1400);
  };
  return (
    <Bench caption="several rows · loads when opened · a row that can’t be chosen">
      <div className="flex flex-wrap items-start justify-center gap-mu-group">
        <Surface material="raise" radius="plate" className="w-[260px] h-[272px] overflow-y-auto overscroll-contain p-mu-space-8">
          <Tree aria-label="Choose several" selection="multiple" items={OUTLINE} value={picked} onValueChange={setPicked} defaultExpanded={['walk']} />
        </Surface>
        <Surface material="raise" radius="plate" className="w-[260px] h-[272px] overflow-y-auto overscroll-contain p-mu-space-8">
          <Tree aria-label="Notebooks" items={[{ id: 'year', label: 'This year', icon: region, trail: 2, children: OUTLINE[2].children!.slice(0, 2) }, archive, { id: 'shared', label: 'Shared, view only', icon: <Icon name="lock" />, disabled: true }]} onExpandedChange={load} />
        </Surface>
      </div>
    </Bench>
  );
}

/* ─────────────────────────────────────────────────────────
 * DRAWER TUNER: the page's DialKit panel
 *
 *   open     the spring a branch slides out on
 *   shut     the spring it slides back on
 * Springs are the system's classes; slow stretches every duration.
 * ───────────────────────────────────────────────────────── */
function DrawerTuner() {
  const [open, setOpen] = React.useState<string[]>(['tides']);
  const d = useDialKit('Tree drawer', {
    open: { type: 'select', options: SPRING_NAMES, default: 'settle' },
    shut: { type: 'select', options: SPRING_NAMES, default: 'release' },
    slow: [1, 1, 10],
    toggle: { type: 'action', label: 'Open and shut Morning walk' },
  }, {
    onAction: () => setOpen((now) => (now.includes('walk') ? now.filter((id) => id !== 'walk') : [...now, 'walk'])),
  });
  const vars = {
    ...springVars('settle', d.open as SpringName, d.slow),
    ...springVars('release', d.shut as SpringName, d.slow),
  } as React.CSSProperties;
  return (
    <Bench>
      <Surface material="raise" radius="plate" className="w-[300px] h-[330px] overflow-y-auto overscroll-contain p-mu-space-8" style={vars} data-testid="tree-tuner">
        <Tree aria-label="Tuned outline" items={OUTLINE} expanded={open} onExpandedChange={setOpen} />
      </Surface>
    </Bench>
  );
}

export default function TreePage() {
  return (
    <ComponentPage
      title="Tree"
      lede="A nested list you open, close and choose from. A branch slides open like a drawer, and the rows below ride down on its edge."
      play={{ lede: 'Click a row to choose it and a chevron to open it, or double-click. With the keyboard: arrows, ↩, or type a name. Close a branch that holds the chosen row and look for its light.', caption: 'the outline of a canvas', node: <Outline /> }}
      more={[
        { id: 'kinds', title: 'Several rows, and rows that load', lede: 'In the first tree, Shift extends the choice and ⌘ or Ctrl adds one. A tap adds one on a touchscreen. In the second, Last year fetches its rows the first time it is opened.', node: <Kinds /> },
        { id: 'drawer', title: 'Tune the drawer', lede: 'The Tree drawer panel swaps the springs and stretches time. Toggle the branch part-way through and it turns round from where it is.', node: <DrawerTuner /> },
      ]}
      usage={`<Tree
  aria-label="Outline"
  items={outline}
  value={chosen}
  onValueChange={setChosen}
  defaultExpanded={['walk']}
/>`}
      sources={[
        { id: 'react', label: 'React', code: reactSource },
        { id: 'css', label: 'CSS', code: cssSource },
        { id: 'swift', label: 'SwiftUI', code: swiftSource },
        { id: 'agent', label: 'Agent guide', code: agentSource },
      ]}
      rules={[
        { id: 'TR1', title: 'A branch is a drawer', body: 'Its rows come from under it and go back there. The rows below never overlap them.', origin: 'Ours' },
        { id: 'TR2', title: 'The chevron opens, the row chooses', body: 'Looking inside a branch never changes what is chosen.', origin: 'macOS file lists' },
        { id: 'TR3', title: 'Hidden, not lost', body: 'A closed branch that holds the chosen row shows a small green light.', origin: 'Ours' },
        { id: 'TR4', title: 'One stop for Tab', body: 'Tab goes in and out of the tree. The arrows move inside it.', origin: 'WAI-ARIA' },
        { id: 'TR5', title: 'Rows hold no controls', body: 'Act on the chosen row from a toolbar or a menu. A button in a row can’t be reached with the arrows.', origin: 'WAI-ARIA' },
      ]}
    />
  );
}
