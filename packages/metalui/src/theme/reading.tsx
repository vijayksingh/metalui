'use client';

import * as React from 'react';
import { DirectionProvider, useDirection } from '@base-ui/react/direction-provider';
import { useIsoLayoutEffect } from '../motion/layout-effect';

/* Which way a place reads, for the arrow keys.
 *
 * Base UI answers "left to right" until an app wraps itself in a DirectionProvider, also on a page with `dir="rtl"`. The
 * words and the layout already followed the page there, and the arrow keys went the wrong way. So each row of keys, and
 * each thing that opens, asks the page once it is on it. Nothing renders twice on a page that reads from left to right. */

export type Reading = 'ltr' | 'rtl';
type At<E extends Element> = E | null | React.RefObject<E | null>;

// One watcher for the page's own `dir`, however many ask.
const asking = new Set<() => void>();
let watcher: MutationObserver | undefined;
function whenThePageTurns(ask: () => void) {
  asking.add(ask);
  if (!watcher) {
    watcher = new MutationObserver(() => asking.forEach((one) => one()));
    for (const page of [document.documentElement, document.body]) watcher.observe(page, { attributes: true, attributeFilter: ['dir'] });
  }
  return () => {
    asking.delete(ask);
    if (asking.size) return;
    watcher?.disconnect();
    watcher = undefined;
  };
}

/** The reading direction where an element is. Until it is on the page, what a DirectionProvider says. */
export function useReading<E extends Element>(at: At<E>): Reading {
  const given = useDirection();
  const [here, setHere] = React.useState<Reading | null>(null);
  useIsoLayoutEffect(() => {
    const ask = () => {
      const element = at && 'current' in at ? at.current : at;
      if (!element) return;
      const reads = getComputedStyle(element).direction === 'rtl' ? 'rtl' : 'ltr';
      setHere((known) => (reads === (known ?? given) ? known : reads));
    };
    ask();
    return whenThePageTurns(ask);
  }, [at, given]);
  return here ?? given;
}

/** Tells the Base UI parts inside which way the place reads. `at` is an element there, or a ref to one. */
export function ReadsAs<E extends Element>({ at, children }: { at: At<E>; children: React.ReactNode }) {
  return <DirectionProvider direction={useReading(at)}>{children}</DirectionProvider>;
}

/** A ref of our own on an element whose host may have given one too. */
export function useOwnRef<E extends Element>(theirs: React.Ref<E> | undefined): [React.RefObject<E | null>, React.RefCallback<E>] {
  const ours = React.useRef<E | null>(null);
  const hold = React.useCallback((element: E | null) => {
    ours.current = element;
    if (typeof theirs === 'function') theirs(element);
    else if (theirs) (theirs as React.MutableRefObject<E | null>).current = element;
  }, [theirs]);
  return [ours, hold];
}
