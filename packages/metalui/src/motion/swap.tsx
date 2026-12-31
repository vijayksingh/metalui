'use client';

import * as React from 'react';
import { useIsoLayoutEffect } from './layout-effect';

/* ─────────────────────────────────────────────────────────
 * THE DRUM (a control's face changes: label, icon, digits)
 *
 * The face turns one grid step. The drum is one object, so both faces ride
 * one spring (settle, k380 c36) from the same frame:
 *      0ms   outgoing turns up 4 and defocuses 2
 *      0ms   incoming turns up from 4 below and comes into focus
 *     83ms   half turned (settle half); both faces half visible
 *    214ms   reads as done (settle near)
 * Outgoing + incoming visibility is S + (1 − S) = 1 at every instant: the
 * window is never empty and never doubled.
 * Footprint (text)
 *   growing    0ms   width settles to the new face as the drum turns
 *   shrinking 83ms   width settles once the old face is half turned away
 * Icons ride the same drum as their label, so the whole face turns together.
 * Changing again before it has settled (a held key, months clicked through):
 * the new face is simply there. Rolling each one kept every one out of focus.
 * Reduced motion: a crossfade on the same spring; no turn, focus or footprint spring.
 * ───────────────────────────────────────────────────────── */

/** A change this soon after the last one (ms) isn't rolled: about as long as one roll takes to read as done. */
const BUSY = 260;

type LayerState = 'enter' | 'in' | 'out';
type Layer = { id: number; key: string; node: React.ReactNode; state: LayerState; /** It arrived without a roll. */ snap?: boolean };

/** Reads a duration custom property (resolved through var()) in ms. */
function readMs(el: Element | null, name: string, fallback: number) {
  if (!el) return fallback;
  const raw = getComputedStyle(el).getPropertyValue(name).trim();
  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return fallback;
  return raw.endsWith('ms') ? n : raw.endsWith('s') ? n * 1000 : n;
}

/**
 * Keeps the outgoing layer mounted while the incoming one arrives. The incoming
 * layer's start state is committed before paint and released in the same frame,
 * so both faces start turning together; outgoing layers are removed once settled.
 */
function useSwapLayers(key: string, node: React.ReactNode, root: React.RefObject<HTMLElement | null>) {
  const seq = React.useRef(0);
  const [layers, setLayers] = React.useState<Layer[]>(() => [{ id: seq.current, key, node, state: 'in' }]);

  const last = React.useRef({ key, at: -Infinity });
  React.useEffect(() => {
    const now = performance.now(), busy = last.current.key !== key && now - last.current.at < BUSY;
    if (last.current.key !== key) last.current = { key, at: now };
    setLayers((prev) => {
      const current = prev.find((l) => l.state !== 'out');
      if (current?.key === key) return current.node === node ? prev : prev.map((l) => (l === current ? { ...l, node } : l));
      seq.current += 1;
      if (busy) return [{ id: seq.current, key, node, state: 'in', snap: true }];
      return [...prev.map((l) => (l.state === 'out' ? l : { ...l, state: 'out' as const })), { id: seq.current, key, node, state: 'enter' }];
    });
  }, [key, node]);

  // Same frame: force the "enter" styles to be computed, then release them.
  useIsoLayoutEffect(() => {
    if (!layers.some((l) => l.state === 'enter')) return;
    void root.current?.offsetWidth;
    setLayers((prev) => prev.map((l) => (l.state === 'enter' ? { ...l, state: 'in' } : l)));
  }, [layers, root]);

  // Only produce a new array when something changes, or this effect would re-run forever.
  React.useEffect(() => {
    if (!layers.some((l) => l.state === 'out' || l.snap)) return;
    const timer = window.setTimeout(
      () => setLayers((prev) => (prev.some((l) => l.state === 'out' || l.snap) ? prev.filter((l) => l.state !== 'out').map((l) => ({ ...l, snap: undefined })) : prev)),
      readMs(root.current, '--mu-spring-settle-d', 440),
    );
    return () => clearTimeout(timer);
  }, [layers, root]);

  return layers;
}

/* The drum (Transitions T1, T2): a control's face turns one grid step. The drum is one object, so both
 * faces ride one spring from the same frame: what leaves and what arrives always sum to a whole face.
 * Every layer shares one cell (the drum has one window); incoming waits one step below it, out of
 * focus, and outgoing turns up out of it on the same spring. Defocus is half the turn. Reduced motion
 * keeps the change and removes the travel: a plain crossfade. */
const TEXT = 'mu-swap-text relative inline-grid grid-cols-1 max-w-full align-top justify-items-start whitespace-nowrap swap-footprint motion-reduce:transition-none';
const ICON = 'mu-swap-icon inline-grid align-top flex-none place-items-center';
const LAYER = 'mu-swap-layer col-start-1 row-start-1 inline-flex swap-layer data-[state=enter]:swap-enter data-[state=out]:swap-out';
/* A face of words is as wide as its words, or as its place when that is narrower: then it ends in an ellipsis. */
const WORDS = 'mu-swap-layer col-start-1 row-start-1 block swap-layer data-[state=enter]:swap-enter data-[state=out]:swap-out';
/* At rest, or where the words can't have the room they need: while the footprint is still growing to a longer word
 * that will fit, that word is not cut. */
const YIELDS = 'max-w-full min-w-0 overflow-x-clip text-ellipsis';
const MEASURE = 'mu-swap-text-measure absolute top-0 left-0 invisible pointer-events-none whitespace-nowrap';

export interface SwapTextProps {
  /** The text to show. Changing it plays the swap. */
  value: string;
  className?: string;
}

/**
 * A label that changes without snapping: the face turns one step on a drum,
 * old and new overlapping, and the footprint settles to the new width. Use it
 * for any label that changes in place: Copy → Copied, Save → Saving… → Saved.
 */
export function SwapText({ value, className }: SwapTextProps) {
  const root = React.useRef<HTMLSpanElement>(null);
  const measure = React.useRef<HTMLSpanElement>(null);
  const [width, setWidth] = React.useState<number>();
  const layers = useSwapLayers(value, value, root);
  // Without a roll the footprint doesn't travel either, and the words aren't cut to the width the last ones had.
  const snap = layers.length === 1 && layers[0].snap;
  const shrinkTimer = React.useRef(0);
  /** The words are wider than their place will ever be. */
  const [tight, setTight] = React.useState(false);

  // The laid-out width, not the drawn one: inside a scaled page (a thumbnail, a zoomed canvas) they differ.
  const target = () => (measure.current ? parseFloat(getComputedStyle(measure.current).width) || 0 : undefined);

  /** Whether the place gives these words less than they need, asked of the layout with the footprint's travel left out. */
  const short = (next: number) => {
    const el = root.current;
    if (!el) return false;
    const { transition, width: was } = el.style;
    el.style.transition = 'none';
    el.style.width = `${next}px`;
    const room = el.clientWidth;
    el.style.width = was;
    void el.offsetWidth;
    el.style.transition = transition;
    return room + 1 < next;
  };

  // Size before first paint; follow late font loads and later value changes.
  useIsoLayoutEffect(() => {
    setWidth(target());
    const el = measure.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const next = target();
      if (next === undefined) return;
      setTight(short(next));
      clearTimeout(shrinkTimer.current);
      setWidth((cur) => {
        if (cur === undefined || next >= cur) return next; // growing: the surface moves first
        shrinkTimer.current = window.setTimeout(() => setWidth(next), readMs(root.current, '--mu-swap-shrink-delay', 83));
        return cur; // shrinking: wait until the old words have mostly left
      });
    });
    ro.observe(el);
    return () => { ro.disconnect(); clearTimeout(shrinkTimer.current); };
  }, []);

  return (
    <span ref={root} className={`${TEXT}${snap ? ' transition-none!' : ''}${className ? ` ${className}` : ''}`} style={{ width }}>
      {layers.map((l) => (
        <span key={l.id} className={(layers.length > 1 || snap) && !tight ? WORDS : `${WORDS} ${YIELDS}`} data-state={l.state} aria-hidden={l.state === 'out' || undefined}>
          {l.node}
        </span>
      ))}
      <span ref={measure} className={MEASURE} aria-hidden="true">{value}</span>
    </span>
  );
}

export interface SwapIconProps {
  /** Identifies the icon; changing it plays the swap. */
  swapKey: string;
  /** The icon for the current key. */
  children: React.ReactNode;
  className?: string;
}

/** Swaps one icon for another in the same slot, turning on the same drum as its label. */
export function SwapIcon({ swapKey, children, className }: SwapIconProps) {
  const root = React.useRef<HTMLSpanElement>(null);
  const layers = useSwapLayers(swapKey, children, root);
  return (
    <span ref={root} className={className ? `${ICON} ${className}` : ICON}>
      {layers.map((l) => (
        <span key={l.id} className={LAYER} data-state={l.state} aria-hidden={l.state === 'out' || undefined}>
          {l.node}
        </span>
      ))}
    </span>
  );
}
