// @ts-nocheck — every value here is wrong on purpose
import { React, M, I, LONG, EMOJI, open, sleep, smells, flushSync } from './rig';
const X = M as any; const { Icon } = I as any; const ic = <Icon name="pin" />; const noop = () => {};
const KEYS = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown', 'Enter', ' ', 'Escape', 'Tab', 'Backspace', 'Delete', 'a', 'Z', '9', '-', '.', ',', '*', '/', 'é', '😀'];
const TEXTS = ['', ' ', '0', '-1', '1e999', 'N/A', '99999999999999999999', '3.14', 'a,b,,c', EMOJI, LONG.slice(0, 80), '<b>x</b>', '\u202Eabc', '2026-02-31', '#fff', '   padded   ', '１２３', "it's \"quoted\""];
function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** A host that keeps the value, refuses every change, or sets something else entirely. */
function Host({ initial, others, render, mode }: { initial: any; others: any[]; render: (value: any, set: (v: any) => void) => React.ReactNode; mode: 'keeps' | 'refuses' | 'meddles' }) {
  const [v, setV] = React.useState(initial); const n = React.useRef(0);
  return <>{render(v, (next: any) => { if (mode === 'refuses') return; setV(mode === 'meddles' && n.current++ % 3 === 0 ? others[n.current % others.length] : next); })}</>;
}
export type Play = { name: string; initial?: any; others?: any[]; render: (v: any, set: (v: any) => void, i: number) => React.ReactNode };

export async function play(p: Play, seed: number, steps: number, mode: 'keeps' | 'refuses' | 'meddles') {
  const r = rng(seed); const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  let gen = 0;
  const before = new Set(document.body.children);
  const node = () => <Host key={mode} mode={mode} initial={p.initial} others={p.others ?? [p.initial]} render={(v, s) => p.render(v, s, gen)} />;
  const live = open(node(), { width: 320, strict: seed % 2 === 0, dir: seed % 5 === 0 ? 'rtl' : 'ltr' });
  const trail: string[] = []; let hit = 0;
  // The component and the layers it opens: never the page around it, nor a tool's own overlay.
  const ours = (c: Element) => !before.has(c) && c !== live.host && !c.shadowRoot && !c.matches('iframe,script,style') && !/plumb|dialkit|agentation|feedback/i.test(c.outerHTML.slice(0, 300));
  const scope = () => [live.host, ...[...document.body.children].filter(ours)];
  for (let i = 0; i < steps; i++) {
    const all = scope().flatMap((s) => [...s.querySelectorAll<HTMLElement>('button,input,textarea,a,[tabindex],[role],[data-segment],svg,label,span,div')]).filter((e) => e.isConnected);
    if (all.length === 0) { live.rerender(node()); await sleep(5); continue; }
    const controls = all.filter((e) => e.matches('button,input,textarea,a,[tabindex],[role]'));
    const el = r() < 0.75 && controls.length ? pick(controls) : pick(all);
    const box = el.getBoundingClientRect(); const x = box.left + r() * box.width, y = box.top + r() * box.height;
    const base = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, pointerId: 1, button: 0, isPrimary: true, pointerType: r() < 0.3 ? 'touch' : 'mouse', shiftKey: r() < 0.15, metaKey: r() < 0.1 /* never alt: Alt+double-click opens the page's style editor, which writes to source */ } as PointerEventInit;
    const act = r(); let what = '';
    try {
      if (act < 0.28) { what = 'click'; el.dispatchEvent(new PointerEvent('pointerdown', { ...base, buttons: 1 })); el.dispatchEvent(new MouseEvent('mousedown', base)); if (el.matches('button,input,textarea,a,[tabindex]')) el.focus(); el.dispatchEvent(new PointerEvent('pointerup', base)); el.dispatchEvent(new MouseEvent('mouseup', base)); if (!el.matches('a[href]:not([href^="#"])')) el.dispatchEvent(new MouseEvent('click', { ...base, detail: 1 })); if (r() < 0.2) el.dispatchEvent(new MouseEvent('dblclick', { ...base, detail: 2 })); }
      else if (act < 0.55) { const key = pick(KEYS); what = `key ${key}`; if (r() < 0.6 && el.focus) el.focus(); const t = (document.activeElement && scope().some((s) => s.contains(document.activeElement)) ? document.activeElement : el)!; t.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, ...base })); t.dispatchEvent(new KeyboardEvent('keyup', { key, ...base })); }
      else if (act < 0.68) { const f = pick(all.filter((e) => e.matches('input:not([type=file]):not([type=checkbox]):not([type=radio]),textarea')).concat([])); if (f) { const t = pick(TEXTS); what = `type ${JSON.stringify(t.slice(0, 14))}`; f.focus(); const proto = f instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(f, t); f.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: t })); if (r() < 0.3) f.dispatchEvent(new Event('change', { bubbles: true })); } }
      else if (act < 0.8) { what = 'drag'; el.dispatchEvent(new PointerEvent('pointerdown', { ...base, buttons: 1 })); for (let k = 0; k < 4; k++) { const m = { ...base, clientX: x + (r() - 0.5) * 900, clientY: y + (r() - 0.5) * 900, movementX: (r() - 0.5) * 200, movementY: (r() - 0.5) * 200, buttons: 1 }; (r() < 0.5 ? el : window).dispatchEvent(new PointerEvent('pointermove', m)); } const end = r(); if (end < 0.7) (r() < 0.5 ? el : window).dispatchEvent(new PointerEvent('pointerup', base)); else if (end < 0.85) window.dispatchEvent(new PointerEvent('pointercancel', base)); }
      else if (act < 0.85) { what = 'wheel'; el.dispatchEvent(new WheelEvent('wheel', { ...base, deltaY: (r() - 0.5) * 400 })); }
      else if (act < 0.9) { what = 'paste'; const d = new DataTransfer(); d.setData('text/plain', pick(TEXTS)); (document.activeElement ?? el).dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }
      else if (act < 0.94) { what = 'hover'; for (const e of ['pointerenter', 'pointerover', 'pointermove', 'mouseenter', 'mouseover']) el.dispatchEvent(new PointerEvent(e, base)); if (r() < 0.5) for (const e of ['pointerleave', 'pointerout', 'mouseleave', 'mouseout']) el.dispatchEvent(new PointerEvent(e, base)); }
      else if (act < 0.98) { what = 'props'; gen++; live.rerender(node()); }
      else { what = 'blur'; (document.activeElement as HTMLElement | null)?.blur?.(); }
    } catch (e) { live.log.push(`DISPATCH ${what}: ${e}`); }
    trail.push(what);
    if (r() < 0.35) await sleep(r() < 0.2 ? 60 : 4);
    if (live.log.length > hit) { live.log[hit] += `  ⟵ after ${trail.slice(-4).join(', ')}`; hit = live.log.length; }
    if (live.log.length > 5) break;
  }
  await sleep(20);
  const s = scope().flatMap((n) => smells(n, n === live.host ? 2000 : 5000));
  const log = await live.close(); await sleep(10);
  const left = [...document.body.children].filter((c) => !before.has(c)); // layers that outlive the component
  if (left.length) { await sleep(900); const still = left.filter((c) => c.isConnected && !c.matches('[data-mu-haptic],span[aria-hidden]')); if (still.length) log.push(`left behind: ${still.map((c) => c.outerHTML.slice(0, 80)).join(' ')}`); left.forEach((c) => c.isConnected && c.remove()); }
  return [...new Set([...log, ...s])];
}
export async function rampage(plays: Play[], { seeds = [1, 2, 3], steps = 60 } = {}, out: Record<string, string[]> = {}) {
  const cap = Element.prototype.setPointerCapture, rel = Element.prototype.releasePointerCapture, has = Element.prototype.hasPointerCapture; const held = new WeakSet<Element>();
  Element.prototype.setPointerCapture = function () { held.add(this); }; Element.prototype.releasePointerCapture = function () { held.delete(this); }; Element.prototype.hasPointerCapture = function () { return held.has(this); };
  const lock = Element.prototype.requestPointerLock; Element.prototype.requestPointerLock = (async () => {}) as any;
  const go = window.open; window.open = () => null;
  // Nothing it presses may leave the page: no writes to the dev server's editor, no visits counted.
  const ask = window.fetch, beacon = navigator.sendBeacon;
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => ((init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase() === 'GET' ? ask(input, init) : Promise.resolve(new Response(null, { status: 204 })))) as typeof fetch;
  navigator.sendBeacon = () => true;
  try {
    for (const p of plays) for (const seed of seeds) {
      const mode = (['keeps', 'refuses', 'meddles'] as const)[seed % 3];
      const bad = await play(p, seed, steps, mode);
      if (bad.length) out[`${p.name} · seed ${seed} · host ${mode}`] = bad.slice(0, 5);
    }
  } finally { Element.prototype.setPointerCapture = cap; Element.prototype.releasePointerCapture = rel; Element.prototype.hasPointerCapture = has; Element.prototype.requestPointerLock = lock; window.open = go; window.fetch = ask; navigator.sendBeacon = beacon; }
  return out;
}

const people = [{ value: 'Ana' }, { value: 'Bo', disabled: true }, { value: 'Cy' }];
const outline = (i: number) => [{ id: 'a', label: 'Alpha', children: i % 3 === 2 ? [] : [{ id: 'a1', label: 'One', children: [{ id: 'deep', label: 'Deep' }] }, { id: 'a2', label: 'Two', disabled: i % 2 === 1 }] }, ...(i % 4 === 3 ? [] : [{ id: 'b', label: 'Beta', branch: true, loading: i % 2 === 0 }]), { id: 'c', label: 'Gamma' }];
const money = (n: number) => `$${n}`;
export const plays: Play[] = [
  { name: 'Button', render: (_v, _s, i) => <X.Button icon={ic} state={[undefined, 'idle', 'waiting', 'done', 'error'][i % 5]} hold={i % 7 === 6} showDelay={0} disabled={i % 6 === 5}>Save</X.Button> },
  { name: 'Button hold', render: () => <X.Button cap="destructive" hold>Delete</X.Button> },
  { name: 'SplitButton', render: (_v, _s, i) => <X.SplitButton menuLabel="More" disabled={i % 4 === 3} menu={<><X.MenuItem onSelect={noop}>A</X.MenuItem><X.MenuItem danger>B</X.MenuItem></>}><X.Button>Go</X.Button></X.SplitButton> },
  { name: 'ButtonGroup', render: (_v, _s, i) => <X.ButtonGroup aria-label="g" rocker={i % 2 === 0}><X.Button>A</X.Button><X.Button disabled={i % 3 === 2}>B</X.Button></X.ButtonGroup> },
  { name: 'Toggle', initial: false, others: [true], render: (v, s) => <X.Toggle pressed={v} onPressedChange={s}>Snap</X.Toggle> },
  { name: 'Field', initial: '', others: ['x'], render: (v, s, i) => <X.FormField invalid={i % 2 === 1}><X.FormField.Label>L</X.FormField.Label><X.Field size="regular" disabled={i % 5 === 4}><X.Field.Input value={v} onChange={(e: any) => s(e.target.value)} /></X.Field><X.FormField.Error match={i % 2 === 1}>No</X.FormField.Error></X.FormField> },
  { name: 'Textarea', initial: '', others: [LONG], render: (v, s, i) => <X.Textarea aria-label="t" value={v} onChange={(e: any) => s(e.target.value)} maxLength={i % 2 ? 10 : 200} minRows={i % 3} /> },
  { name: 'NumberField', initial: 3, others: [null, NaN, 99, -4], render: (v, s, i) => <X.NumberField label="n" value={v} onValueChange={s} min={i % 3 === 2 ? undefined : 0} max={i % 4 === 3 ? 2 : 10} step={i % 5 === 4 ? 0.1 : 1} disabled={i % 6 === 5} /> },
  { name: 'PasscodeField', initial: '', others: ['12', '123456', '9999999999'], render: (v, s, i) => <X.PasscodeField aria-label="p" value={v} onValueChange={s} onValueComplete={noop} state={['idle', 'waiting', 'error', 'done', undefined][i % 5]} length={i % 7 === 6 ? 4 : 6} mask={i % 3 === 2} /> },
  { name: 'TagField', initial: ['a', 'b'], others: [[], ['a', 'a'], ['x', 'y', 'z', LONG]], render: (v, s, i) => <X.TagField aria-label="t" value={v} onValueChange={s} suggestions={i % 3 === 2 ? undefined : ['a', 'apple', 'b', 'c']} max={i % 4 === 3 ? 2 : undefined} creatable={i % 5 !== 4} readOnly={i % 6 === 5} /> },
  { name: 'Combobox', initial: 'a', others: [null, 'zzz'], render: (v, s, i) => <X.Combobox aria-label="c" value={v} onValueChange={s} items={i % 4 === 3 ? [] : ['a', 'apple', 'b']} /> },
  { name: 'Select', initial: 'a', others: [null, 'zzz'], render: (v, s, i) => <X.Select aria-label="s" value={v} onValueChange={s} options={i % 4 === 3 ? [] : i % 2 ? [{ label: 'G', options: [{ value: 'a', label: 'A' }] }] : [{ value: 'a', label: 'A' }, { value: 'b', label: 'B', disabled: true }]} /> },
  { name: 'Checkbox', initial: false, others: [true], render: (v, s, i) => <X.Checkbox aria-label="c" checked={v} onCheckedChange={s} mixed={i % 3 === 2} doing={i % 4 === 3} /> },
  { name: 'CheckboxGroup', initial: ['a'], others: [[], ['zz']], render: (v, s, i) => <X.CheckboxGroup value={v} onValueChange={s} allValues={['a', 'b', 'c']}><X.CheckboxGroup.Parent>All</X.CheckboxGroup.Parent><X.CheckboxGroup.Item value="a">A</X.CheckboxGroup.Item>{i % 3 !== 2 && <X.CheckboxGroup.Item value="b">B</X.CheckboxGroup.Item>}<X.CheckboxGroup.Item value="c" disabled>C</X.CheckboxGroup.Item></X.CheckboxGroup> },
  { name: 'Radio', initial: 'a', others: ['zz', null], render: (v, s, i) => <X.RadioGroup aria-label="r" value={v} onValueChange={s}><X.Radio value="a">A</X.Radio>{i % 3 !== 2 && <X.Radio value="b">B</X.Radio>}</X.RadioGroup> },
  { name: 'Switch', initial: false, others: [true], render: (v, s) => <X.Switch label="S" checked={v} onCheckedChange={s} /> },
  { name: 'Switcher', initial: 'a', others: ['zz'], render: (v, s, i) => <X.Switcher aria-label="s" value={v} onValueChange={s} options={i % 4 === 3 ? [] : [{ value: 'a', label: i % 2 ? LONG : 'A' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C', disabled: true }]} /> },
  { name: 'Slider', initial: 40, others: [NaN, -5, 900], render: (v, s, i) => <X.Slider aria-label="s" value={v} onValueChange={s} min={i % 5 === 4 ? 50 : 0} max={i % 6 === 5 ? 0 : 100} detents={i % 2 === 1} valueBubble showValue /> },
  { name: 'Slider range', initial: [20, 60], others: [[60, 20], [], [5]], render: (v, s, i) => <X.Slider aria-label="s" value={v} onValueChange={s} orientation={i % 3 === 2 ? 'vertical' : 'horizontal'} height={100} /> },
  { name: 'Dial', initial: 5, others: [NaN, 99], render: (v, s, i) => <X.Dial aria-label="d" value={v} onValueChange={s} min={0} max={i % 4 === 3 ? 0 : 10} curl={i % 2} marks={[0.2, 5]} /> },
  { name: 'Calendar', initial: new Date(2026, 9, 9), others: [null, new Date(NaN), new Date(1, 0, 1)], render: (v, s, i) => <X.Calendar value={v} onValueChange={s} months={i % 3 === 2 ? 2 : 1} min={i % 4 === 3 ? new Date(2026, 9, 20) : undefined} weekNumbers={i % 2 === 1} isDateUnavailable={(d: Date) => d.getDay() === 0} /> },
  { name: 'Calendar range', initial: { start: null, end: null }, others: [null, { start: new Date(2027, 1, 1), end: null }], render: (v, s) => <X.Calendar mode="range" value={v} onValueChange={s} maxDays={9} /> },
  { name: 'DatePicker', initial: null, others: [new Date(2026, 9, 9), new Date(NaN)], render: (v, s, i) => <X.DatePicker aria-label="d" value={v} onValueChange={s} showTime={i % 2 === 1} timeZone={i % 3 === 2 ? 'Mars/Base' : undefined} disabled={i % 5 === 4} presets={[{ label: 'P', value: new Date(2026, 1, 1) }]} /> },
  { name: 'RenameEditor', render: (_v, _s, i) => <X.RenameEditor value={i % 2 ? '.env' : 'a.txt'} file onRename={(n: string) => (n.length % 2 ? Promise.reject(new Error('no')) : undefined)} onCancel={noop} /> },
  { name: 'Menu', initial: false, others: [true], render: (v, s, i) => <X.Menu open={v} onOpenChange={s} trigger={<X.Button>M</X.Button>}>{i % 4 === 3 ? null : <><X.MenuItem onSelect={noop}>A</X.MenuItem><X.MenuCheckboxItem checked={i % 2 === 0}>C</X.MenuCheckboxItem></>}</X.Menu> },
  { name: 'Menubar', render: (_v, _s, i) => <X.Menubar><X.Menubar.Menu label="F"><X.MenuItem>A</X.MenuItem></X.Menubar.Menu>{i % 2 === 0 && <X.Menubar.Menu label="E"><X.MenuItem>B</X.MenuItem></X.Menubar.Menu>}</X.Menubar> },
  { name: 'NavigationMenu', render: (_v, _s, i) => <X.NavigationMenu><X.NavigationMenu.Item label="A"><X.NavigationMenu.Link href="#">x</X.NavigationMenu.Link></X.NavigationMenu.Item>{i % 2 === 0 && <X.NavigationMenu.Item label="B"><X.NavigationMenu.Link href="#">y</X.NavigationMenu.Link></X.NavigationMenu.Item>}</X.NavigationMenu> },
  { name: 'Dialog', initial: true, others: [false], render: (v, s) => <X.Dialog open={v} onOpenChange={s}><X.Dialog.Popup><X.Dialog.Title>T</X.Dialog.Title><X.Button onClick={() => s(false)}>x</X.Button></X.Dialog.Popup></X.Dialog> },
  { name: 'AlertDialog', initial: true, others: [false], render: (v, s) => <X.AlertDialog open={v} onOpenChange={s}><X.AlertDialog.Popup><X.AlertDialog.Title>T</X.AlertDialog.Title><X.AlertDialog.Actions><X.AlertDialog.Cancel /><X.AlertDialog.Confirm hold onClick={() => s(false)}>D</X.AlertDialog.Confirm></X.AlertDialog.Actions></X.AlertDialog.Popup></X.AlertDialog> },
  { name: 'Sheet', initial: true, others: [false], render: (v, s, i) => <X.Sheet open={v} onOpenChange={s} side={i % 2 ? 'bottom' : 'right'}><X.Sheet.Popup><X.Sheet.Title>T</X.Sheet.Title><X.Sheet.Close render={<X.Button>c</X.Button>} /></X.Sheet.Popup></X.Sheet> },
  { name: 'Popover', initial: false, others: [true], render: (v, s) => <X.Popover open={v} onOpenChange={s}><X.Popover.Trigger><X.Button>P</X.Button></X.Popover.Trigger><X.Popover.Content><X.Popover.Title>T</X.Popover.Title><X.Select aria-label="q" options={[{ value: 'a', label: 'A' }]} /></X.Popover.Content></X.Popover> },
  { name: 'CommandPalette', initial: true, others: [false], render: (v, s, i) => <X.CommandPalette open={v} onOpenChange={s} onRun={noop} items={i % 3 === 2 ? [] : [{ id: 'a', label: 'A', section: 'S' }, { id: 'b', label: 'B', section: 'T', danger: true }]} /> },
  { name: 'Toolbar', initial: false, others: [true], render: (v, s, i) => <X.Toolbar aria-label="t"><X.ToolButton label="a" icon={ic} pressed={v} onPressedChange={s} />{i % 2 === 0 && <X.ToolButton label="b" icon={ic} disabled />}<X.ToolbarSearch onOpen={noop} /></X.Toolbar> },
  { name: 'Tabs', initial: 'a', others: ['zz'], render: (v, s, i) => <X.Tabs value={v} onValueChange={s}><X.TabList aria-label="t" items={i % 3 === 2 ? [{ value: 'b', label: 'B' }] : [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} /><X.TabPanel value="a">pa</X.TabPanel><X.TabPanel value="b">pb</X.TabPanel></X.Tabs> },
  { name: 'Accordion', initial: ['a'], others: [[], ['zz']], render: (v, s, i) => <X.Accordion value={v} onValueChange={s}><X.Accordion.Item value="a"><X.Accordion.Trigger>A</X.Accordion.Trigger><X.Accordion.Panel>p</X.Accordion.Panel></X.Accordion.Item>{i % 2 === 0 && <X.Accordion.Item value="b"><X.Accordion.Trigger>B</X.Accordion.Trigger><X.Accordion.Panel>q</X.Accordion.Panel></X.Accordion.Item>}</X.Accordion> },
  { name: 'Tree', initial: ['a1'], others: [[], ['gone']], render: (v, s, i) => <X.Tree aria-label="t" selection={['single', 'multiple', 'none'][i % 3]} items={outline(i)} value={v} onValueChange={s} defaultExpanded={['a']} /> },
  { name: 'Pagination', initial: 3, others: [NaN, 99, -2], render: (v, s, i) => <X.Pagination page={v} count={i % 3 === 2 ? 0 : 9} onPageChange={s} /> },
  { name: 'Breadcrumbs', render: (_v, _s, i) => <X.Breadcrumbs max={3} items={Array.from({ length: i % 7 }, (_, n) => ({ id: `${n}`, label: `L${n}`, href: '#' }))} /> },
  { name: 'Table', initial: new Set(), others: [new Set(['gone'])], render: (v, s, i) => <X.Table caption="c" columns={[{ key: 'a', header: 'A', sortBy: (r: any) => r.a }, { key: 'b', header: 'B', sortBy: (r: any) => r.b }]} rows={Array.from({ length: i % 5 }, (_, n) => ({ a: n % 2 ? NaN : n, b: n === 2 ? undefined : `x${n}` }))} rowKey={(r: any) => `k${r.b ?? ''}`} selected={v} onSelectedChange={s} /> },
  { name: 'Attachment', render: (_v, _s, i) => <X.Attachment name="a.txt" size={9} progress={i * 30} uploadState={['uploading', 'complete', 'error', 'idle'][i % 4]} onRetry={noop} onRemove={noop} /> },
  { name: 'SplitPane', initial: 30, others: [NaN, 200], render: (v, s, i) => <div style={{ height: 80, width: i % 3 === 2 ? 0 : 300 }}><X.SplitPane label="s" size={v} onSizeChange={s} collapsible>{[<i key="a" />, <i key="b" />]}</X.SplitPane></div> },
  { name: 'Sidebar', initial: false, others: [true], render: (v, s, i) => <X.Sidebar aria-label="s" collapsed={v}><X.Sidebar.Section title="T"><X.Sidebar.Item icon={ic} active={i % 2 === 0} href="#">A</X.Sidebar.Item>{i % 3 !== 2 && <X.Sidebar.Item icon={ic} active={i % 2 === 1} href="#">B</X.Sidebar.Item>}</X.Sidebar.Section><X.Sidebar.Footer><X.Sidebar.Toggle collapsed={v} onCollapsedChange={s} /></X.Sidebar.Footer></X.Sidebar> },
  { name: 'DropZone', render: (_v, _s, i) => <X.DropZone onFiles={noop} disabled={i % 3 === 2} /> },
  { name: 'Island', initial: false, others: [true], render: (v, s, i) => <X.Island title="T" detail="d" announce={i % 2 ? `e${i}` : null} open={v} onOpenChange={s}><X.Button>in</X.Button></X.Island> },
  { name: 'Folder', render: (_v, _s, i) => <X.Folder name="F" count={i} landed={i} peeks={Array.from({ length: i % 9 }, (_, n) => ({ id: `${n}` }))} onUnfold={noop} /> },
  { name: 'ColourCue', initial: '#3FB97A', others: ['#abc', 'nope', ''], render: (v, s, i) => <X.MarkLine>P <X.ColourCue label="c" value={v} onChange={s} readOnly={i % 4 === 3} />.</X.MarkLine> },
  { name: 'DateCue', initial: '2026-10-10', others: ['nope', '2026-10-31', ''], render: (v, s, i) => <X.MarkLine>D <X.DateCue label="d" value={v} onValueChange={s} today="2026-10-10" min="2026-10-01" max="2026-10-31" footprint={['x']} disabled={i % 4 === 3} />.</X.MarkLine> },
  { name: 'NumericCue', initial: { value: 5, unit: 'usd' }, others: [{ value: NaN, unit: 'usd' }, { value: 9, unit: 'gone' }], render: (v, s, i) => <X.MarkLine>N <X.NumericCue label="n" value={v} onValueChange={s} units={[{ id: 'usd', label: 'D', factor: 1, format: money, source: money }, ...(i % 2 ? [] : [{ id: 'k', label: 'K', factor: 1000, format: money, source: money }])]} footprint={['$1']} min={0} max={100} />.</X.MarkLine> },
  { name: 'EnumCue', initial: 'a', others: ['gone'], render: (v, s, i) => <X.MarkLine>E <X.EnumCue label="e" value={v} onChange={s} choices={i % 3 === 2 ? [] : [{ value: 'a' }, { value: 'b' }, { value: 'c' }]} />.</X.MarkLine> },
  { name: 'PersonCue', initial: 'Ana', others: ['Gone'], render: (v, s, i) => <X.MarkLine>W <X.PersonCue label="p" value={v} onChange={s} choices={i % 3 === 2 ? [] : people} />.</X.MarkLine> },
  { name: 'TagCue', initial: '#a', others: ['gone'], render: (v, s) => <X.MarkLine>T <X.TagCue label="t" value={v} onChange={s} recentTags={['#a', '#b', '#c']} />.</X.MarkLine> },
  { name: 'TagPicker', render: () => <X.TagCue.Picker label="t" onChoose={noop} recentTags={['#a', '#b', '#c']} /> },
  { name: 'LinkCue', initial: 'https://a.com/x', others: ['nope', ''], render: (v, s, i) => <X.MarkLine>L <X.LinkCue label="l" value={v} onChange={s} footprint={['https://a.com']} readOnly={i % 4 === 3} />.</X.MarkLine> },
  { name: 'Fan', initial: 'a', others: ['gone'], render: (v, s, i) => <X.Fan aria-label="f"><X.Fan.Label>L</X.Fan.Label><X.Fan.Picker label="p" value={v} onValueChange={s} options={i % 4 === 3 ? [] : [{ value: 'a', label: 'A', icon: ic }, { value: 'b', label: 'B', icon: ic }]} /><X.Fan.Tray label="t" icon={ic}><X.Fan.Action label="x" icon={ic} /><X.InkPicks value={i % 2 ? 'gone' : 'ink'} onValueChange={noop} /></X.Fan.Tray></X.Fan> },
  { name: 'DrawTools', initial: 'pen', others: [null, 'gone'], render: (v, s) => <X.DrawTools tool={v} onToolChange={s} ink="ink" onInkChange={noop} width="fine" onWidthChange={noop} /> },
  { name: 'ToolStrip', render: (_v, _s, i) => <X.ToolStrip label="s" count={i} maxVisible={i % 4} items={[{ label: 'A', icon: ic, onSelect: noop }, { label: 'B', icon: ic, menu: <X.MenuItem>m</X.MenuItem> }, { label: 'C', icon: ic, busy: i % 2 === 1 }, { label: 'D', icon: ic, destructive: true, irreversible: true }].slice(0, 4 - (i % 3))} /> },
  { name: 'Region', render: (_v, _s, i) => <div style={{ position: 'relative' }}><X.Region name="R" rule="tag" width={200} height={90} count={i}><X.RegionRow checked={i % 2 === 0}>r</X.RegionRow></X.Region></div> },
  { name: 'FilterBar', initial: 'list', others: ['gone'], render: (v, s, i) => <X.FilterBar query="q" count={i} view={v} onViewChange={s} onClose={noop} onPin={noop} glyphs={{ filter: ic, pin: ic, close: ic }} /> },
  { name: 'TimeScrubber', initial: null, others: [NaN, 5e11], render: (v, s, i) => <X.TimeScrubber start={1.79e12} end={1.7905e12} value={v} onValueChange={s} shape={i % 2 ? 'dial' : 'bar'} marks={[1.7901e12]} /> },
  { name: 'Day', render: (_v, _s, i) => <X.Day date={new Date(2026, 11, 31 + i)} onTear={noop} /> },
  { name: 'Weather', render: (_v, _s, i) => <X.Weather place="P" hour={i * 5} sky={['rain', 'clear', 'storm', 'gone'][i % 4]} condition="c" temp={i} /> },
  { name: 'LinkCard', render: (_v, _s, i) => <X.LinkCard href="#x" preview={i % 2 ? null : { title: 't', image: 'http://localhost:1/x.png' }} /> },
  { name: 'SuggestionChip', render: () => <X.SuggestionChip label="Task?" confidence={0.5} onAccept={noop} onDismiss={noop} /> },
  { name: 'SelectionFrame', render: (_v, _s, i) => <div style={{ position: 'relative', width: 90, height: 40 }}><X.SelectionFrame state={['rest', 'hover', 'selected'][i % 3]} mode={['idle', 'writing', 'moving'][i % 3]} count={i} copied={i % 2 ? 'x' : null} /></div> },
  { name: 'Connector', render: (_v, _s, i) => <svg width="200" height="60"><X.Connector from={{ x: i * 9, y: 5, attached: true }} to={{ x: i % 4 === 3 ? NaN : 90, y: 40, attached: i % 2 === 0 }} look={['elastic', 'current', 'stardust'][i % 3]} state={['rest', 'hover', 'selected'][i % 3]} label="l" /></svg> },
];
