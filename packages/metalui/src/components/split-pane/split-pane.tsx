'use client';

import * as React from 'react';
import { finite, within } from '../../text/values';

/* ─────────────────────────────────────────────────────────
 * SPLIT PANE, two places side by side (or stacked) with a divider you can move
 *
 *   rest      an engraved hairline with a small raised grip at its middle (the switch thumb)
 *   hover     the grip lifts; the cursor says it moves
 *   drag      the panes follow the pointer one to one (no spring while held)
 *   let go    near the default size it snaps there on the part spring (a detent); a collapsible pane
 *             dragged past half its minimum snaps shut the same way; below its minimum it returns
 *             to it
 *   keys      the divider is a focusable separator: arrows step 8 on the settle spring, Home and
 *             End go to the limits (Home collapses a collapsible pane), Enter restores the default
 *   twice     a double-click restores the default
 * Reduce Motion: snaps and steps land at once.
 * A place: it divides area between places. It uses the rule and the switch thumb.
 * Slots: SplitPane.Root, SplitPane.Pane.
 * ───────────────────────────────────────────────────────── */

const ROOT = 'mu-split-pane relative flex h-full w-full min-h-0 min-w-0 data-[orientation=vertical]:flex-col';
const FIRST = 'mu-split-pane-first relative flex-none min-w-0 min-h-0 overflow-auto split-pane-size overscroll-contain';
const SECOND = 'mu-split-pane-second relative flex-1 min-w-0 min-h-0 overflow-auto overscroll-contain';
const DIVIDER = 'mu-split-pane-divider relative z-1 flex-none grid place-items-center outline-none touch-none split-pane-divider split-pane-line focus-visible:focus-ring';
const GRIP = 'mu-split-pane-grip relative rounded-pill recipe-switch-thumb split-pane-grip reduced-motion:transition-none';

export interface SplitPaneProps {
  /** Side by side (horizontal, the default) or stacked (vertical). */
  orientation?: 'horizontal' | 'vertical';
  /** The first pane's share, in percent. */
  size?: number;
  defaultSize?: number;
  onSizeChange?: (size: number) => void;
  /** The first pane's smallest and largest share, in percent. */
  min?: number;
  max?: number;
  /** The first pane may be closed by dragging past half its minimum, or with Home. */
  collapsible?: boolean;
  /** Names the divider: "Resize the sidebar". */
  label: string;
  /** Exactly two panes. */
  children: [React.ReactNode, React.ReactNode];
  className?: string;
}

function Pane({ children }: { children?: React.ReactNode }) {
  return <>{children}</>;
}

function Root({ orientation = 'horizontal', size, defaultSize: askedSize = 30, onSizeChange, min: low = 15, max: high = 85, collapsible, label, children, className }: SplitPaneProps) {
  // Shares of a hundred, with the ends in either order.
  const ends = [within(finite(low, 15), 0, 100), within(finite(high, 85), 0, 100)];
  const min = Math.min(...ends), max = Math.max(...ends);
  // Where it goes back to. One that starts folded away goes back to the usual share.
  const folded = !!collapsible && askedSize === 0;
  const defaultSize = within(folded ? 30 : finite(askedSize, 30), min, max);
  const [own, setOwn] = React.useState(folded ? 0 : defaultSize);
  const current = within(finite(size, own), 0, max);
  const [dragging, setDragging] = React.useState(false);
  const [snapping, setSnapping] = React.useState(false);
  const root = React.useRef<HTMLDivElement>(null);
  // Measured once at pointer down: the pane does not move under the pointer. `by` is how far beside the divider it was taken
  // hold of, so taking hold doesn't move it.
  const held = React.useRef<{ box: DOMRect; by: number; moved: boolean } | null>(null);
  const firstId = React.useId();
  const horizontal = orientation === 'horizontal';

  const set = (v: number, snap = false) => {
    if (!Number.isFinite(v)) return; // a pane with no size yet has no shares to give
    const next = Math.round(Math.min(max, Math.max(0, v)) * 10) / 10;
    setSnapping(snap);
    if (size === undefined) setOwn(next);
    onSizeChange?.(next);
  };
  const extent = () => {
    const r = root.current!.getBoundingClientRect();
    return Math.max(1, horizontal ? r.width : r.height);
  };
  const read = (name: string, fallback: number) => {
    const el = root.current;
    return el ? parseFloat(getComputedStyle(el).getPropertyValue(`--mu-r-split-pane-self-${name}`)) || fallback : fallback;
  };

  /** Read when it's needed: the page may turn round while it's open. */
  const rightToLeft = () => horizontal && !!root.current && getComputedStyle(root.current).direction === 'rtl';
  /** The pointer's place as a share of the whole, from the side the first pane is on. */
  const share = (e: React.PointerEvent, r: DOMRect) => {
    if (!horizontal) return ((e.clientY - r.top) / r.height) * 100;
    return ((rightToLeft() ? r.right - e.clientX : e.clientX - r.left) / r.width) * 100;
  };

  const settle = (v: number) => {
    const detent = read('detent', 3);
    if (collapsible && v < min / 2) return set(0, true);
    if (v < min) return set(min, true);
    if (Math.abs(v - defaultSize) <= detent) return set(defaultSize, true);
    set(v);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = root.current!.getBoundingClientRect();
    held.current = { box, by: current - share(e, box), moved: false };
    setDragging(true);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !held.current) return;
    held.current.moved = true;
    const v = share(e, held.current.box) + held.current.by;
    set(Math.min(max, Math.max(collapsible ? 0 : min, v)));
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const moved = held.current?.moved;
    held.current = null;
    setDragging(false);
    // A click that didn't drag leaves it where it is.
    if (moved) settle(current);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = (read('step', 8) / extent()) * 100;
    const turned = rightToLeft();
    const back = horizontal ? (turned ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
    const on = horizontal ? (turned ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
    let next: number | null = null;
    // From its smallest size a pane that can close closes. It has no sizes between the two.
    if (e.key === back) next = collapsible && current <= min ? 0 : Math.max(min, current - step);
    if (e.key === on) next = Math.min(max, Math.max(current <= 0 ? min : current, current + step));
    if (e.key === 'Home') next = collapsible ? 0 : min;
    if (e.key === 'End') next = max;
    if (e.key === 'Enter') { set(defaultSize, true); e.preventDefault(); return; }
    if (next != null) { e.preventDefault(); set(next); }
  };

  return (
    <div ref={root} data-orientation={orientation} data-dragging={dragging ? '' : undefined} data-snapping={snapping ? '' : undefined} className={className ? `${ROOT} ${className}` : ROOT}>
      <div id={firstId} className={FIRST} style={{ flexBasis: `${current}%` }}>
        {children[0]}
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-label={label}
        aria-controls={firstId}
        aria-orientation={horizontal ? 'vertical' : 'horizontal'}
        aria-valuenow={Math.round(current)}
        aria-valuemin={collapsible ? 0 : min}
        aria-valuemax={max}
        data-orientation={orientation}
        data-dragging={dragging ? '' : undefined}
        className={DIVIDER}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        onDoubleClick={() => set(defaultSize, true)}
      >
        <span aria-hidden data-orientation={orientation} className={GRIP} />
      </div>
      <div className={SECOND}>{children[1]}</div>
    </div>
  );
}

export const SplitPane = Object.assign(Root, { Pane, Root });
