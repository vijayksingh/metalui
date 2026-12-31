'use client';

import * as React from 'react';
import { useIsoLayoutEffect } from './layout-effect';
import { motionReduced } from './reduced';

/* ─────────────────────────────────────────────────────────
 * SLIDING INDICATOR STORYBOARD (selection A → B in a group)
 *
 *      0ms   the thumb leaves A and travels to B's box
 *            in a track with ends (segments, tabs, switch): part spring
 *              k170 c16, near 198ms, overshoots ~9% against the stop
 *            free travel (lists, navigation): settle spring k380 c36,
 *              near 214ms, no overshoot: nothing to bounce against
 *      0ms   A's label fades to ink2, B's to ink
 * First paint, resize and font load: the thumb is placed without motion.
 * Reduced motion: the thumb moves instantly; labels still recolor.
 * ───────────────────────────────────────────────────────── */

/* Selection glide (Transitions T3): the selection is a part that travels, on the part spring; free
 * travel has no stop to bounce against, so it settles. Reduce Motion: it moves at once. */
const INDICATOR = 'mu-indicator absolute top-0 left-0 z-0 pointer-events-none data-animate:indicator-glide data-animate:data-[spring=settle]:indicator-glide-settle data-animate:motion-reduce:transition-none';
const activeItem = '[aria-checked="true"],[aria-selected="true"],[aria-current="page"]';
const ariaState = ['aria-checked', 'aria-selected', 'aria-current'];

export interface SlidingIndicatorProps {
  /** Selects the active item inside the group. Defaults to ARIA checked/selected/current. */
  activeSelector?: string;
  /** The indicator's material and shape, e.g. "material-thumb rounded-pill". */
  className?: string;
  /**
   * "part" when the thumb rides a track with ends (switcher, tabs, switch): it may
   * overshoot against the stop. "settle" for free travel (lists, navigation).
   */
  spring?: 'part' | 'settle';
  /** The attributes that mark the active item. Defaults to the ARIA ones; a list highlight watches data-highlighted. */
  watch?: string[];
}

/**
 * A thumb that glides to the active item of its parent group: switcher
 * controls, tabs, navigation. Place it as the first child of a positioned
 * group; it follows ARIA state, so the items stay ordinary buttons or links.
 */
export function SlidingIndicator({ activeSelector = activeItem, className, spring = 'part', watch = ariaState }: SlidingIndicatorProps) {
  const self = React.useRef<HTMLSpanElement>(null);
  const [box, setBox] = React.useState<{ x: number; y: number; w: number; h: number; animate: boolean; shown: boolean } | null>(null);
  const watched = watch.join(' ');

  useIsoLayoutEffect(() => {
    const el = self.current?.parentElement;
    if (!el) return;
    const place = (animate: boolean) => {
      const active = el.querySelector<HTMLElement>(activeSelector);
      // With nothing active it hides where it was, so the next arrival starts in place, not from the corner.
      if (!active) return setBox((b) => (b ? { ...b, shown: false } : null));
      // offset* ignore transforms, so the measurement is stable mid-animation.
      let x = 0, y = 0, node: HTMLElement | null = active;
      while (node && node !== el) { x += node.offsetLeft; y += node.offsetTop; node = node.offsetParent as HTMLElement | null; }
      // In a track with more items than fit, the active one is brought into view.
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible') el.scrollTo({ left: x - (el.clientWidth - active.offsetWidth) / 2, behavior: animate && !motionReduced(el) ? 'smooth' : 'auto' });
      setBox((b) => ({ x, y, w: active.offsetWidth, h: active.offsetHeight, animate: animate && !!b?.shown, shown: true }));
    };
    place(false);
    const mo = new MutationObserver(() => place(true));
    // Items that come, go or change their words move the active one too; that isn't a choice, so the thumb is simply there.
    // A label that rolls changes many times in a frame: it's measured once, before the next one is drawn.
    let due = 0;
    const words = new MutationObserver(() => { due ||= requestAnimationFrame(() => { due = 0; place(false); }); });
    mo.observe(el, { subtree: true, attributes: true, attributeFilter: watched.split(' ') });
    words.observe(el, { subtree: true, childList: true, characterData: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => place(false)) : null;
    ro?.observe(el);
    return () => { mo.disconnect(); words.disconnect(); cancelAnimationFrame(due); ro?.disconnect(); };
  }, [activeSelector, watched]);

  return (
    <span
      ref={self}
      aria-hidden="true"
      className={className ? `${INDICATOR} ${className}` : INDICATOR}
      data-animate={box?.animate || undefined}
      data-spring={spring}
      style={box?.shown ? { width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px)` } : { visibility: 'hidden' }}
    />
  );
}
