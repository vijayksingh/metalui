// @ts-nocheck — every value here is wrong on purpose
/** The pieces a host puts together itself, toasts and forms: exported, and in no other list here until a name count found them. */
import { React, M, I, LONG, WORDS, EMOJI, RTL, HTML, sleep, type Case } from './rig';
import type { Play } from './gremlin';
import * as F from '@unlocalhosted/metalui/icons/frosted';
import * as L from '@unlocalhosted/metalui/icons/life';
const { Icon } = I as any; const noop = () => {}; const X = M as any;
const text = { long: LONG, words: WORDS, emoji: EMOJI, rtl: RTL, html: HTML, empty: '' } as Record<string, string>;
const each = (name: string, make: (t: string) => React.ReactNode): Case[] => Object.entries(text).map(([k, t]) => [`${name} ${k}`, () => make(t)]);
const ic = <Icon name="pin" />;
const Both = ({ children }: { children: React.ReactNode }) => <>{children}</>;
const year = (y: number) => { const d = new Date(0); d.setFullYear(y); return d; };
const num: any = { value: { value: 5, unit: 'usd' }, units: [{ id: 'usd', label: 'Dollars', factor: 1, format: (n: number) => `$${n}`, source: (n: number) => `$${n}` }], footprint: ['$100'], min: 0, max: 100, label: 'Budget', onValueChange: noop };
const box = { position: 'relative', height: 60 } as const;

/** Shows the given toasts once, as a host does after something happened. */
function Said({ all }: { all: any[] }) { const toast = X.useToast(); React.useEffect(() => { all.forEach((t) => toast.show(t)); }, []); return <i>said</i>; }
const say = (...all: any[]) => <X.ToastProvider><Said all={all} /></X.ToastProvider>;

/** Opens its menu with a right click, as a person does. */
function Right({ children }: { children: React.ReactElement }) {
  const at = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { const el = at.current!.firstElementChild!; const r = el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 4, clientY: r.top + 4, button: 2 })); }, []);
  return <div ref={at}>{children}</div>;
}
function Field({ scene, carry }: { scene: any; carry?: [any, any] }) {
  const [c] = React.useState(() => new X.SpatialFieldController());
  React.useEffect(() => { c.setScene(scene); if (carry) { c.setProjection(...carry); c.endProjection(false); c.setProjection(...carry); } }, []);
  return <div style={box}><X.SpatialFieldCanvas controller={c} /></div>;
}
const rect = { x: 5, y: 5, width: 60, height: 20 };

export const cases: Case[] = [
  ...each('Toast', (t) => say({ title: t, sub: t, undo: noop })), ...each('Toast error', (t) => say({ title: t, sub: t, tone: 'error' })),
  ['Toast nothing', () => say({})], ['Toast null words', () => say({ title: null, sub: null })], ['Toast odd kind', () => say({ title: 'Saved', tone: 'zz', glyph: 'zz' })],
  ['Toast odd time', () => say({ title: 'A', timeout: NaN }, { title: 'B', timeout: -5 }, { title: 'C', timeout: Infinity })], ['Toast forty', () => say(...Array.from({ length: 40 }, (_, i) => ({ title: `Moved ${i}`, undo: noop })))], ['Toast same five times', () => say(...Array(5).fill({ title: 'Saved' }))],
  ...each('ContextMenu', (t) => <Right><X.ContextMenu heading={t} menu={<><X.MenuItem icon={ic} shortcut={t}>{t}</X.MenuItem><X.MenuSeparator /><X.MenuItem danger>{t}</X.MenuItem></>}><div style={{ width: 60, height: 30 }}>here</div></X.ContextMenu></Right>),
  ['ContextMenu nothing inside', () => <Right><X.ContextMenu menu={null}><div>here</div></X.ContextMenu></Right>], ['ContextMenu sixty', () => <Right><X.ContextMenu menu={Array.from({ length: 60 }, (_, i) => <X.MenuItem key={i}>Choice {i + 1}</X.MenuItem>)}><div>here</div></X.ContextMenu></Right>],
  ...each('Form', (t) => <X.Form errors={{ a: t }}><X.Fieldset><X.Fieldset.Legend>{t}</X.Fieldset.Legend><X.FormField name="a"><X.FormField.Label>{t}</X.FormField.Label><X.Field><X.Field.Input /></X.Field><X.FormField.Error /></X.FormField></X.Fieldset></X.Form>),
  ['Form nothing inside', () => <X.Form errors={{ zz: 'gone' }}>{null}</X.Form>], ['Form errors null', () => <X.Form errors={null}><X.FormField name="a"><X.Field><X.Field.Input /></X.Field><X.FormField.Error /></X.FormField></X.Form>],
  ...each('RadioKeys', (t) => <X.RadioKeys aria-label="r" defaultValue="a"><X.RadioKeys.Key value="a">{t}</X.RadioKeys.Key><X.RadioKeys.Key value="b">{t}</X.RadioKeys.Key></X.RadioKeys>), ['RadioKeys unknown', () => <X.RadioKeys aria-label="r" value="zz"><X.RadioKeys.Key value="a">A</X.RadioKeys.Key></X.RadioKeys>], ['RadioKeys alike', () => <X.RadioKeys aria-label="r" defaultValue="a"><X.RadioKeys.Key value="a">A</X.RadioKeys.Key><X.RadioKeys.Key value="a">B</X.RadioKeys.Key></X.RadioKeys>], ['RadioKeys none', () => <X.RadioKeys aria-label="r">{null}</X.RadioKeys>],
  ...each('ToggleGroup', (t) => <X.ToggleGroup aria-label="g" defaultValue={['a']}><X.Toggle value="a">{t}</X.Toggle><X.Toggle value="b">{t}</X.Toggle></X.ToggleGroup>), ...each('ToggleGroup joined', (t) => <X.ToggleGroup joined aria-label="g" defaultValue={['a']}><X.Toggle value="a">{t}</X.Toggle><X.Toggle value="b">{t}</X.Toggle></X.ToggleGroup>), ['ToggleGroup none', () => <X.ToggleGroup joined aria-label="g">{null}{false}</X.ToggleGroup>], ['ToggleGroup thirty joined', () => <X.ToggleGroup joined aria-label="g" multiple>{Array.from({ length: 30 }, (_, i) => <X.Toggle key={i} value={`${i}`}>Key {i}</X.Toggle>)}</X.ToggleGroup>],
  ...each('Segmented', (t) => <X.Segmented aria-label="s" options={[{ value: 'a', label: t }, { value: 'b', label: 'B' }]} defaultValue="b" />),
  ...each('Select groups', (t) => <X.Select aria-label="s" defaultOpen options={[{ label: t, options: [{ value: 'a', label: t, lead: ic }] }, { label: 'Empty', options: [] }]} defaultValue="a" />), ['Select sixty in groups', () => <X.Select aria-label="s" defaultOpen options={[{ label: 'All', options: Array.from({ length: 60 }, (_, i) => ({ value: `${i}`, label: `Choice ${i + 1}` })) }]} />],
  ...each('Cues', (t) => <X.MarkLine>Word <X.MarkInferred resolved={t}>{t}</X.MarkInferred> <X.MarkUrgency /> <X.MarkLife label={t}>{ic}</X.MarkLife> <X.CueUrl href="#" host={t} glyph={ic} /> <X.Cue kind="tag" recognition="1" resolved={t}>{t}</X.Cue></X.MarkLine>), ['Cue odd kind', () => <X.MarkLine><X.Cue kind="zz">word</X.Cue></X.MarkLine>], ['Cue not words', () => <X.MarkLine><X.Cue kind="tag">{5}</X.Cue><X.Cue kind="hex" swatch>{null}</X.Cue></X.MarkLine>],
  ...each('SwapText', (t) => <X.SwapText value={t} />), ['SwapText null', () => <X.SwapText value={null} />], ['SwapIcon null', () => <X.SwapIcon swapKey={undefined}>{null}</X.SwapIcon>],
  ...each('Surface', (t) => <X.Surface material="panel" radius="card">{t}</X.Surface>), ['Surface odd', () => <><X.Surface material="zz" radius="zz">word</X.Surface><X.Surface>word</X.Surface></>],
  ...each('Well', (t) => <X.Well variant="region" radius="region" over hue="red">{t}</X.Well>), ['Well odd', () => <><X.Well variant="zz" radius="zz" hue="zz">word</X.Well><X.Well>word</X.Well></>],
  ...each('GlassFace', (t) => <X.GlassFace><X.GlassFace.Screen>{t}</X.GlassFace.Screen></X.GlassFace>),
  ['Glyph odd', () => <><X.Glyph size="zz" tone="zz">{ic}</X.Glyph><X.Glyph>{null}</X.Glyph></>], ['Led odd', () => <><X.Led kind="zz" /><X.Led kind="live" size="zz" gesture="zz" /><X.Led /></>], ['Rule odd', () => <><X.Rule orientation="zz" tone="zz" /><X.Rule orientation="horizontal" /></>], ['Dimple odd', () => <><X.Dimple aria-label="d" mixed doing defaultChecked /><X.Dimple aria-label="d" ghost /></>],
  ['Status odd', () => <><X.StatusBadge led="zz" tone="zz" surface="zz" glyph="zz">word</X.StatusBadge><X.StatusBadge led="live" surface="frosted" solid>{null}</X.StatusBadge></>],
  ['Icon not in the set', () => <>{React.createElement(Icon, { name: 'zz' })}{React.createElement(Icon, { name: 'zz', animate: false, size: 14, act: 1 })}{React.createElement(I.MorphIcon, { name: 'zz' })}{React.createElement(Icon, { name: 'constructor' })}</>],
  ['WeatherGlyph odd', () => <><X.WeatherGlyph kind="zz" width={21} /><X.WeatherGlyph kind="clear" hour={NaN} width={21} /></>],
  ['MemoryScrubber odd', () => <><X.MemoryScrubber start={5} end={5} value={5} onValueChange={noop} shape="dial" /><X.MemoryScrubber start={0} end={10} value={3} onValueChange={noop} marks={[NaN, 900]} title={LONG} shape="dial" format={() => LONG} /></>],
  ...each('Provenance in a provider', (t) => <X.ProvenanceProvider><X.ProvenanceTooltip open source={t}><span>x</span></X.ProvenanceTooltip><X.ProvenanceTooltip open source="b"><span>y</span></X.ProvenanceTooltip></X.ProvenanceProvider>),
  ['SlidingIndicator none', () => <div style={box}><X.SlidingIndicator className="bg-ink" /></div>],
  ['MorphShape odd', () => <><X.MorphShape material="zz" name={RTL}><div>{null}</div></X.MorphShape><X.MorphShape material="pop" name="same"><div>one</div></X.MorphShape><X.MorphShape material="pop" name="same"><div>two</div></X.MorphShape></>],
  ['SpatialField nothing', () => <Field scene={{ regions: [] }} />], ['SpatialField odd', () => <Field scene={{ regions: [{ id: 'a', rect: { x: NaN, y: 0, width: -5, height: Infinity } }, { id: 'a', rect }], objects: [{ x: -1e9, y: 0, width: 2e9, height: 9 }] }} carry={[{ x: NaN, y: 1, width: 5, height: 5 }, 'zz']} />], ['SpatialField no regions', () => <Field scene={{}} carry={[rect, 'a']} />],
];

/** What a page has before its data arrives, or after a record was deleted: no list, a list with holes, an entry with its fields missing. */
const gone = [undefined, null] as any[];
const lists: Record<string, (list: any) => React.ReactNode> = {
  Select: (l) => <X.Select aria-label="a" options={l} />, Combobox: (l) => <X.Combobox aria-label="a" items={l} />, Switcher: (l) => <X.Switcher aria-label="a" options={l} />, Tabs: (l) => <X.Tabs><X.TabList aria-label="a" items={l} /></X.Tabs>,
  TagField: (l) => <X.TagField aria-label="a" value={l} suggestions={l} />, Tree: (l) => <X.Tree aria-label="a" items={l} />, Breadcrumbs: (l) => <X.Breadcrumbs items={l} />, Table: (l) => <X.Table caption="a" columns={[{ key: 'a', header: 'A' }]} rows={l} rowKey={(r: any) => r.a} />, 'Table columns': (l) => <X.Table caption="a" columns={l} rows={[{ a: 1 }]} rowKey={(r: any) => r.a} />,
  CommandPalette: (l) => <X.CommandPalette open onOpenChange={noop} onRun={noop} items={l} />, AvatarGroup: (l) => <X.AvatarGroup aria-label="a" people={l} />, Sparkline: (l) => <X.Sparkline points={l} />, CheckboxGroup: (l) => <X.CheckboxGroup allValues={l} value={l}><X.CheckboxGroup.Item value="a">A</X.CheckboxGroup.Item></X.CheckboxGroup>, ToolStrip: (l) => <X.TooltipProvider><X.ToolStrip label="a" items={l} /></X.TooltipProvider>,
  EnumCue: (l) => <X.EnumCue label="a" value="a" choices={l} onChange={noop} />, PersonCue: (l) => <X.PersonCue label="a" value="a" choices={l} onChange={noop} />, TagPicker: (l) => <X.TagCue.Picker recentTags={l} label="a" onChoose={noop} />, 'Fan picker': (l) => <X.TooltipProvider><X.Fan aria-label="a"><X.Fan.Picker label="a" value="a" options={l} onValueChange={noop} /></X.Fan></X.TooltipProvider>,
  DotDisplay: (l) => <X.DotDisplay cols={4} rows={2} dots={l} inks={['ink']} />, Weather: (l) => <X.Weather place="a" hour={9} sky="rain" condition="a" temp={4} hours={l} days={l} animate={false} />, Day: (l) => <X.Day date={new Date(2026, 1, 1)} animate={false} lines={l} />, SnapGuides: (l) => <div style={box}><X.SnapGuides guides={l} /></div>, HoverEngraving: (l) => <X.HoverEngraving open immediate kind="a" details={l} tags={l} />, Provenance: (l) => <X.ProvenanceTooltip open source="a" detail={l}><span>x</span></X.ProvenanceTooltip>,
  Folder: (l) => <X.Folder name="a" count={1} peeks={l} />, TimeScrubber: (l) => <X.TimeScrubber start={0} end={9} value={3} marks={l} onValueChange={noop} />, 'Slider marks': (l) => <X.Slider aria-label="a" value={3} marks={l} />, DatePicker: (l) => <X.DatePicker aria-label="a" presets={l} />,
};
const bare: Record<string, (t: any) => React.ReactNode> = {
  Select: (t) => <X.Select aria-label="a" defaultOpen options={[{ value: 'a', label: t }, { value: t, label: 'B' }]} defaultValue="a" />, Combobox: (t) => <X.Combobox aria-label="a" items={[t, 'b']} defaultOpen />, Switcher: (t) => <X.Switcher aria-label="a" options={[{ value: 'a', label: t }]} defaultValue="a" />, Tabs: (t) => <X.Tabs defaultValue="a"><X.TabList aria-label="a" items={[{ value: 'a', label: t }]} /></X.Tabs>,
  TagField: (t) => <X.TagField aria-label="a" defaultValue={[t, 'b']} suggestions={[t]} />, Tree: (t) => <X.Tree aria-label="a" items={[{ id: 'a', label: t, children: t }]} defaultExpanded={['a']} />, Breadcrumbs: (t) => <X.Breadcrumbs items={[{ id: 'a', label: t }, { id: t, label: 'b' }]} />, CommandPalette: (t) => <X.CommandPalette open onOpenChange={noop} onRun={noop} defaultQuery="b" items={[{ id: 'a', label: t, section: t, keywords: t }, { id: 'b', label: 'b', section: 's' }]} />,
  Avatar: (t) => <><X.Avatar name={t} /><X.AvatarGroup aria-label="a" people={[{ name: t }, { name: 'b' }]} /></>, Attachment: (t) => <X.Attachment name={t} size={t} />, Folder: (t) => <X.Folder name={t} count={t} />, Mark: (t) => <X.MarkLine><X.Mark kind="tag">{t}</X.Mark><X.MarkUrl host={t} href={t} /></X.MarkLine>, LinkCard: (t) => <X.LinkCard href={t} host={t} preview={t} />, LinkCue: (t) => <X.LinkCue label="a" value={t} footprint={['a']} />,
  TagCue: (t) => <X.TagCue value={t} label="a" recentTags={[t]} onValueChange={noop} />, DateCue: (t) => <X.DateCue value={t} label="a" today={t} min={t} max={t} footprint={['a']} onValueChange={noop} />, ColourCue: (t) => <X.ColourCue value={t} label={t} onValueChange={noop} />, NumericCue: (t) => <X.NumericCue value={t} units={t} footprint={['a']} label="a" onValueChange={noop} />, CodeCard: (t) => <X.CodeCard code={t} lang={t} />, RenameEditor: (t) => <X.RenameEditor value={t} file onRename={noop} onCancel={noop} />,
  Kbd: (t) => <X.Kbd>{t}</X.Kbd>, Island: (t) => <X.Island title={t} detail={t} tone={t} />, Status: (t) => <X.StatusBadge led={t}>{t}</X.StatusBadge>, SuggestionChip: (t) => <X.SuggestionChip label={t} confidence={t} onAccept={noop} onDismiss={noop} />, Textarea: (t) => <X.Textarea aria-label="a" defaultValue={t} />, PasscodeField: (t) => <X.PasscodeField aria-label="a" defaultValue={t} length={t} />, Dial: (t) => <X.Dial aria-label="a" value={t} min={t} max={t} onValueChange={noop} curl={1} />, Slider: (t) => <X.Slider aria-label="a" value={t} min={t} max={t} showValue />,
  Pagination: (t) => <X.Pagination page={t} count={t} onPageChange={noop} />, Calendar: (t) => <X.Calendar value={t} month={t} min={t} max={t} />, Progress: (t) => <><X.Progress value={t} label={t} showValue /><X.Meter value={t} label={t} showValue /></>, SelectionFrame: (t) => <div style={box}><X.SelectionFrame state="selected" size={t} readout /></div>, Connector: (t) => <svg width="90" height="40"><X.Connector from={t} to={t} /></svg>, Lasso: (t) => <div style={box}><X.Lasso rect={t} count={t} /></div>, Swatch: (t) => <X.Swatch hex={t} />, Weather: (t) => <X.Weather place={t} hour={t} sky={t} condition={t} temp={t} hours={[]} days={[{ name: t, kind: t, low: t, high: t }]} animate={false} />,
  Surface: (t) => <X.Surface material="panel">{t}</X.Surface>, Region: (t) => <X.Region width={t} height={t} name={t} count={t} />, PastBanner: (t) => <X.PastBanner moment={t} onBack={noop} />, PreviewCard: (t) => <X.PreviewCard open preview={t}><a href="#">l</a></X.PreviewCard>, Tooltip: (t) => <X.TooltipProvider><X.Tooltip open label={t}><X.Button>T</X.Button></X.Tooltip></X.TooltipProvider>, Icon: (t) => <>{React.createElement(Icon, { name: t })}</>,
};
for (const [name, make] of Object.entries(lists)) for (const [how, v] of [['undefined', undefined], ['null', null], ['of holes', [null, undefined]]] as const) cases.push([`${name} · list ${how}`, () => make(v)]);
for (const [name, make] of Object.entries(bare)) for (const v of gone) cases.push([`${name} · field ${v}`, () => make(v)]);

/** Words and amounts as they come out of a settings file or a saved note: right type, wrong value. */
const saved: Record<string, () => React.ReactNode> = {
  'Frosted tone and pose': () => <>{[{ tone: 'mint' }, { tone: 'constructor' }, { tone: null }, { tone: {} }, { pose: 'active' }, { pose: 'toString' }].map((o, i) => React.createElement(F.FrostedIcon, { key: i, name: F.FROSTED_ICON_NAMES[0], ...o }))}{React.createElement(F.FrostedIcon, { name: 'zz' })}</>,
  'Life icon name': () => <>{React.createElement(L.LifeIcon, { name: 'zz' })}{React.createElement(L.LifeIcon, { name: 'coffee', title: 42 })}</>,
  'Icon turn': () => <>{[Infinity, NaN, 1e12, -90, 450].map((turn, i) => React.createElement(I.MorphIcon, { key: i, name: 'chevron', turn }))}</>, 'Icon title': () => <>{React.createElement(Icon, { name: 'pin', title: 42 })}</>,
  'Number languages': () => <><X.NumberField label="a" defaultValue={3} locale="en_US" format={{ style: 'currency', currency: 'BAD' }} /><X.Meter label="a" value={3} locale="en_US" format={{ style: 'currency' }} showValue /><X.Progress label="a" value={3} locale="??" showValue /><X.Slider aria-label="a" value={3} locale="en_US" showValue /><X.NumericCue {...num} locale="en_US" numberFormat={{ style: 'zz' }} /></>,
  'Slider step too small': () => <X.Slider aria-label="a" value={3} step={1e-105} />, 'Slider holes': () => <><X.Slider aria-label="a" value={3} marks="abc" ticks={[null]} /><X.Dial aria-label="a" value={3} min={0} max={9} onValueChange={noop} curl={0} marks={null} ticks={[null]} /></>,
  'Weather scale': () => <><X.Weather place="a" hour={9} sky="rain" condition="a" temp={4} days={[{ name: 'M', kind: 'constructor', low: 1, high: 4 }]} scale={[2 ** 53, 2 ** 53]} animate={false} /><X.Weather place="a" hour={9} sky="toString" condition="a" temp={4} days={[{ name: 'M', kind: 'rain', low: 1, high: 4 }]} scale={null} animate={false} /></>,
  'Weather clouds': () => <>{[[{ x: 0.5, y: -Infinity, size: 5 }], [{ x: 0.5, y: 0.2, size: 1e16 }], [{ x: 1e300, y: 1e300, size: 1e300 }], [null], 'abc'].map((clouds, i) => <X.Weather key={i} place="a" hour={9} sky={{ clouds, rain: 1, thunder: true, snow: Infinity }} condition="a" temp={4} animate={false} />)}</>, 'Weather size': () => <X.Weather.Root size="huge"><X.Weather.Sky hour={9} sky="rain" animate={false} /></X.Weather.Root>,
  'Code diff on an empty line': () => <X.CodeCard code={'a\n\nb'} diff={['add', 'add', 'remove']} lang={42} />, 'Calendar week start': () => <><X.Calendar weekStartsOn={NaN} /><X.Calendar weekStartsOn={Infinity} /><X.Calendar weekStartsOn={-3} /><X.Calendar weekStartsOn={null} /></>,
  'DatePicker first and last day': () => <><X.DatePicker aria-label="a" showTime timeZone="Asia/Kolkata" defaultValue={new Date('1000-01-01T00:00:00Z')} min={new Date('0001-01-01T00:00:00Z')} /><X.DatePicker aria-label="a" showTime timeZone="America/New_York" defaultValue={new Date('9999-12-31T23:59:00Z')} isDateUnavailable={(d: any) => d.getDay() === 9} /></>,
  'Day long ago': () => <>{[year(-1), year(50), new Date(-8.64e15), new Date(8.64e15)].map((d, i) => <Both key={i}><X.Day date={d} animate={false} /><X.DayTile date={d} /></Both>)}</>,
  'Card level': () => <><X.Card.Title level={1}>a</X.Card.Title><X.Card.Title level={null}>a</X.Card.Title></>, 'ToolStrip kinds': () => <X.TooltipProvider><X.ToolStrip label="a" selection={[{ kind: 'toString' }]} verbSets={{ text: [{ id: 1, label: 'A', icon: ic }] }} /><X.ToolStrip label="a" items={[{ id: 1, label: 'A', icon: ic }, { id: 2, label: 'B', icon: ic, destructive: true }]} /></X.TooltipProvider>,
  'Cue without a value': () => <><X.EnumCue label="a" value={null} choices={[{ value: 'a' }, { value: 'b' }]} onChange={noop} /><X.PersonCue label="a" value={null} choices={[{ value: 'Ana' }]} onChange={noop} /></>, 'Cue footprints': () => <>{[null, ['10 m', null]].map((f: any, i) => <Both key={i}><X.NumericCue {...num} footprint={f} /><X.DateCue label="a" value="2026-09-30" today="2026-09-24" min="2026-01-01" max="2027-01-01" footprint={f} onValueChange={noop} /><X.LinkCue label="a" value="https://a.example" footprint={f} /></Both>)}</>,
  'Palette words': () => <X.CommandPalette open onOpenChange={noop} onRun={noop} defaultQuery={null} items={[{ id: 'a', label: null, section: 'S', keywords: ['b'] }, { id: 'b', label: 'b', section: 'S', keywords: 5 }]} />, 'Palette label found by a keyword': () => <X.CommandPalette open onOpenChange={noop} onRun={noop} query="b" items={[{ id: 'a', label: null, section: 'S', keywords: ['b'] }]} />,
  'Filter views': () => <><X.FilterBar query="a" count={1} views={null} glyphs={{ filter: ic, close: ic }} onClose={noop} /><X.LensBar source={123} query="a" modes={null} glyphs={{ lens: ic, close: ic }} onClose={noop} /></>, 'Settings keys': () => <><X.Settings.Keys name="a" keys={null} /><X.Settings.Keys name="a" keys={['⌘', '⌘', 'K']} /></>, 'Region name': () => <X.Region width={200} height={90} name={null} renaming onRename={noop} />,
  'Select of words': () => <X.Select aria-label="a" options={['a', 'b']} />, 'Dot inks': () => <X.DotDisplay cols={2} rows={1} dots={[0, 1]} inks={['off', 42]} />, 'SpatialField holes': () => <Field scene={{ regions: [null, { id: 'a', rect: null }, { id: 'b', rect }], objects: [null] }} carry={[rect, 'a']} />,
  'Tags of whole characters': () => <X.MarkLine>{['#\u{1F468}\u200D\u{1F469}\u200D\u{1F467}', 'team-\u{1F1EE}\u{1F1F3}', '#e\u0301clair-e\u0301t', '#\u0645\u0631\u062D\u0628\u0627-\u0628'].map((t) => <X.Mark key={t} kind="tag">{t}</X.Mark>)}</X.MarkLine>,
};
for (const [name, make] of Object.entries(saved)) cases.push([`Saved · ${name}`, make]);

/** Each press shows something, and what it shows is picked by the count of presses. */
function Teller() {
  const toast = X.useToast(); const n = React.useRef(0); const ids = React.useRef<string[]>([]);
  const next = () => { const i = n.current++; const o = [{ title: 'Saved' }, { title: LONG, sub: WORDS, undo: noop }, { title: 'Saved', tone: 'error' }, { title: '', sub: EMOJI }, { title: 'Quick', timeout: 1 }][i % 5]; ids.current.push(toast.show(o)); };
  return <><X.Button onClick={next}>Say</X.Button><X.Button onClick={() => toast.dismiss(ids.current.shift() ?? 'none')}>Dismiss</X.Button><X.Button onClick={() => toast.update(ids.current.at(-1) ?? 'none', { title: 'Changed', tone: 'success' })}>Update</X.Button>
    <X.Button onClick={() => { toast.promise(sleep(n.current % 2 ? 1 : 90).then(() => { if (n.current++ % 2) throw new Error('no'); return 'x'; }), { loading: { title: 'Saving' }, success: { title: 'Saved' }, error: () => ({ title: 'Not saved' }) }).catch(noop); }}>Promise</X.Button></>;
}
function Morph({ i }: { i: number }) {
  const [open, setOpen] = React.useState(false); const at = React.useRef<HTMLDivElement>(null);
  const go = (to: boolean) => X.morphTo(() => setOpen(to), to ? 'open' : 'close', i % 2 ? at.current : null);
  return <div ref={at}><X.MorphShape material="pop"><div>{open ? <X.Button onClick={() => go(false)}>Close it now</X.Button> : <X.Button onClick={() => { go(true); if (i % 3 === 2) go(false); }}>Open</X.Button>}</div></X.MorphShape></div>;
}
export const plays: Play[] = [
  { name: 'Toast', render: () => <X.ToastProvider><Teller /></X.ToastProvider> },
  { name: 'ContextMenu', render: (_v, _s, i) => <Right key={i}><X.ContextMenu heading="h" menu={i % 4 === 3 ? null : <><X.MenuItem onSelect={noop}>A</X.MenuItem><X.MenuSeparator /><X.MenuItem disabled>B</X.MenuItem></>}><X.Button>here</X.Button></X.ContextMenu></Right> },
  { name: 'Form', render: (_v, _s, i) => <X.Form errors={i % 2 ? { a: LONG } : {}} onSubmit={(e) => e.preventDefault()}><X.FormField name="a" validate={(v) => (v ? null : 'Say something')}><X.FormField.Label>A</X.FormField.Label><X.Field><X.Field.Input required /></X.Field><X.FormField.Error /></X.FormField><X.Button type="submit">Send</X.Button></X.Form> },
  { name: 'RadioKeys', initial: 'a', others: ['zz', null], render: (v, s, i) => <X.RadioKeys aria-label="r" value={v} onValueChange={s}><X.RadioKeys.Key value="a">A</X.RadioKeys.Key>{i % 3 !== 2 && <X.RadioKeys.Key value="b">B</X.RadioKeys.Key>}<X.RadioKeys.Key value="c" disabled>C</X.RadioKeys.Key></X.RadioKeys> },
  { name: 'ToggleGroup', initial: ['a'], others: [[], ['zz', 'zz']], render: (v, s, i) => <X.ToggleGroup joined={i % 2 === 0} multiple={i % 3 === 0} aria-label="g" value={v} onValueChange={s}><X.Toggle value="a">A</X.Toggle>{i % 3 !== 2 && <X.Toggle value="b">B</X.Toggle>}</X.ToggleGroup> },
  { name: 'Select groups', initial: 'a', others: [null, 'zz'], render: (v, s, i) => <X.Select aria-label="s" value={v} onValueChange={s} options={i % 3 === 2 ? [] : [{ label: 'G', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B', disabled: true }] }, { label: 'G', options: [{ value: 'c', label: 'C' }] }]} /> },
  { name: 'SwapText', render: (_v, _s, i) => <X.Button><X.SwapText value={['A', LONG, '', 'Copied'][i % 4]} /></X.Button> },
  { name: 'MorphShape', render: (_v, _s, i) => <Morph i={i} /> },
];
