import * as React from 'react';

/* ─────────────────────────────────────────────────────────
 * WORDS THAT YIELD
 *
 * A control never grows wider than what holds it. Its root takes `max-w-full`, and its words do one of two things:
 *   ONE_LINE   a label in a control stays on one line; what doesn't fit is cut with an ellipsis. Only the
 *              sides are clipped, so descenders and shadows stay whole
 *   WRAP       words to read (a title, a description, a hint) wrap, and a word longer than the line breaks
 * ───────────────────────────────────────────────────────── */

export const ONE_LINE = 'min-w-0 overflow-x-clip text-ellipsis whitespace-nowrap';
export const WRAP = 'min-w-0 wrap-anywhere';

/** A control's children with each run of plain text on one line. Icons, keys and other elements pass through. */
export const oneLine = (children: React.ReactNode) => dress(children, ONE_LINE);
/** The same for a row whose words may take more than one line. */
export const wrapWords = (children: React.ReactNode) => dress(children, WRAP);

function dress(children: React.ReactNode, className: string): React.ReactNode {
  const out: React.ReactNode[] = [];
  let run: React.ReactNode[] = [];
  const close = () => {
    if (run.length > 0) out.push(<span key={`words-${out.length}`} className={className}>{run}</span>);
    run = [];
  };
  React.Children.toArray(children).forEach((child) => {
    if (typeof child === 'string' || typeof child === 'number') { run.push(child); return; }
    close();
    out.push(child);
  });
  close();
  return out;
}
