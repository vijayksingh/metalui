'use client';

import * as React from 'react';
import { finite } from '../../text/values';

/* SPARKLINE: a small series plot. A line with gaps where a day has no value, a dot per value, the
 * last one in the intent green, a dashed baseline at the average. Dots can act (focus their source).
 * Styled with the theme's utilities (the sparkline recipe). */

export interface SparklinePoint {
  value: number;
  /** A tooltip for the dot: "WED 24 SEP · 6.5". */
  title?: string;
  /** Called when the dot is clicked. */
  onSelect?: () => void;
}

export interface SparklineProps extends Omit<React.SVGAttributes<SVGSVGElement>, 'points'> {
  /** One entry per slot (a day); null leaves a gap. */
  points: (SparklinePoint | null)[];
  /** The drawing's own coordinate width and height (it scales to its box). */
  width?: number;
  height?: number;
  /** mini: the small plot of a pinned summary. */
  size?: 'regular' | 'mini';
}

const PLOT = {
  regular: 'mu-sparkline block w-full h-sparkline-height overflow-visible',
  mini: 'mu-sparkline block w-full h-sparkline-height-mini overflow-visible',
};
const BASE = 'mu-sparkline-base stroke-sparkline-base-color dash-sparkline-base-dash stroke-width-sparkline-base-width';
const LINE = 'mu-sparkline-line fill-none stroke-sparkline-line-color stroke-width-sparkline-line-width';
const BRIDGE = 'mu-sparkline-bridge fill-none stroke-sparkline-line-color dash-sparkline-base-dash stroke-width-sparkline-base-width';
const DOT = 'mu-sparkline-dot r-sparkline-dot-r fill-sparkline-dot-fill stroke-sparkline-dot-ring stroke-width-sparkline-dot-stroke cursor-pointer';
const LAST = 'mu-sparkline-dot r-sparkline-dot-r-last fill-sparkline-dot-last-fill stroke-sparkline-dot-last-ring stroke-width-sparkline-dot-stroke cursor-pointer';

/** Past this many points the dots run into each other: only the last one and the ones that do something are drawn. */
const MOST_DOTS = 120;

export function Sparkline({ points: given, width: askedWidth = 300, height, size = 'regular', className, ...props }: SparklineProps) {
  // A point with no number is a missing day, drawn as a gap.
  const points = (given ?? []).map((p) => (p && Number.isFinite(p.value) ? p : null));
  const side = (n: number | undefined, own: number) => (finite(n, 0) > 0 ? n! : own);
  const width = side(askedWidth, 300);
  const h = side(height, size === 'mini' ? 24 : 40);
  const vals = points.filter(Boolean).map((p) => p!.value);
  const cls = className ? `${PLOT[size]} ${className}` : PLOT[size];
  if (!vals.length) return <svg aria-hidden data-size={size} className={cls} viewBox={`0 0 ${width} ${h}`} {...props} />;
  let lo = vals.reduce((a, b) => Math.min(a, b));
  let hi = vals.reduce((a, b) => Math.max(a, b));
  if (hi - lo < 1e-6) {
    lo -= 1;
    hi += 1;
  }
  const pad = 4;
  const X = (i: number) => (points.length > 1 ? (i / (points.length - 1)) * width : width / 2);
  const Y = (v: number) => h - pad - ((v - lo) / (hi - lo)) * (h - pad * 2);
  let d = '';
  let pen = false;
  points.forEach((p, i) => {
    if (!p) return void (pen = false);
    d += `${pen ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p.value).toFixed(1)}`;
    pen = true;
  });
  // Missing days stay visible as a dashed bridge, so a sparse series still reads as one line.
  let bridge = '';
  let prev: [number, number] | null = null;
  let gap = false;
  points.forEach((p, i) => {
    if (!p) return void (gap = true);
    const at: [number, number] = [X(i), Y(p.value)];
    if (gap && prev) bridge += `M${prev[0].toFixed(1)} ${prev[1].toFixed(1)}L${at[0].toFixed(1)} ${at[1].toFixed(1)}`;
    prev = at;
    gap = false;
  });
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  const dots = points.map((p, i) => [p, i] as const).filter(([p]) => p) as [SparklinePoint, number][];
  const drawn = dots.length > MOST_DOTS ? dots.filter(([p], k) => p.onSelect || k === dots.length - 1) : dots;
  return (
    <svg data-size={size} className={cls} viewBox={`0 0 ${width} ${h}`} preserveAspectRatio="none" {...props}>
      <line className={BASE} x1="0" x2={width} y1={Y(avg).toFixed(1)} y2={Y(avg).toFixed(1)} />
      {bridge && <path className={BRIDGE} strokeLinecap="round" d={bridge} />}
      <path className={LINE} strokeLinecap="round" strokeLinejoin="round" d={d} />
      {drawn.map(([p, i], k) => (
        <circle
          key={i}
          className={k === drawn.length - 1 ? LAST : DOT}
          data-last={k === drawn.length - 1 ? '' : undefined}
          cx={X(i).toFixed(1)}
          cy={Y(p.value).toFixed(1)}
          role={p.onSelect ? 'button' : undefined}
          aria-label={p.onSelect ? p.title : undefined}
          tabIndex={p.onSelect ? 0 : undefined}
          onClick={p.onSelect}
          onKeyDown={p.onSelect && ((event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); p.onSelect!(); } })}
        >
          {p.title && <title>{p.title}</title>}
        </circle>
      ))}
    </svg>
  );
}
