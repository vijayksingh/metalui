'use client';

import * as React from 'react';
import { useIsoLayoutEffect } from '../motion/layout-effect';
import { useReducedMotion } from '../motion/reduced';

/** Carry an anchor's nearest explicit colorway across a DOM portal.
 * Copy the result onto the portal's positioner; never move a popup inside a clipped host.
 * Ancestor changes update open popups, while an absent override keeps normal CSS inheritance.
 */
export function usePortalColorway(anchor?: Element | null): string | undefined {
  const snapshot = React.useCallback(() => {
    if (typeof document === 'undefined') return undefined;
    return (anchor ?? document.documentElement).closest('[data-mu-colorway]')?.getAttribute('data-mu-colorway') ?? undefined;
  }, [anchor]);
  const subscribe = React.useCallback((notify: () => void) => {
    if (typeof document === 'undefined') return () => {};
    const observer = new MutationObserver(notify);
    for (let element: Element | null = anchor ?? document.documentElement; element; element = element.parentElement) {
      observer.observe(element, { attributes: true, attributeFilter: ['data-mu-colorway'] });
    }
    return () => observer.disconnect();
  }, [anchor]);
  return React.useSyncExternalStore(subscribe, snapshot, () => undefined);
}

/** The colorway and the motion switch of an anchor's place, for the positioner of what it opens. */
export function usePortalScope(anchor?: Element | null): { 'data-mu-colorway'?: string; 'data-mu-motion'?: 'reduce' } {
  const colorway = usePortalColorway(anchor);
  const reduced = useReducedMotion(anchor);
  return { 'data-mu-colorway': colorway, 'data-mu-motion': reduced ? 'reduce' : undefined };
}

/** The same for something mounted only while it's open (a tooltip, a preview card), so a page of closed ones watches nothing. */
export function usePortalScopeOf(trigger: React.RefObject<Element | null>) {
  const [anchor, setAnchor] = React.useState<Element | null>(null);
  useIsoLayoutEffect(() => setAnchor(trigger.current), [trigger]);
  return usePortalScope(anchor);
}
