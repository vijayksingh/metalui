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

/* Elements that are part of a sentence: they stay in its line, with its spaces. */
const SPOKEN = new Set<unknown>(['strong', 'b', 'em', 'code', 'mark', 'small', 'sub', 'sup', 's', 'abbr', 'time', 'q', 'cite', 'var']);

/** What `<>…</>` makes: a group with no element of its own. */
const GROUP = (<></>).type;

/** The children one by one, with the ones a bare group holds in its place. */
function each(children: React.ReactNode): React.ReactNode[] {
  return React.Children.toArray(children).flatMap((child) => {
    if (!React.isValidElement<{ children?: React.ReactNode }>(child) || child.type !== GROUP) return [child];
    return each(child.props.children).map((inner) => (React.isValidElement(inner) ? React.cloneElement(inner, { key: `${child.key}${inner.key}` }) : inner));
  });
}

function dress(children: React.ReactNode, className: string): React.ReactNode {
  const out: React.ReactNode[] = [];
  let run: React.ReactNode[] = [];
  const close = () => {
    if (run.length > 0) out.push(<span key={`words-${out.length}`} className={className}>{run}</span>);
    run = [];
  };
  each(children).forEach((child) => {
    if (typeof child === 'string' || typeof child === 'number' || (React.isValidElement(child) && SPOKEN.has(child.type))) { run.push(child); return; }
    close();
    out.push(child);
  });
  close();
  return out;
}
