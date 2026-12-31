'use client';

import * as React from 'react';
import { useIsoLayoutEffect } from './layout-effect';
import { motionReduced } from './reduced';

/* ─────────────────────────────────────────────────────────
 * SLIDING INDICATOR STORYBOARD (selection A → B in a group)
 *
 *      0ms   the thumb leaves A and travels to B's box
 *            on the chrome spring k640 c51, near 187ms, no overshoot:
 *            a bounce grows with the distance, and a far jump ran past
 *            the end of its track
 *      0ms   A's label fades to ink2, B's to ink
 * First paint, resize and font load: the thumb is placed without motion.
 * Reduced motion: the thumb moves instantly; labels still recolor.
 * ───────────────────────────────────────────────────────── */

/* Selection glide (Transitions T3): the selection travels fast and lands exactly. It is chosen
 * many times a day, so it never trails the pointer. Reduce Motion: it moves at once. */
const INDICATOR = 'mu-indicator absolute top-0 left-0 z-0 pointer-events-none data-animate:indicator-glide data-animate:motion-reduce:transition-none';
const activeItem = '[aria-checked="true"],[aria-selected="true"],[aria-current="page"]';
const ariaState = ['aria-checked', 'aria-selected', 'aria-current'];

export interface SlidingIndicatorProps {
  /** Selects the active item inside the group. Defaults to ARIA checked/selected/current. */
  activeSelector?: string;
  /** The indicator's material and shape, e.g. "material-thumb rounded-pill". */
  className?: string;
  /** @deprecated Every selection travels the same way now. This does nothing. */
  spring?: 'part' | 'settle';
  /** The attributes that mark the active item. Defaults to the ARIA ones; a list highlight watches data-highlighted. */
  watch?: string[];
}

/**
 * A thumb that glides to the active item of its parent group: switcher
 * controls, tabs, navigation. Place it as the first child of a positioned
 * group; it follows ARIA state, so the items stay ordinary buttons or links.
 */
export function SlidingIndicator({ activeSelector = activeItem, className, watch = ariaState }: SlidingIndicatorProps) {
  const self = React.useRef<HTMLSpanElement>(null);
  const [box, setBox] = React.useState<{ x: number; y: number; w: number; h: number; animate: boolean; shown: boolean } | null>(null);
  const watched = watch.join(' ');

  useIsoLayoutEffect(() => {
    const el = self.current?.parentElement;
    if (!el) return;
    const place = (animate: boolean, now = false) => {
      const active = el.querySelector<HTMLElement>(activeSelector);
      // With nothing active it hides where it was, so the next arrival starts in place, not from the corner.
      if (!active) return setBox((b) => (b ? { ...b, shown: false } : null));
      // offset* ignore transforms, so the measurement is stable mid-animation.
      let x = 0, y = 0, node: HTMLElement | null = active;
      while (node && node !== el) { x += node.offsetLeft; y += node.offsetTop; node = node.offsetParent as HTMLElement | null; }
      // In a track with more items than fit, the active one is brought into view.
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible') el.scrollTo({ left: x - (el.clientWidth - active.offsetWidth) / 2, behavior: animate && !motionReduced(el) ? 'smooth' : 'auto' });
      const thumb = self.current;
      if (now && thumb) {
        // The group is changing size this frame. A render would come one frame late, and the thumb would stick out of it.
        thumb.removeAttribute('data-animate');
        thumb.style.width = `${active.offsetWidth}px`; thumb.style.height = `${active.offsetHeight}px`; thumb.style.transform = `translate(${x}px, ${y}px)`;
      }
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
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => place(false, true)) : null;
    ro?.observe(el);
    return () => { mo.disconnect(); words.disconnect(); cancelAnimationFrame(due); ro?.disconnect(); };
  }, [activeSelector, watched]);

  return (
    <span
      ref={self}
      aria-hidden="true"
      className={className ? `${INDICATOR} ${className}` : INDICATOR}
      data-animate={box?.animate || undefined}
      style={box?.shown ? { width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px)` } : { visibility: 'hidden' }}
    />
  );
}
