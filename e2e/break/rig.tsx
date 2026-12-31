// @ts-nocheck — every value here is wrong on purpose
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import * as M from '@unlocalhosted/metalui';
import * as I from '@unlocalhosted/metalui/icons';

export { React, M, I, flushSync, createRoot };
export const LONG = 'Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft'.repeat(3);
export const WORDS = 'The tide tables for the whole of next year with corrections for summer time and the second marker '.repeat(4);
export const EMOJI = '👩‍👩‍👧‍👦🏴‍☠️é🇮🇳';
export const RTL = 'مرحبا بالعالم 123 abc';
export const HTML = '<img src=x onerror=alert(1)>&amp;';

class Catch extends React.Component<{ onError: (e: unknown) => void; children: React.ReactNode }, { dead: boolean }> {
  state = { dead: false };
  static getDerivedStateFromError() { return { dead: true }; }
  componentDidCatch(e: unknown) { this.props.onError(e); }
  render() { return this.state.dead ? null : this.props.children; }
}
const BAD = /\bNaN\b|\bundefined\b|\bInfinity\b|\[object \w+\]|Invalid Date/;
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function clipped(el: Element, stop: Element) {
  for (let p = el.parentElement; p && p !== stop.parentElement; p = p.parentElement) {
    const o = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(o.overflowX + o.overflow)) return true;
  }
  return false;
}
export function smells(scope: Element, width: number) {
  const found = new Set<string>();
  const right = scope.getBoundingClientRect().left + width;
  for (const el of [scope, ...scope.querySelectorAll('*')]) {
    for (const a of el.attributes) if (BAD.test(a.value)) found.add(`bad ${el.tagName.toLowerCase()}[${a.name}]=${a.value.slice(0, 70)}`);
    for (const n of el.childNodes) if (n.nodeType === 3 && BAD.test(n.textContent ?? '')) found.add(`bad text "${n.textContent!.slice(0, 60)}"`);
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (r.width > 1 && r.height > 1 && r.right > right + 3 && cs.position !== 'fixed' && cs.visibility !== 'hidden' && +cs.opacity > 0 && !clipped(el, scope)) found.add(`spills ${Math.round(r.right - right)}px: ${el.tagName.toLowerCase()}.${String((el as HTMLElement).className?.toString?.() ?? '').split(' ')[0]}`);
  }
  bare(scope).forEach((x) => found.add(x));
  return [...found];
}

/** Words cut off with nothing to say so: no ellipsis, and nothing to scroll. */
function bare(scope: Element) {
  const found: string[] = [];
  const walk = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const text = walk.currentNode, own = text.parentElement!;
    if (!text.textContent!.trim() || own.closest('.sr-only,[hidden],svg,textarea,script,style,.mu-codecard-code')) continue;
    // A label that is still rolling to a longer word is let out of its place a little at a time.
    if ((own.closest('.mu-swap-text')?.querySelectorAll('.mu-swap-layer').length ?? 0) > 1) continue;
    const range = document.createRange(); range.selectNodeContents(text); const r = range.getBoundingClientRect();
    if (r.width < 2 || getComputedStyle(own).visibility === 'hidden') continue;
    for (let p: Element | null = own; p && scope.contains(p); p = p.parentElement) {
      const s = getComputedStyle(p); if (+s.opacity === 0 || s.textOverflow === 'ellipsis' && s.overflowX !== 'visible' || /auto|scroll/.test(s.overflowX)) break;
      if (!/clip|hidden/.test(s.overflowX)) continue;
      const b = p.getBoundingClientRect();
      if (b.width > 1 && (r.left < b.left - 2 || r.right > b.right + 2)) found.push(`cut with no ellipsis: "${text.textContent!.trim().slice(0, 24)}" in ${String((p as HTMLElement).className).split(' ')[0]}`);
      break;
    }
  }
  return found;
}

export interface Live { host: HTMLElement; log: string[]; rerender: (el: React.ReactNode) => void; close: () => Promise<string[]>; }
export function open(el: React.ReactNode, { width = 320, strict = true, left = 8, top = 90, dir = 'ltr' }: { width?: number; strict?: boolean; left?: number; top?: number; dir?: string } = {}): Live {
  const host = document.createElement('div');
  host.className = 'rig-host'; host.dir = dir;
  host.style.cssText = `position:fixed;left:${left}px;top:${top}px;width:${width}px;z-index:50;`;
  document.body.append(host);
  const log: string[] = [];
  const say = (kind: string) => (...a: unknown[]) => { const t = a.map((x) => (x instanceof Error ? x.message : String(x))).join(' ').replace(/\s+/g, ' ').slice(0, 260); if (!/Download the React DevTools|act\(/.test(t)) log.push(`${kind}: ${t}`); };
  const was = { error: console.error, warn: console.warn };
  console.error = say('console'); console.warn = say('warn');
  const onErr = (e: ErrorEvent) => log.push(`window: ${e.message}`); const onRej = (e: PromiseRejectionEvent) => log.push(`unhandled: ${String(e.reason).slice(0, 200)}`);
  window.addEventListener('error', onErr); window.addEventListener('unhandledrejection', onRej);
  const root = createRoot(host, { onUncaughtError: (e) => log.push(`UNCAUGHT: ${e}`), onCaughtError: (e) => log.push(`CRASH: ${e}`) });
  const wrap = (n: React.ReactNode) => { const inner = <Catch onError={() => {}}>{n}</Catch>; return strict ? <React.StrictMode>{inner}</React.StrictMode> : inner; };
  const rerender = (n: React.ReactNode) => { try { flushSync(() => root.render(wrap(n))); } catch (e) { log.push(`THROW: ${e}`); } };
  rerender(el);
  return { host, log, rerender, close: async () => {
    try { root.unmount(); } catch (e) { log.push(`UNMOUNT: ${e}`); }
    await sleep(20); host.remove(); console.error = was.error; console.warn = was.warn; window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onRej);
    return log;
  } };
}
export type Case = [string, () => React.ReactNode, { width?: number }?];
export async function probe(cases: Case[], wait = 50) {
  const out: Record<string, string[]> = {}; let n = 0;
  for (const [name, make, o] of cases) {
    n++;
    const width = o?.width ?? 320;
    let el: React.ReactNode; try { el = make(); } catch (e) { out[name] = [`MAKE: ${e}`]; continue; }
    const before = new Set(document.body.children); const live = open(el, { width }); await sleep(wait);
    const s = smells(live.host, width);
    for (const layer of document.body.children) {
      if (layer === live.host || before.has(layer)) continue;
      for (const x of smells(layer, innerWidth - layer.getBoundingClientRect().left)) s.push('layer ' + x);
      for (const p of layer.querySelectorAll<HTMLElement>('[role=dialog],[role=alertdialog],[role=menu],[role=listbox],[role=tooltip],.mu-tip,.mu-popover')) {
        const r = p.getBoundingClientRect();
        if (r.width && (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1)) s.push(`layer off screen ${p.getAttribute('role')} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`);
        if (p.scrollWidth > p.clientWidth + 2) s.push(`layer content wider than ${p.getAttribute('role') ?? p.className.split(' ')[0]}: ${p.scrollWidth} > ${p.clientWidth}`);
      }
    }
    if (!live.host.querySelector('*') && [...document.body.children].every((c) => c === live.host || before.has(c)) && !/null/.test(name)) s.push('nothing rendered');
    const log = await live.close();
    const all = [...new Set([...log, ...s])];
    if (all.length) out[name] = all.slice(0, 6);
  }
  return { ran: n, bad: out };
}

/** Open every page in a frame and list what is cut off or runs past the page: a guard that is too eager shows here. */
export async function sweep(paths: string[], { width = 1280, colorway = 'bone', at = 1500 } = {}, out: Record<string, string[]> = {}) {
  for (const path of paths) {
    const f = document.createElement('iframe'); f.style.cssText = `position:fixed;left:-5000px;top:0;width:${width}px;height:900px;border:0`; f.src = path; document.body.append(f);
    await new Promise((r) => { f.onload = r; }); const errors: string[] = [];
    f.contentWindow!.addEventListener('error', (e) => errors.push(`error: ${e.message}`));
    const d = f.contentDocument!; for (let i = 0; i < 60 && (d.querySelector('main') ?? d.body).innerText.trim().length < 200; i++) await sleep(200); d.documentElement.dataset.muColorway = colorway; await sleep(at);
    const W = f.contentWindow as any; const cut = new Set<string>();
    for (const el of d.querySelectorAll<HTMLElement>('body *')) {
      const s = W.getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || el.closest('.sr-only,pre,code,.mu-scroll')) continue;
      const words = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
      if (words && s.textOverflow === 'ellipsis' && s.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1) cut.add(`cut ${el.clientWidth}<${el.scrollWidth}: "${el.textContent!.trim().slice(0, 40)}" ${String(el.className).split(' ')[0]}`);
    }
    const over = d.documentElement.scrollWidth - d.documentElement.clientWidth; if (over > 1) errors.push(`page ${over}px too wide`);
    if (d.body.innerText.trim().length < 200) errors.push('page almost empty');
    const all = [...errors, ...cut]; if (all.length) out[path] = all.slice(0, 12); f.remove();
  }
  return out;
}
