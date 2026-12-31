// @ts-nocheck
/**
 * How the components feel, in numbers. Each one is used the way a person would (press, open, close, change your
 * mind) and every movement the browser runs for it is written down: when it starts, how long it is felt, how far
 * it swings past its place, and whether it can be turned round half way.
 *
 * For the console of the running docs site, like the rest of this folder (README.md).
 */
import { React, M, I, open, sleep } from './rig';
const X = M as any, { Icon } = I as any, noop = () => {};
const ic = <Icon name="pin" />;

/** The easing's own shape: when it first arrives, when it stops moving, and how far past it goes. */
function curve(easing: string, ms: number) {
  const pts = /^linear\(/.test(easing) ? [...easing.matchAll(/(-?\d*\.?\d+)(?:\s+(\d*\.?\d+)%)?/g)].map((m) => [m[2] === undefined ? NaN : +m[2] / 100, +m[1]]) : null;
  if (!pts) return { felt: Math.round(ms), over: 0 };
  pts.forEach((p, i) => { if (Number.isNaN(p[0])) p[0] = i / (pts.length - 1); });
  let last = 0; for (const [t, v] of pts) if (Math.abs(v - 1) > 0.02) last = t;
  return { felt: Math.round(last * ms), over: Math.round((Math.max(...pts.map((p) => p[1])) - 1) * 100) };
}
const short = (v: unknown) => String(v ?? '').replace(/(\d+\.\d{2})\d+/g, '$1').slice(0, 44);
const nameOf = (el: Element | null) => (el ? [...el.classList].find((c) => /^mu-/.test(c)) ?? [...el.classList][0] ?? el.tagName.toLowerCase() : '?');

/** Does `act`, then follows everything that moves for `ms`. */
export async function watch(act: () => void, ms = 900) {
  const old = new Set(document.getAnimations()), seen = new Set<Animation>(), moves: any[] = [];
  let first: number | null = null; const t0 = performance.now();
  const note = () => { first ??= performance.now() - t0; };
  const mo = new MutationObserver(note); mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  act();
  while (performance.now() - t0 < ms) {
    for (const a of document.getAnimations()) {
      if (old.has(a) || seen.has(a)) continue; seen.add(a); note();
      const e = a.effect as KeyframeEffect; if (!e?.target) continue;
      const k = e.getKeyframes(), t = e.getComputedTiming(), dur = Number(t.duration), ease = k[0]?.easing && k[0].easing !== 'linear' ? k[0].easing : String(t.easing);
      const props = [...new Set(k.flatMap((f) => Object.keys(f)))].filter((p) => !['offset', 'computedOffset', 'easing', 'composite'].includes(p));
      const c = curve(ease, dur);
      moves.push({ at: Math.round(performance.now() - t0), who: (e.pseudoElement ?? '') + nameOf(e.target), kind: a.constructor.name.replace('Animation', '').replace('CSS', 'css') || 'script', props: props.join('+'),
        delay: Math.round(Number(t.delay)), ms: Math.round(dur), felt: Math.round(Number(t.delay) + c.felt), over: c.over, loop: t.iterations === Infinity || undefined, from: short(k[0]?.[props[0]]), to: short(k.at(-1)?.[props[0]]) });
    }
    await new Promise((r) => requestAnimationFrame(r));
  }
  mo.disconnect();
  const once = moves.filter((m) => !m.loop);
  return { first: first === null ? null : Math.round(first), felt: Math.max(0, ...once.map((m) => m.at + m.felt)), moves };
}

const base = { bubbles: true, cancelable: true, composed: true, pointerId: 1, isPrimary: true, pointerType: 'mouse', button: 0 };
export function press(el: Element) {
  const r = el.getBoundingClientRect(), at = { ...base, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 };
  el.dispatchEvent(new PointerEvent('pointerdown', { ...at, buttons: 1 })); el.dispatchEvent(new MouseEvent('mousedown', { ...at, buttons: 1 })); (el as HTMLElement).focus?.({ preventScroll: true });
  el.dispatchEvent(new PointerEvent('pointerup', at)); el.dispatchEvent(new MouseEvent('mouseup', at)); (el as HTMLElement).click?.();
}
export function key(k: string, el: Element = document.activeElement ?? document.body) { for (const t of ['keydown', 'keyup']) el.dispatchEvent(new KeyboardEvent(t, { key: k, code: k === ' ' ? 'Space' : k, bubbles: true, cancelable: true })); }

function Keep({ start, children }: any) { const [v, set] = React.useState(start); return children(v, set); }
const keep = (start: unknown, make: any) => () => <Keep start={start}>{make}</Keep>;
const $ = (q: string) => (h: Element) => h.querySelector(q)!;
const doc = (q: string) => () => [...document.querySelectorAll(q)].at(-1)!;
const opts = ['Low', 'Normal', 'High', 'Urgent'].map((label) => ({ value: label.toLowerCase(), label }));
const items = <><X.MenuItem icon={ic}>Open</X.MenuItem><X.MenuItem>Duplicate</X.MenuItem><X.MenuItem danger>Delete</X.MenuItem></>;
const people = ['Ana', 'Bo', 'Cy'].map((value) => ({ value }));
const tree = [{ id: 'a', label: 'Plans', children: [{ id: 'a1', label: 'Harbour' }, { id: 'a2', label: 'Tides' }, { id: 'a3', label: 'Cranes' }] }, { id: 'b', label: 'Notes' }];

function Toasting() { const toast = X.useToast(), n = React.useRef(0); return <X.Button onClick={() => toast.show({ title: `Moved to Friday ${++n.current}`, undo: noop })}>Move</X.Button>; }
type Step = [string, (h: Element) => void, number?];
const go = (find: (h: Element) => Element) => (h: Element) => press(find(h));
export const scenes: [string, () => any, Step[]][] = [
  ['Button', () => <X.Button icon={ic}>Save</X.Button>, [['press', go($('button'))]]],
  ['Button waits', keep(undefined, (v, s) => <X.Button icon={ic} state={v} showDelay={0} onClick={() => { s('waiting'); setTimeout(() => s('done'), 500); }}>Save</X.Button>), [['press', go($('button')), 2600]]],
  ['Button caps', () => <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}><X.Button>Standard</X.Button><X.Button cap="primary">Primary</X.Button><X.Button cap="destructive">Delete</X.Button><X.Button size="compact">Compact</X.Button><X.ButtonGroup aria-label="g"><X.Button>Undo</X.Button><X.Button>Redo</X.Button></X.ButtonGroup></div>, []],
  ['Toast', () => <X.ToastProvider><Toasting /></X.ToastProvider>, [['first', go($('button'))], ['second', go($('button'))]]],
  ['Toggle', keep(false, (v, s) => <X.Toggle pressed={v} onPressedChange={s}>Snap</X.Toggle>), [['on', go($('button'))], ['off', go($('button'))]]],
  ['Switch', keep(false, (v, s) => <X.Switch label="Sound" checked={v} onCheckedChange={s} />), [['on', go($('[role=switch]'))], ['off', go($('[role=switch]'))]]],
  ['Checkbox', keep(false, (v, s) => <X.Checkbox aria-label="c" checked={v} onCheckedChange={s} />), [['tick', go($('[role=checkbox]'))], ['untick', go($('[role=checkbox]'))]]],
  ['Radio', keep('low', (v, s) => <X.RadioGroup aria-label="r" value={v} onValueChange={s}>{opts.map((o) => <X.Radio key={o.value} value={o.value}>{o.label}</X.Radio>)}</X.RadioGroup>), [['choose', (h) => press(h.querySelectorAll('[role=radio]')[2])]]],
  ['Switcher', keep('low', (v, s) => <X.Switcher aria-label="s" value={v} onValueChange={s} options={opts} />), [['far', (h) => press(h.querySelectorAll('button,[role=radio]')[3])], ['back', (h) => press(h.querySelectorAll('button,[role=radio]')[0])]]],
  ['Tabs', keep('a', (v, s) => <X.Tabs value={v} onValueChange={s}><X.TabList aria-label="t" items={[{ value: 'a', label: 'Plan' }, { value: 'b', label: 'Tides' }, { value: 'c', label: 'Cranes' }]} /><X.TabPanel value="a">The plan</X.TabPanel><X.TabPanel value="b">Tides</X.TabPanel><X.TabPanel value="c">Cranes</X.TabPanel></X.Tabs>), [['next', (h) => press(h.querySelectorAll('[role=tab]')[1])], ['far', (h) => press(h.querySelectorAll('[role=tab]')[2])]]],
  ['Select', keep('low', (v, s) => <X.Select aria-label="s" value={v} onValueChange={s} options={opts} />), [['open', go($('button,[role=combobox]'))], ['choose', () => press(doc('[role=option]')())], ['open again', go($('button,[role=combobox]'))], ['escape', () => key('Escape')]]],
  ['Combobox', keep(null, (v, s) => <X.Combobox aria-label="c" value={v} onValueChange={s} items={opts.map((o) => o.label)} />), [['open', (h) => { const i = h.querySelector('input')!; press(i); key('ArrowDown', i); }], ['escape', () => key('Escape')]]],
  ['Menu', keep(false, (v, s) => <X.Menu open={v} onOpenChange={s} trigger={<X.Button>More</X.Button>}>{items}</X.Menu>), [['open', go($('button'))], ['escape', () => key('Escape')], ['open again', go($('button'))], ['choose', () => press(doc('[role=menuitem]')())]]],
  ['Popover', keep(false, (v, s) => <X.Popover open={v} onOpenChange={s}><X.Popover.Trigger><X.Button>Tag</X.Button></X.Popover.Trigger><X.Popover.Content><X.Popover.Title>Tag</X.Popover.Title><X.Button>Add</X.Button></X.Popover.Content></X.Popover>), [['open', go($('button'))], ['escape', () => key('Escape')]]],
  ['Dialog', keep(false, (v, s) => <><X.Button onClick={() => s(true)}>Open</X.Button><X.Dialog open={v} onOpenChange={s}><X.Dialog.Popup><X.Dialog.Title>Rename</X.Dialog.Title><X.Button onClick={() => s(false)}>Done</X.Button></X.Dialog.Popup></X.Dialog></>), [['open', go($('button'))], ['escape', () => key('Escape')]]],
  ['Sheet', keep(false, (v, s) => <><X.Button onClick={() => s(true)}>Open</X.Button><X.Sheet open={v} onOpenChange={s} side="right"><X.Sheet.Popup><X.Sheet.Title>Settings</X.Sheet.Title><X.Button onClick={() => s(false)}>Done</X.Button></X.Sheet.Popup></X.Sheet></>), [['open', go($('button'))], ['escape', () => key('Escape')]]],
  ['Command palette', keep(false, (v, s) => <><X.Button onClick={() => s(true)}>Open</X.Button><X.CommandPalette open={v} onOpenChange={s} onRun={noop} items={opts.map((o) => ({ id: o.value, label: o.label, section: 'Go' }))} /></>), [['open', go($('button'))], ['down', () => key('ArrowDown'), 500], ['escape', () => key('Escape')]]],
  ['Accordion', keep(['a'], (v, s) => <X.Accordion value={v} onValueChange={s}>{['a', 'b', 'c'].map((k) => <X.Accordion.Item key={k} value={k}><X.Accordion.Trigger>Part {k}</X.Accordion.Trigger><X.Accordion.Panel>Some words about this part, long enough for two lines of text.</X.Accordion.Panel></X.Accordion.Item>)}</X.Accordion>), [['open', (h) => press(h.querySelectorAll('button')[1])], ['close', (h) => press(h.querySelectorAll('button')[1])]]],
  ['Tree', keep(['a'], (v, s) => <X.Tree aria-label="t" items={tree} expanded={v} onExpandedChange={s} defaultValue={['b']} />), [['close', (h) => { h.querySelector<HTMLElement>('[role=treeitem]')!.focus(); key('ArrowLeft'); }], ['open', () => key('ArrowRight')]]],
  ['Number field', keep(3, (v, s) => <X.NumberField label="n" value={v} onValueChange={s} min={0} max={10} />), [['plus', (h) => press([...h.querySelectorAll('button')].at(-1)!)]]],
  ['Slider', keep(20, (v, s) => <X.Slider aria-label="s" value={v} onValueChange={s} showValue />), [['key', (h) => { const i = h.querySelector<HTMLElement>('input')!; i.focus(); key('ArrowRight', i); }], ['jump', (h) => { const c = h.querySelector('.mu-slider-control') ?? h.querySelector('[data-index]')!.parentElement!; const r = c.getBoundingClientRect(); const at = { ...base, clientX: r.x + r.width * 0.9, clientY: r.y + r.height / 2 }; c.dispatchEvent(new PointerEvent('pointerdown', { ...at, buttons: 1 })); document.dispatchEvent(new PointerEvent('pointerup', at)); }]]],
  ['Slider range', keep([20, 70], (v, s) => <X.Slider aria-label="s" value={v} onValueChange={s} />), []],
  ['Dial', keep(4, (v, s) => <X.Dial aria-label="d" value={v} onValueChange={s} min={0} max={10} curl={1} />), []],
  ['Split pane', keep(40, (v, s) => <div style={{ height: 120, width: 340 }}><X.SplitPane label="s" size={v} onSizeChange={s} collapsible>{[<p key="a">Left</p>, <p key="b">Right</p>]}</X.SplitPane></div>), []],
  ['Time scrubber', keep(null, (v, s) => <X.TimeScrubber start={1.79e12} end={1.7905e12} value={v} onValueChange={s} />), []],
  ['Tooltips', () => <X.TooltipProvider><X.Toolbar aria-label="t">{['Pen', 'Line', 'Box'].map((l) => <X.ToolButton key={l} label={l} icon={ic} />)}</X.Toolbar></X.TooltipProvider>, []],
  ['Calendar', keep(new Date(2026, 11, 9), (v, s) => <X.Calendar value={v} onValueChange={s} />), [['pick', (h) => press([...h.querySelectorAll('td button')][15])], ['next month', (h) => press([...h.querySelectorAll('button')].find((b) => /next/i.test(b.getAttribute('aria-label') ?? ''))!)]]],
  ['Date picker', keep(null, (v, s) => <X.DatePicker aria-label="d" value={v} onValueChange={s} />), [['open', (h) => press([...h.querySelectorAll('button')].at(-1)!)], ['escape', () => key('Escape')]]],
  ['Pagination', keep(3, (v, s) => <X.Pagination page={v} count={9} onPageChange={s} />), [['next', (h) => press([...h.querySelectorAll('button')].at(-1)!)]]],
  ['Navigation menu', () => <X.NavigationMenu>{['Product', 'Docs'].map((l) => <X.NavigationMenu.Item key={l} label={l}><X.NavigationMenu.Link href="#">One</X.NavigationMenu.Link><X.NavigationMenu.Link href="#">Two</X.NavigationMenu.Link></X.NavigationMenu.Item>)}</X.NavigationMenu>, [['open', go($('button'))], ['next', (h) => press(h.querySelectorAll('button')[1])], ['escape', () => key('Escape')]]],
  ['Menubar', () => <X.Menubar><X.Menubar.Menu label="File">{items}</X.Menubar.Menu><X.Menubar.Menu label="Edit">{items}</X.Menubar.Menu></X.Menubar>, [['open', go($('button,[role=menuitem]'))], ['escape', () => key('Escape')]]],
  ['Split button', () => <X.SplitButton menuLabel="More" menu={items}><X.Button>Export</X.Button></X.SplitButton>, [['open', (h) => press(h.querySelectorAll('button')[1])], ['escape', () => key('Escape')]]],
  ['Island', keep(false, (v, s) => <X.Island title="Harbour" detail="3 boats" open={v} onOpenChange={s}><X.Button>In</X.Button></X.Island>), [['open', go($('button'))], ['close', go($('button'))]]],
  ['Fan', keep('a', (v, s) => <X.Fan aria-label="f"><X.Fan.Picker label="p" value={v} onValueChange={s} options={['a', 'b', 'c', 'd'].map((value) => ({ value, label: value, icon: ic }))} /></X.Fan>), [['open', go($('button'))], ['escape', () => key('Escape')]]],
  ['Sidebar', keep(false, (v, s) => <X.Sidebar aria-label="s" collapsed={v}><X.Sidebar.Section title="T"><X.Sidebar.Item icon={ic} active href="#">Plans</X.Sidebar.Item></X.Sidebar.Section><X.Sidebar.Toggle collapsed={v} onCollapsedChange={s} /></X.Sidebar>), [['fold', (h) => press([...h.querySelectorAll('button')].at(-1)!)], ['unfold', (h) => press([...h.querySelectorAll('button')].at(-1)!)]]],
  ['Table sort', () => <X.Table caption="c" columns={[{ key: 'a', header: 'Name', sortBy: (r: any) => r.a }]} rows={['c', 'a', 'd', 'b'].map((a) => ({ a }))} rowKey={(r: any) => r.a} />, [['sort', go($('th button'))]]],
  ['Tag field', keep(['harbour'], (v, s) => <X.TagField aria-label="t" value={v} onValueChange={s} suggestions={['tide', 'crane']} />), [['add', (h) => { const i = h.querySelector('input')!; i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(i, 'tide'); i.dispatchEvent(new Event('input', { bubbles: true })); key('Enter', i); }], ['remove', (h) => press(h.querySelector('button')!)]]],
  ['Passcode', keep('', (v, s) => <X.PasscodeField aria-label="p" value={v} onValueChange={s} />), [['type', (h) => { const i = h.querySelector('input')!; i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(i, '1'); i.dispatchEvent(new Event('input', { bubbles: true })); }]]],
  ['Attachment', keep('uploading', (v, s) => <div><X.Attachment name="Plan.pdf" size={900000} progress={60} uploadState={v} onRemove={noop} /><button data-go onClick={() => s('complete')}>go</button></div>), [['done', (h) => press(h.querySelector('[data-go]')!)]]],
  ['Folder', () => <X.Folder name="Plans" count={4} peeks={[{ id: '1' }, { id: '2' }]} onUnfold={noop} />, [['press', (h) => press(h.querySelector('button,[role=button]')!)]]],
  ['Drop zone', () => <X.DropZone label="Drop plans here" onFiles={noop} />, [['over', (h) => { const d = new DataTransfer(); d.items.add(new File(['x'], 'plan.txt')); h.querySelector('.mu-drop-zone, .mu-dropzone, [data-over], label, div')!.dispatchEvent(new DragEvent('dragenter', { bubbles: true, dataTransfer: d })); }]]],
  ['Enum cue', keep('a', (v, s) => <X.MarkLine>Is <X.EnumCue label="e" value={v} onChange={s} choices={[{ value: 'a', label: 'todo' }, { value: 'b', label: 'done' }]} />.</X.MarkLine>), [['step', (h) => { const b = h.querySelector<HTMLElement>('button,[role=button],[tabindex]')!; b.focus(); key(' ', b); }]]],
];

/** Plays every scene. `long` keeps only what is felt for longer than that many milliseconds. */
export async function feel(match = /./, { ms = 1000 } = {}) {
  const out: Record<string, any> = {};
  for (const [name, make, steps] of scenes) {
    if (!match.test(name)) continue;
    const live = open(make(), { width: 360, strict: false, left: 300, top: 160 }); await sleep(120);
    for (const [what, act, wait] of steps) {
      try { out[`${name} · ${what}`] = await watch(() => act(live.host), wait ?? ms); } catch (e) { out[`${name} · ${what}`] = { error: String(e).slice(0, 120) }; }
    }
    await live.close(); await sleep(60);
  }
  return out;
}
/** One line for each step: when it answers, how long it is felt, and what moves. */
export const table = (r: Record<string, any>) => Object.entries(r).map(([k, v]) => v.error ? `${k}: ${v.error}` : `${k}: answers ${v.first}, felt ${v.felt} | ${[...new Map(v.moves.map((m: any) => [m.who + m.props, m])).values()].map((m: any) => `${m.who}[${m.kind} ${m.props} ${m.delay ? `+${m.delay} ` : ''}${m.felt}/${m.ms}${m.over ? ` over ${m.over}%` : ''}${m.loop ? ' loops' : ''}]`).join(' ')}`).join('\n');
