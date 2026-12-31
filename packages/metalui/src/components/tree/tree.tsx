'use client';

import * as React from 'react';
import { flushSync } from 'react-dom';
import { MorphIcon } from '../../icons/MorphIcon';
import { cssMs } from '../../motion/duration';
import { useIsoLayoutEffect } from '../../motion/layout-effect';
import { motionReduced } from '../../motion/reduced';
import { Spinner } from '../spinner/spinner';
import { listed, textOf } from '../../text/values';

/* ─────────────────────────────────────────────────────────
 * TREE, a nested list you open, close and choose from
 *
 *   open      a branch opens as a drawer: its rows slide out from under it, and every row below rides
 *             down on the drawer's edge (settle spring); the chevron turns down
 *   close     the drawer slides back under its row (release spring); the chevron turns back
 *   again     toggled part-way, it turns round from where it is
 *   choose    the row lifts. With arrow keys the choice follows, as in a file list
 *   inside    once a branch has shut on the chosen row, a small green light fades in beside its name
 *   loading   a branch whose rows are on their way turns an arc in the chevron's place
 *   focus     the green ring on one row; Tab goes in and out of the tree, arrows move inside it
 * Only transforms move, so a long tree costs no more to open than a short one.
 * Reduce Motion: branches open and close at once.
 * ───────────────────────────────────────────────────────── */

const ROOT = 'mu-tree relative m-0 p-0 list-none flex flex-col gap-tree-gap';
const GROUP = 'mu-tree-group relative m-0 p-0 list-none flex flex-col gap-tree-gap';
const NODE = 'mu-tree-node list-none';
const DRAWER = 'mu-tree-drawer pt-tree-gap';
const ROW = [
  'mu-tree-row mu-icon-trigger relative flex items-center box-border w-full h-tree-row-height gap-tree-row-gap tree-row-start pe-tree-row-pad rounded-tree-row-radius',
  'type-ui text-ink2 cursor-pointer select-none tap-highlight-none outline-none focus-visible:focus-ring-flush focus-visible:z-1',
  'not-data-selected:not-data-disabled:pointer-hover:recipe-icon-button-ghost-hover not-data-disabled:pointer-hover:text-ink',
  'data-selected:recipe-row-list-hover data-selected:text-ink data-disabled:opacity-tree-disabled data-disabled:cursor-default',
].join(' ');
const CHEVRON = 'mu-tree-chevron tree-chevron-hit relative grid flex-none place-items-center size-tree-chevron-slot text-ink3';
const CHEVRON_GLYPH = 'size-tree-chevron-glyph';
const ICON = 'mu-tree-icon grid flex-none place-items-center size-tree-icon-glyph [&>svg]:size-tree-icon-glyph';
const LABEL = 'mu-tree-label min-w-0 truncate';
const TRAIL = 'mu-tree-trail ms-auto max-w-1/2 shrink-0 truncate ps-tree-row-gap type-meta tabular-nums text-ink3';
const HOLDS = 'mu-tree-holds tree-light flex-none size-tree-holds-size rounded-full bg-green-deep';
const RAIL = 'mu-tree-rail tree-rail recipe-rule';

/** Past this many levels rows stop stepping in, so a deep branch keeps room for its names. */
const DEEPEST = 10;
/** How long a typed name waits for its next letter, in ms. */
const TYPING = 600;

export interface TreeNode {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** A count or a time, at the end of the row. */
  trail?: React.ReactNode;
  children?: TreeNode[];
  /** It holds rows that aren't here yet: it can be opened, and `children` come later. */
  branch?: boolean;
  /** Its rows are on their way. */
  loading?: boolean;
  /** It can be reached and opened, not chosen. */
  disabled?: boolean;
}

export interface TreeProps {
  items: TreeNode[];
  /** How many rows can be chosen (one, by default). */
  selection?: 'single' | 'multiple' | 'none';
  /** The chosen ids. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (ids: string[]) => void;
  /** The open branches' ids. */
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** ↩ or a double click on a row that isn't a branch: open the thing it stands for. */
  onAction?: (id: string) => void;
  /** Names the tree: "Outline". */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
}

/**
 * A row in its place. A host's list may hold one id twice, or a node inside itself. The key is the row's own, so the
 * keyboard can tell two rows with one id apart; choosing and opening go by the id, so they do both alike.
 */
type Place = { node: TreeNode; key: string; kids: Place[] };
type Row = Place & { parent: string | null };

function settle(items: TreeNode[], taken = new Set<string>(), above: readonly TreeNode[] = []): Place[] {
  return listed(items).filter((node) => !above.includes(node)).map((node) => {
    let key = textOf(node.id);
    for (let n = 2; taken.has(key); n++) key = `${node.id} (${n})`;
    taken.add(key);
    return { node, key, kids: node.children ? settle(node.children, taken, [...above, node]) : [] };
  });
}

const isBranch = (node: TreeNode) => !!node.branch || !!node.children?.length;

/** The rows on screen, top to bottom. */
function visible(places: Place[], open: ReadonlySet<string>, parent: string | null = null): Row[] {
  return places.flatMap((place) => [{ ...place, parent }, ...(open.has(place.node.id) ? visible(place.kids, open, place.key) : [])]);
}

/** The branches that hold any of these ids, at any depth. */
function holders(places: Place[], ids: ReadonlySet<string>, found = new Set<string>()): Set<string> {
  const visit = ({ node, key, kids }: Place): boolean => {
    const inside = kids.map(visit).some(Boolean);
    if (inside) found.add(key);
    return inside || ids.has(node.id);
  };
  places.forEach(visit);
  return found;
}

/* ── the drawer ────────────────────────────────────────── */

/** Whether the list around a drawer was already on screen: a drawer that arrives with its list doesn't slide. */
const Landed = React.createContext<{ current: boolean }>({ current: false });

/**
 * Slide a drawer from one openness to another (0 shut, 1 open). The layout always holds the open drawer:
 * its rows, and every row below it, are only drawn higher by the part that is still shut.
 * Returns how to stop it part-way (and how open it was), or null when there is nothing to slide.
 */
function slide(drawer: HTMLElement, from: number, to: number, done: () => void): (() => number) | null {
  const height = drawer.offsetHeight;
  const spring = to === 1 ? 'settle' : 'release';
  const duration = cssMs(`--mu-spring-${spring}-d`, 0, drawer);
  if (motionReduced(drawer) || !height || !duration || typeof drawer.animate !== 'function') return null;
  const easing = getComputedStyle(drawer).getPropertyValue(`--mu-spring-${spring}`).trim() || 'ease-out';
  const below: Element[] = [];
  for (let node = drawer.closest('.mu-tree-node'); node; node = node.parentElement!.closest('.mu-tree-node')) {
    for (let next = node.nextElementSibling; next; next = next.nextElementSibling) below.push(next);
  }
  const at = (openness: number) => ({ transform: `translateY(${(openness - 1) * height}px)` });
  // Added to whatever else is moving a row, so two branches can open at once.
  const move = (el: Element) => el.animate([at(from), at(to)], { duration, easing, fill: 'both', composite: 'add' });
  const rows = move(drawer.firstElementChild!);
  const all = [rows, ...below.map(move)];
  // Cut at the slot it comes from; the sides stay free for a row's shadow and ring.
  drawer.style.clipPath = 'inset(0 -16px)';
  const stop = () => { rows.onfinish = null; all.forEach((a) => a.cancel()); drawer.style.clipPath = ''; };
  rows.onfinish = () => { done(); stop(); };
  return () => {
    const progress = rows.effect?.getComputedTiming().progress ?? 1;
    stop();
    return from + (to - from) * progress;
  };
}

function Drawer({ open, onShut, children }: { open: boolean; onShut: () => void; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const around = React.useContext(Landed);
  const landed = React.useRef(false);
  const was = React.useRef<boolean | undefined>(undefined);
  const interrupt = React.useRef<(() => number) | null>(null);
  const shut = React.useRef(onShut);
  shut.current = onShut;
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || was.current === open) return;
    const first = was.current === undefined;
    was.current = open;
    landed.current = true;
    // Focus in a drawer that shuts, whoever shut it, goes to its branch.
    if (!open && el.contains(document.activeElement)) (el.previousElementSibling as HTMLElement | null)?.focus();
    el.inert = !open;
    if (first && !open) { shut.current(); return; }
    if (first && !around.current) return;
    const from = first ? 0 : interrupt.current?.() ?? (open ? 0 : 1);
    interrupt.current = slide(el, from, open ? 1 : 0, () => {
      interrupt.current = null;
      // The rows go in the same frame the slide lets go of them.
      if (!open) flushSync(() => shut.current());
    });
    if (!interrupt.current && !open) shut.current();
  }, [open, around]);
  // A drawer taken away part-way (its parent shut, its row deleted) lets go of the rows below it.
  React.useEffect(() => () => { queueMicrotask(() => { if (!ref.current) { interrupt.current?.(); interrupt.current = null; } }); }, []);
  return (
    <Landed.Provider value={landed}>
      <div ref={ref} className={DRAWER}>{children}</div>
    </Landed.Provider>
  );
}

/* ── the tree ──────────────────────────────────────────── */

/** A nested list you open, close and choose from. */
export function Tree({
  items, selection = 'single', value, defaultValue = [], onValueChange, expanded, defaultExpanded = [], onExpandedChange, onAction,
  className, ...aria
}: TreeProps) {
  const root = React.useRef<HTMLUListElement>(null);
  const [ownValue, setOwnValue] = React.useState(defaultValue);
  const [ownExpanded, setOwnExpanded] = React.useState(defaultExpanded);
  const chosen = React.useMemo(() => new Set(value ?? ownValue), [value, ownValue]);
  const open = React.useMemo(() => new Set(expanded ?? ownExpanded), [expanded, ownExpanded]);
  const places = React.useMemo(() => settle(items), [items]);
  const rows = visible(places, open);
  const holding = holders(places, chosen);

  // A branch keeps its rows until its drawer has shut.
  const [mounted, setMounted] = React.useState<ReadonlySet<string>>(open);
  if ([...open].some((id) => !mounted.has(id))) setMounted(new Set([...mounted, ...open]));

  // One row is in the tab order: the last one focused, else the chosen one, else the first.
  const [focusId, setFocusId] = React.useState<string | null>(null);
  const on = (key: string | null) => rows.some((r) => r.key === key);
  const stop = on(focusId) ? focusId : rows.find((r) => chosen.has(r.node.id))?.key ?? rows[0]?.key ?? null;

  const landed = React.useRef(false);
  const [rtl, setRtl] = React.useState(false);
  useIsoLayoutEffect(() => { landed.current = true; if (root.current) setRtl(getComputedStyle(root.current).direction === 'rtl'); }, []);
  const treeId = React.useId();

  const rowOf = (key: string) => [...(root.current?.querySelectorAll<HTMLElement>('.mu-tree-row') ?? [])].find((el) => el.dataset.id === key);
  const focusRow = (key: string) => rowOf(key)?.focus();

  /* ── opening ─────────────────────────────────────────── */
  const setOpen = (ids: string[], to: boolean) => {
    const next = new Set(open);
    ids.forEach((id) => { if (to) next.add(id); else next.delete(id); });
    if (next.size === open.size && [...next].every((id) => open.has(id))) return;
    if (expanded === undefined) setOwnExpanded([...next]);
    onExpandedChange?.([...next]);
  };

  /* ── choosing ────────────────────────────────────────── */
  const anchor = React.useRef<string | null>(null);
  const choose = (picked: string[]) => {
    if (selection === 'none') return;
    const ids = [...new Set(picked)];
    if (ids.length === chosen.size && ids.every((id) => chosen.has(id))) return;
    if (value === undefined) setOwnValue(ids);
    onValueChange?.(ids);
  };
  const pick = (row: Row, how: 'only' | 'toggle' | 'range') => {
    const { id, disabled } = row.node;
    if (how === 'range' && selection === 'multiple' && anchor.current !== null && on(anchor.current)) {
      const ends = [anchor.current, row.key].map((end) => rows.findIndex((r) => r.key === end)).sort((a, b) => a - b);
      choose(rows.slice(ends[0], ends[1] + 1).filter((r) => !r.node.disabled).map((r) => r.node.id));
      return;
    }
    if (disabled) return;
    anchor.current = row.key;
    if (how === 'toggle' && selection === 'multiple') choose(chosen.has(id) ? [...chosen].filter((c) => c !== id) : [...chosen, id]);
    else choose([id]);
  };

  /* ── the keyboard ────────────────────────────────────── */
  const typed = React.useRef({ text: '', at: 0 }); // a space inside a name being typed is part of the name
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    const at = rows.findIndex((r) => r.key === (event.target as HTMLElement).dataset.id);
    if (at < 0) return;
    const row = rows[at];
    const { node } = row;
    const isOpen = open.has(node.id);
    const command = event.metaKey || event.ctrlKey;
    const go = (to: number) => {
      const next = rows[Math.min(Math.max(to, 0), rows.length - 1)];
      focusRow(next.key);
      // The choice follows the arrows; with ⌘ or Ctrl only the focus moves.
      if (selection !== 'none' && !(command && selection === 'multiple')) pick(next, event.shiftKey ? 'range' : 'only');
    };
    const inward = rtl ? 'ArrowLeft' : 'ArrowRight', outward = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === 'ArrowDown') go(at + 1);
    else if (event.key === 'ArrowUp') go(at - 1);
    else if (event.key === 'Home') go(0);
    else if (event.key === 'End') go(rows.length - 1);
    else if (event.key === inward) {
      if (isBranch(node) && !isOpen) setOpen([node.id], true);
      else if (rows[at + 1]?.parent === row.key) go(at + 1);
    } else if (event.key === outward) {
      if (isBranch(node) && isOpen) setOpen([node.id], false);
      else if (row.parent !== null) go(rows.findIndex((r) => r.key === row.parent));
    } else if (event.key === 'Enter') {
      if (isBranch(node)) setOpen([node.id], !isOpen);
      else if (!node.disabled) { pick(row, 'only'); onAction?.(node.id); }
    } else if (event.key === ' ' && !(typed.current.text && event.timeStamp - typed.current.at < TYPING)) pick(row, selection === 'multiple' ? 'toggle' : 'only');
    else if (event.key === '*') setOpen(rows.filter((r) => r.parent === row.parent && isBranch(r.node)).map((r) => r.node.id), true);
    else if (command && event.key.toLowerCase() === 'a' && selection === 'multiple') choose(rows.filter((r) => !r.node.disabled).map((r) => r.node.id));
    else if (event.key.length === 1 && !command && !event.altKey) {
      // Type a name to reach it; the same letter again goes to the next one.
      const now = event.timeStamp;
      const text = (now - typed.current.at < TYPING ? typed.current.text : '') + event.key.toLocaleLowerCase();
      typed.current = { text, at: now };
      const letter = [...text].every((c) => c === text[0]) ? text[0] : text;
      const from = letter.length === 1 ? at + 1 : at;
      const found = [...rows.slice(from), ...rows.slice(0, from)].find((r) => textOf(r.node.label).toLocaleLowerCase().startsWith(letter));
      if (found) focusRow(found.key);
    } else return;
    event.preventDefault();
    event.stopPropagation();
  };

  const list = (siblings: Place[], level: number): React.ReactNode => siblings.map((place, index) => {
    const { node, key, kids } = place;
    const branch = isBranch(node);
    const isOpen = branch && open.has(node.id);
    const isChosen = chosen.has(node.id);
    const row: Row = { ...place, parent: null };
    return (
      <li key={key} role="none" className={NODE}>
        <div
          role="treeitem"
          data-id={key}
          data-selected={isChosen ? '' : undefined}
          data-disabled={node.disabled ? '' : undefined}
          aria-level={level + 1}
          aria-setsize={siblings.length}
          aria-posinset={index + 1}
          aria-expanded={branch ? isOpen : undefined}
          aria-owns={isOpen && kids.length > 0 ? `${treeId}-${key}` : undefined}
          aria-selected={selection === 'none' ? undefined : isChosen}
          aria-disabled={node.disabled || undefined}
          aria-busy={node.loading || undefined}
          tabIndex={key === stop ? 0 : -1}
          className={ROW}
          style={{ '--mu-tree-level': Math.min(level, DEEPEST) } as React.CSSProperties}
          onFocus={() => setFocusId(key)}
          onClick={(event) => {
            if (selection === 'none') { if (branch) setOpen([node.id], !isOpen); return; }
            // A finger has no ⌘: where several rows can be chosen, a tap adds one or takes it away.
            const tap = (event.nativeEvent as PointerEvent).pointerType === 'touch';
            pick(row, event.shiftKey ? 'range' : event.metaKey || event.ctrlKey || tap ? 'toggle' : 'only');
          }}
          onDoubleClick={() => {
            if (branch) { if (selection !== 'none') setOpen([node.id], !isOpen); }
            else if (!node.disabled) onAction?.(node.id);
          }}
        >
          <span
            aria-hidden
            className={CHEVRON}
            // The chevron opens without choosing.
            onClick={branch ? (event) => { event.stopPropagation(); focusRow(key); setOpen([node.id], !isOpen); } : undefined}
            onDoubleClick={branch ? (event) => event.stopPropagation() : undefined}
          >
            {branch && (node.loading && isOpen
              ? <Spinner size="small" announce={false} />
              : <MorphIcon name="chevron" turn={isOpen ? 0 : rtl ? 90 : 270} className={CHEVRON_GLYPH} />)}
          </span>
          {node.icon != null && <span aria-hidden className={ICON}>{node.icon}</span>}
          <span className={LABEL}>{node.label}</span>
          {branch && !isOpen && !mounted.has(node.id) && holding.has(key) && <span aria-hidden className={HOLDS} />}
          {node.trail != null && <span className={TRAIL}>{node.trail}</span>}
        </div>
        {kids.length > 0 && (isOpen || mounted.has(node.id)) && (
          <Drawer open={isOpen} onShut={() => setMounted((now) => new Set([...now].filter((id) => id !== node.id)))}>
            <ul role="group" id={`${treeId}-${key}`} className={GROUP}>
              <li role="none" aria-hidden className={RAIL} style={{ '--mu-tree-level': Math.min(level, DEEPEST) } as React.CSSProperties} />
              {list(kids, level + 1)}
            </ul>
          </Drawer>
        )}
      </li>
    );
  });

  return (
    <Landed.Provider value={landed}>
      <ul
        ref={root}
        role="tree"
        aria-multiselectable={selection === 'multiple' || undefined}
        className={className ? `${ROOT} ${className}` : ROOT}
        onKeyDown={onKeyDown}
        {...aria}
      >
        {list(places, 0)}
      </ul>
    </Landed.Provider>
  );
}
