'use client';

import * as React from 'react';
import { Surface } from '../surface/surface';
import { Led } from '../led/led';
import { Label } from '../label/label';
import { NO_VALUE } from '../../text/values';

/* SIZE READOUT (the reference design's .readout): Surface(chrome, pill) › Led(live) + Label(readout)
 * with its × and · in Label(readout-dim). Chrome follows the colorway: a graphite-deep pill on
 * graphite, the brightest bone cap on bone, its figures in each colorway's readout ink.
 * A component, not a block: the Selection frame places one
 * under its object, and blocks never import blocks.
 *   ● 320 × 214     an object's size
 *   ● 3 · 540 × 180 a multi-selection
 *   ● COPIED · PNG 130 × 215   a copy, for 900 ms (the host times it)
 *   ● 100 %         any other short value
 *   ● 3 blocks      a value with a dimmed unit (the lasso's count) */

export interface SizeReadoutProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  width?: number;
  height?: number;
  /** Blocks in a multi-selection. */
  count?: number;
  /** A copy just happened, in this format: "PNG". */
  copied?: string | null;
  /** Any other short value in place of the size: "100 %". */
  value?: React.ReactNode;
  /** A dimmed word after the value: "blocks". */
  unit?: React.ReactNode;
  /** Hide the LED (a readout that is not live). */
  led?: boolean;
}

const READOUT = 'mu-readout inline-flex items-center gap-presence-readout-gap-inner h-presence-readout-height ps-presence-readout-pad-start pe-presence-readout-pad-end whitespace-nowrap transition-opacity ease-settle duration-settle';

// Each figure and mark is its own flex item, 6 apart, as the reference's text runs are.
const V = ({ children }: { children: React.ReactNode }) => <Label variant="readout">{children}</Label>;
const Mark = ({ children }: { children: React.ReactNode }) => (
  <Label as="i" variant="readout-dim" className="mu-readout-x">{children}</Label>
);

export const SizeReadout = React.forwardRef<HTMLSpanElement, SizeReadoutProps>(function SizeReadout(
  { width = 0, height = 0, count, copied, value, unit, led = true, className, ...props },
  ref,
) {
  const [w, h] = [width, height].map((n) => (Number.isFinite(n) ? Math.round(n) : NO_VALUE));
  return (
    // A size is read across, then down, in every script: turned round, 320 × 214 says something else.
    <Surface ref={ref} as="span" dir="ltr" material="chrome" radius="pill" className={className ? `${READOUT} max-w-full ${className}` : `${READOUT} max-w-full`} {...props}>
      {led && <Led kind="live" />}
      {value !== undefined ? <><V>{value}</V>{unit !== undefined && <Mark>{unit}</Mark>}</> : copied ? (
        <><V>COPIED</V><Mark>·</Mark><V>{copied} {w}</V><Mark>×</Mark><V>{h}</V></>
      ) : count && count > 1 ? (
        <><V>{count}</V><Mark>·</Mark><V>{w}</V><Mark>×</Mark><V>{h}</V></>
      ) : (
        <><V>{w}</V><Mark>×</Mark><V>{h}</V></>
      )}
    </Surface>
  );
});
