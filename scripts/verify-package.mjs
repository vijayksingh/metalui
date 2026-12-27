#!/usr/bin/env node
// Exercise the npm tarball or published registry version as a consumer, not the workspace symlink.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const registry = process.argv.includes('--registry');
const pkg = JSON.parse(readFileSync(join(root, 'packages/metalui/package.json'), 'utf8'));
const temp = mkdtempSync(join(tmpdir(), 'metalui-consumer-'));
try {
  const packed = registry ? null : JSON.parse(execFileSync('npm', [
    'pack', '--json', '--workspace', '@unlocalhosted/metalui', '--pack-destination', temp,
  ], { cwd: root, encoding: 'utf8' }))[0];
  const required = ['LICENSE', 'README.md', 'dist/index.js', 'dist/index.d.ts', 'dist/icons.js', 'dist/icons-life.js', 'dist/icons-frosted.js', 'dist/icons-frosted.d.ts', 'dist/sound.js', 'dist/sound.d.ts', 'dist/styles.css', 'dist/styles.unlayered.css', 'dist/icons.css', 'dist/icons-life.css'];
  const names = new Set(packed?.files.map((file) => file.path) ?? []);
  for (const path of required) {
    if (packed && !names.has(path)) throw new Error(`npm tarball missing ${path}`);
  }
  execFileSync('npm', [
    'install', '--prefix', temp, '--ignore-scripts', '--no-audit', '--no-fund', '--no-save',
    registry ? `${pkg.name}@${pkg.version}` : join(temp, packed.filename), 'react@^19', 'react-dom@^19', '@types/react@^19', 'motion@^13',
  ], { cwd: root, stdio: 'pipe' });
  if (registry) for (const path of required) {
    if (!existsSync(join(temp, 'node_modules', '@unlocalhosted', 'metalui', path))) throw new Error(`Registry package missing ${path}`);
  }
  // Compile a real installed-package source host: legacy void handlers may infer
  // an arbitrary return, while explicit false still refuses source ownership.
  const typedConsumer = join(temp, 'source-host.tsx');
  writeFileSync(typedConsumer, `
import { NumericCue, DateCue } from '@unlocalhosted/metalui';
const writes: string[] = [];
const captures = new Set<string>();
const voidBegin: () => void = () => {};
const voidWrite: (words: string) => void = () => {};
export function SourceHost() {
  return <>
    <NumericCue label="Sleep" value={{ value: 6, unit: 'h' }}
      units={[{ id: 'h', label: 'hours', factor: 1, format: String, source: String }]}
      min={0} max={24} footprint={['24']} onValueChange={() => {}}
      onBegin={() => captures.add('sleep')} onSourceChange={words => writes.push(words)} />
    <DateCue label="Delivery" value="2026-10-04" today="2026-10-03"
      min="2026-10-01" max="2026-10-31" footprint={['2026-10-31']} onValueChange={() => {}}
      onBegin={() => captures.add('date')} onSourceChange={words => writes.push(words)} />
    <NumericCue label="Refused quantity" value={{ value: 6, unit: 'h' }}
      units={[{ id: 'h', label: 'hours', factor: 1, format: String, source: String }]}
      min={0} max={24} footprint={['24']} onValueChange={() => {}}
      onBegin={() => false} onSourceChange={() => false} />
    <DateCue label="Refused date" value="2026-10-04" today="2026-10-03"
      min="2026-10-01" max="2026-10-31" footprint={['2026-10-31']} onValueChange={() => {}}
      onBegin={() => false} onSourceChange={() => false} />
    <NumericCue label="Void quantity" value={{ value: 6, unit: 'h' }}
      units={[{ id: 'h', label: 'hours', factor: 1, format: String, source: String }]}
      min={0} max={24} footprint={['24']} onValueChange={() => {}}
      onBegin={voidBegin} onSourceChange={voidWrite} />
    <DateCue label="Void date" value="2026-10-04" today="2026-10-03"
      min="2026-10-01" max="2026-10-31" footprint={['2026-10-31']} onValueChange={() => {}}
      onBegin={voidBegin} onSourceChange={voidWrite} />
  </>;
}
`);
  execFileSync('node', [join(root, 'node_modules/typescript/bin/tsc'), '--noEmit', '--strict', '--skipLibCheck',
    '--target', 'ES2022', '--module', 'ESNext', '--moduleResolution', 'Bundler', '--jsx', 'react-jsx', typedConsumer],
  { cwd: temp, stdio: 'inherit' });
  const smoke = `
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, Surface, NumericCue, EnumCue, DateCue, ColourCue, TagCue, PersonCue, LinkCue, TooltipProvider } from '@unlocalhosted/metalui';
import { SendAwayIcon } from '@unlocalhosted/metalui/icons';
import { LifeIcon } from '@unlocalhosted/metalui/icons/life';
import * as Sound from '@unlocalhosted/metalui/sound';
const html = renderToStaticMarkup(createElement(Surface, { material: 'raise' }, createElement(Button, { cap: 'primary' }, 'Send')));
if (!html.includes('recipe-surface-raise') || !html.includes('recipe-button-primary') || !html.includes('Send')) throw new Error('React package render failed');
// Exercise controlled source controls through the installed tarball, including their Base UI dependencies.
const noop = () => {};
const cues = [
  [NumericCue, { value: { value: 6, unit: 'h' }, units: [{ id: 'h', label: 'hours', factor: 1, format: String, source: String }], min: 0, max: 24, footprint: ['24'], label: 'Sleep', onValueChange: noop }, 'mu-numeric-cue'],
  [EnumCue, { value: '#done', choices: [{ value: '#todo' }, { value: '#done' }], label: 'Task', onChange: noop }, 'mu-enum-cue'],
  [DateCue, { value: '2026-10-04', today: '2026-10-03', min: '2026-10-01', max: '2026-10-31', footprint: ['2026-10-31', 'tomorrow'], label: 'Delivery', onValueChange: noop }, 'mu-date-cue'],
  [ColourCue, { value: '#FF6B3D', label: 'Ink', onChange: noop }, 'mu-colour-cue'],
  [TagCue, { value: '#poster', recentTags: ['#poster', '#studio'], label: 'Tag', onChange: noop }, 'mu-enum-cue'],
  [PersonCue, { value: 'Sam', choices: [{ value: 'Sam' }, { value: 'Alexandra Rivera' }], label: 'Assigned person', onChange: noop }, 'mu-person-cue'],
  [LinkCue, { value: 'https://metalui.dev', footprint: ['https://metalui.dev/components/calendar'], label: 'Reference', onChange: noop }, 'mu-link-cue'],
];
for (const [Control, props, marker] of cues) {
  const rendered = renderToStaticMarkup(createElement(TooltipProvider, null, createElement(Control, props)));
  if (!rendered.includes(marker) || !rendered.includes(props.label)) throw new Error('Installed cue render failed: ' + props.label);
}
const namedGlyph = renderToStaticMarkup(createElement(SendAwayIcon, { title: 'Send away', animate: false, size: 16 }));
if (!namedGlyph.includes('mu-ic-send-away') || !namedGlyph.includes('<path') || !namedGlyph.includes('<title>Send away</title>') || !LifeIcon) throw new Error('Icon subpath render failed');
if (!Object.keys(Sound).length) throw new Error('Sound subpath failed');
// Every capitalised export of every entry renders on the server from the installed tarball:
// with no props, or with the smallest props its types require, inside the parent it needs.
const M = await import('@unlocalhosted/metalui');
const Icons = await import('@unlocalhosted/metalui/icons');
const Life = await import('@unlocalhosted/metalui/icons/life');
const Frosted = await import('@unlocalhosted/metalui/icons/frosted');
const e = createElement;
const choices = [{ value: 'Day', label: 'Day' }, { value: 'Week', label: 'Week' }];
const needs = {
  Attachment: { name: 'report.pdf' },
  Avatar: { name: 'Sam Rivera' },
  AvatarGroup: { people: [{ name: 'Sam Rivera' }, { name: 'Ana Ito' }], 'aria-label': 'Team' },
  Breadcrumbs: { items: [{ id: '/', label: 'Home', href: '/' }, { id: '/docs', label: 'Docs' }] },
  CodeCard: { code: 'const answer = 42;' },
  ColourCue: { value: '#FF6B3D', label: 'Ink', onChange: noop },
  CommandPalette: { open: true, onOpenChange: noop, items: [{ id: 'open', label: 'Open', section: 'ACTIONS' }], onRun: noop },
  Connector: { from: { x: 0, y: 0, attached: true }, to: { x: 40, y: 20, attached: false } },
  DateCue: cues[2][1],
  EnumCue: cues[1][1],
  FilterBar: { query: 'cats', onClose: noop, glyphs: { filter: e('span'), close: e('span') } },
  LensBar: { query: 'cats', onClose: noop, glyphs: { lens: e('span'), close: e('span') } },
  LineHandles: { from: { x: 0, y: 0 }, to: { x: 10, y: 10 }, state: 'selected' },
  LinkCue: cues[6][1],
  MorphPart: { name: 'title', children: e('span', null, 'Title') },
  MorphShape: { material: 'chrome', children: e('div', null, 'Body') },
  NumericCue: cues[0][1],
  PersonCue: cues[5][1],
  PreviewCard: { preview: { title: 'MetalUI' }, children: e('a', { href: '/' }, 'MetalUI') },
  ProvenanceTooltip: { source: 'From your notes', children: e('span', null, 'tired') },
  RenameEditor: { value: 'report.pdf', onRename: noop, onCancel: noop },
  Segmented: { options: choices, 'aria-label': 'Range' },
  Select: { options: choices },
  SnapGuides: { guides: [{ axis: 'vertical', position: 10, start: 0, end: 100, kind: 'edge' }] },
  Sparkline: { points: [{ value: 1 }, null, { value: 3 }] },
  SplitButton: { children: e(M.Button, null, 'Save'), menu: e('span', null, 'Save as'), menuLabel: 'More ways to save' },
  SplitPane: { label: 'Divider', children: [e('div', null, 'Left'), e('div', null, 'Right')] },
  SuggestionChip: { label: 'Track as mood?', confidence: 0.8, onAccept: noop, onDismiss: noop },
  Swatch: { hex: '#FF6B3D' },
  Switcher: { options: choices, 'aria-label': 'Range' },
  TabList: { items: choices, 'aria-label': 'Sections' },
  Table: { columns: [{ key: 'name', header: 'Name' }], rows: [{ name: 'Sam' }], rowKey: (row) => row.name, caption: 'People' },
  TagCue: cues[4][1],
  Weather: { place: 'Lisbon', hour: 14, sky: 'clear', condition: 'Clear', temp: 21 },
  WeatherTile: { sky: 'rain', hour: 9, temp: 12, name: 'Oslo' },
  InkPicks: { value: M.INKS[0]?.id ?? M.INKS[0], onValueChange: noop },
  WidthPicks: { value: M.INK_WIDTHS[0]?.id ?? M.INK_WIDTHS[0], onValueChange: noop },
  ToolButton: { label: 'Pen', icon: e('span') },
  ToolbarSearch: { onOpen: noop },
  MenuItem: { children: 'Rename' },
  MenuCheckboxItem: { children: 'Show grid' },
  TabPanel: { value: 'Day', children: 'Panel' },
};
const inToolbar = (child) => e(M.Toolbar, { 'aria-label': 'Tools' }, child);
const parents = {
  InkPicks: inToolbar, WidthPicks: inToolbar, ToolButton: inToolbar, ToolbarSearch: inToolbar, ToolbarSeparator: inToolbar,
  MenuItem: (child) => e(M.Menu, { trigger: e(M.Button, null, 'More'), defaultOpen: true }, child),
  MenuCheckboxItem: (child) => e(M.Menu, { trigger: e(M.Button, null, 'More'), defaultOpen: true }, child),
  TabPanel: (child) => e(M.Tabs, { defaultValue: 'Day' }, child),
  TabList: (child) => e(M.Tabs, { defaultValue: 'Day' }, child),
};
const iconNeeds = {
  Icon: { name: Icons.ICON_NAMES[0] },
  MorphIcon: { name: Icons.MORPH_NAMES[0] },
  MorphGlyph: { frame: Icons.partsFrom([]) },
  LifeIcon: { name: Life.LIFE_ICON_NAMES[0] },
  FrostedIcon: { name: Frosted.FROSTED_ICON_NAMES[0] },
};
const classes = new Set(['CueDocument', 'SpatialFieldController']);
const failures = [];
let rendered = 0;
for (const [entry, exports] of [['.', M], ['/icons', Icons], ['/icons/life', Life], ['/icons/frosted', Frosted]]) {
  for (const [name, value] of Object.entries(exports)) {
    if (!/^[A-Z]/.test(name) || classes.has(name)) continue;
    if (typeof value !== 'function' && !(value && typeof value === 'object' && value.$$typeof)) continue;
    const element = e(value, (entry === '.' ? needs[name] : iconNeeds[name]) ?? {});
    try {
      renderToStaticMarkup(e(TooltipProvider, null, (parents[name] ?? ((child) => child))(element)));
      rendered += 1;
    } catch (error) {
      failures.push(\`\${entry} \${name}: \${String(error.message).split('\\n')[0]}\`);
    }
  }
}
if (failures.length) throw new Error(\`\${failures.length} exports failed to render:\\n  \${failures.join('\\n  ')}\`);
if (rendered < 140) throw new Error(\`Only \${rendered} exports rendered; the export scan is broken\`);
console.log(\`Every export renders: \${rendered} components across ., /icons, /icons/life and /icons/frosted\`);
const css = readFileSync(new URL('./node_modules/@unlocalhosted/metalui/dist/styles.css', import.meta.url), 'utf8');
if (!css.includes('.recipe-button-primary') || !css.includes('.recipe-surface-raise') || !css.includes('--mu-page')) throw new Error('Component CSS missing');
const flat = readFileSync(new URL('./node_modules/@unlocalhosted/metalui/dist/styles.unlayered.css', import.meta.url), 'utf8');
if (/@layer\\b/.test(flat) || !flat.includes('.recipe-button-primary')) throw new Error('styles.unlayered.css is wrong');
if (css.includes('button,input,optgroup')) throw new Error('Global reset leaked into component CSS');
`;
  const script = join(temp, 'smoke.mjs');
  writeFileSync(script, smoke);
  execFileSync('node', [script], { cwd: temp, stdio: 'inherit' });
  // Exercise the same installed package after a real consumer bundles and tree-shakes it.
  const bundled = join(temp, 'bundled-smoke.mjs');
  await build({ entryPoints: [script], outfile: bundled, bundle: true, format: 'esm',
    platform: 'node', target: 'node22', treeShaking: true, logLevel: 'error',
    // Base UI's bundled CommonJS shim loads external React through Node's ESM bridge.
    banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
    external: ['react', 'react/*', 'react-dom', 'react-dom/*', 'node:*'], loader: { '.css': 'empty' } });
  execFileSync('node', [bundled], { cwd: temp, stdio: 'inherit' });
  // The peer range is react >=18: run the same smoke again on React 18.
  execFileSync('npm', ['install', '--prefix', temp, '--ignore-scripts', '--no-audit', '--no-fund', '--no-save',
    registry ? `${pkg.name}@${pkg.version}` : join(temp, packed.filename), 'react@^18', 'react-dom@^18', 'motion@^13'], { cwd: root, stdio: 'pipe' });
  const react18 = JSON.parse(readFileSync(join(temp, 'node_modules/react/package.json'), 'utf8')).version;
  if (!react18.startsWith('18.')) throw new Error(`Expected React 18 for the second pass, got ${react18}`);
  execFileSync('node', [script], { cwd: temp, stdio: 'inherit' });
  const baseUi = JSON.parse(readFileSync(join(temp, 'node_modules/@base-ui/react/package.json'), 'utf8')).version;
  console.log(`Package consumer: ${pkg.name}@${pkg.version} from ${registry ? 'registry' : 'local tarball'}, source-host types, controlled cues, React render and CSS passed on React 19 and ${react18}, Base UI ${baseUi}`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
