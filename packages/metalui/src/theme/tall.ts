'use client';

import * as React from 'react';

/** Marks a layer `data-tall` while it holds more than its `max-height` can show. Its styles scroll it only then:
 * a box that scrolls cuts whatever passes its edge, such as a slider's bubble or a shadow.
 * Only what is in the layer's flow counts. What floats over it, like a list it opens, doesn't make it tall. */
export function useTall<T extends HTMLElement>(outer?: React.Ref<T>): React.RefCallback<T> {
  const stop = React.useRef<(() => void) | null>(null);
  return React.useCallback((node: T | null) => {
    stop.current?.();
    stop.current = node ? watch(node) : null;
    if (typeof outer === 'function') outer(node);
    else if (outer) (outer as React.MutableRefObject<T | null>).current = node;
  }, [outer]);
}

function watch(node: HTMLElement): () => void {
  if (typeof ResizeObserver === 'undefined') return () => {};
  const measure = () => node.toggleAttribute('data-tall', node.scrollHeight > node.clientHeight + 1 && end(node) > node.clientHeight + 1);
  const sizes = new ResizeObserver(measure);
  const follow = () => { sizes.disconnect(); sizes.observe(node); Array.from(node.children).forEach((kid) => sizes.observe(kid)); };
  const kids = new MutationObserver(() => { follow(); measure(); });
  follow();
  kids.observe(node, { childList: true });
  measure();
  return () => { sizes.disconnect(); kids.disconnect(); };
}

/** Where the last thing in the flow ends, in the layer's own box. Transforms don't change it, so it holds while the layer moves in. */
function end(node: HTMLElement): number {
  let last = 0;
  for (const kid of Array.from(node.childNodes)) {
    // Loose words have no box to ask, so the layer's own overflow decides.
    if (kid.nodeType === 3 && kid.textContent?.trim()) return Infinity;
    if (!(kid instanceof HTMLElement) || /absolute|fixed/.test(getComputedStyle(kid).position)) continue;
    const top = kid.offsetParent === node ? kid.offsetTop : kid.offsetTop - node.offsetTop - node.clientTop;
    last = Math.max(last, top + kid.offsetHeight);
  }
  return last + parseFloat(getComputedStyle(node).paddingBottom);
}
