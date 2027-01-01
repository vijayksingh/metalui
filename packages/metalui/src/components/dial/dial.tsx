'use client';

import * as React from 'react';
import { SPRINGS } from '../../motion/springs.generated';
import { motionReduced } from '../../motion/reduced';
import { finite, listed, tidy, within } from '../../text/values';

/* ─────────────────────────────────────────────────────────
 * DIAL, a rotary knob: a knurled disc in a slim groove, for a value you turn
 *
 * One track of one length carries a curl: 0 is a straight bar (a slider), 1 a ring of `sweep`
 * degrees with its gap at six o'clock: min at seven, max at five, as on any rotary control.
 * Walking the track from min to max turns clockwise, so turning anticlockwise lowers the value.
 *
 *   rest      the groove (a hairline edge under the track colour) with the fill from min to the
 *             value, marks across it, ticks on the bezel outside it; in the middle the knob, a
 *             knurled disc whose knurl and indicator dot point at the value
 *   press     on the groove the value lands there; on the disc you take hold of it where it is
 *   drag      the value turns as far as the pointer does, a step at a time. Past an end it waits there
 *             until the pointer has come back the same way, so it never jumps across the gap. In the
 *             very middle, where a pixel is a quarter turn, it holds still. A bar follows the nearest point
 *   wheel     down turns back (anticlockwise), up turns on; one step a notch, or every 12 px of a trackpad
 *   keys      ← ↓ back, → ↑ on (shift: a large step), PageUp/PageDown large steps, Home, End
 *   curl      a new curl winds or unwinds the one track on the surface spring (no overshoot):
 *             length and curvature move together so marks and ticks ride along, the track slims
 *             into the groove, and the bar's knob travels to the centre and grows into the disc
 *             (unwinding, it shrinks back onto the bar). Tick labels show only while it is a bar.
 *             Taking over from a bar (`barLength`) it winds onto a reel instead (see shape()), and
 *             that ring runs anticlockwise: min at five, max at seven
 * Reduce Motion: the curl resolves without travel.
 * ───────────────────────────────────────────────────────── */

export interface DialProps {
  value: number;
  min: number;
  max: number;
  onValueChange: (value: number) => void;
  /** One key press or wheel notch, and what a drag lands on (default: a hundredth of the range). */
  step?: number;
  /** Shift + key, PageUp/PageDown (default: ten steps). */
  largeStep?: number;
  /** 0 a straight bar, 1 a ring. A change winds or unwinds on the surface spring. */
  curl: number;
  /** The curl to start from (default: curl). */
  initialCurl?: number;
  /** Called once a wind or unwind comes to rest, with the curl it rests at. */
  onCurlRest?: (curl: number) => void;
  /** The bar's length, from the first knob centre to the last (default: the ring's length). */
  barLength?: number;
  /** Moments along the track, as fractions: thin marks across it. */
  marks?: number[];
  /** Ticks outside the track, as fractions, with a label shown while it is a bar. */
  ticks?: { at: number; label?: React.ReactNode }[];
  'aria-label': string;
  'aria-valuetext'?: string;
  className?: string;
}

const ROOT = 'mu-dial relative touch-none select-none cursor-pointer';
const SVG = 'mu-dial-track absolute left-0 top-0 overflow-visible pointer-events-none';
const KNOB = 'mu-dial-knob absolute -translate-1/2 rounded-round recipe-slider-knob cursor-grab outline-none focus-visible:focus-ring transition-slider-knob pointer-hover:recipe-slider-knob-hover active:slider-knob-press active:recipe-slider-knob-press';
const DOT = 'mu-dial-dot absolute left-1/2 -translate-x-1/2 rounded-round pointer-events-none';
const LABEL = 'mu-dial-tick-label absolute -translate-x-1/2 pointer-events-none type-meta text-ink2 whitespace-nowrap';
const SAMPLES = 96;
const TURN = Math.PI * 2;
/** How far a trackpad scrolls for one step, and how long a pause makes the next scroll a new one. */
const WHEEL = { px: 12, pause: 200 };

/** A hand on the closed ring: where along the track it has turned to (outside 0–1 past an end), and where it is, from the
 *  middle. It `lands` when it pressed the track: the value is then wherever the pointer is. */
interface Hold { at: number; x: number; y: number; lands: boolean }

/** How near the middle the straight line from `a` to `b` comes. */
function clearance(a: { x: number; y: number }, b: { x: number; y: number }) {
  const dx = b.x - a.x, dy = b.y - a.y, far = dx * dx + dy * dy;
  const t = far ? within(-(a.x * dx + a.y * dy) / far, 0, 1) : 0;
  return Math.hypot(a.x + dx * t, a.y + dy * t);
}

/** Turns with the pointer. `lap` is a full turn in track lengths, `way` is 1 where the track runs clockwise. */
function turned(hold: Hold, to: { x: number; y: number }, way: number, lap: number) {
  const by = Math.atan2(to.y, to.x) - Math.atan2(hold.y, hold.x);
  const at = hold.at + (way * (by - TURN * Math.round(by / TURN)) * lap) / TURN;
  // However many turns past an end, one turn back is enough.
  return at < -lap ? at + lap : at > 1 + lap ? at - lap : at;
}

function cssPx(el: Element | null, name: string, fallback: number) {
  if (!el || typeof window === 'undefined') return fallback;
  const raw = getComputedStyle(el).getPropertyValue(name).trim();
  if (!raw) return fallback;
  const plain = Number(raw.replace(/(px|deg)$/, ''));
  if (Number.isFinite(plain)) return plain;
  // an unregistered custom property keeps its calc() as text: let layout resolve it
  const probe = document.createElement('span');
  probe.style.cssText = `position:absolute;visibility:hidden;width:var(${name})`;
  el.appendChild(probe);
  const width = probe.getBoundingClientRect().width;
  probe.remove();
  return width || fallback;
}

/** The track at a curl: points by fraction, in a box padded by the knob's radius.
 *  With no bar to take over from it bends evenly (the knob's clockwise ring). Taking over from a bar
 *  (`reel`) it winds onto a reel: the bar's near end meets a circle the size of the finished ring,
 *  curls up around it, and the rest follows it in, so what is left straight is always the far end;
 *  the reel turns as it fills so the gap settles at six. A bar coiling up over itself runs
 *  anticlockwise, so that ring reads min at five, max at seven. `below` keeps the bar's room under
 *  its line so the line holds still while the reel rises. */
function shape(curl: number, bar: number, ring: number, sweep: number, pad: number, reel: boolean, below = 0) {
  const length = bar + (ring - bar) * curl;
  const theta = sweep * curl;
  const R = ring / sweep;
  const k = reel ? (curl > 0 ? 1 / R : 0) : theta / length;
  const wound = length * curl;
  // even bend: the middle of the track sits level at twelve, the gap centred at six
  const turn = reel ? ((2 * Math.PI - sweep) / 2) * curl ** 3 : -theta / 2;
  const cos = Math.cos(turn), sin = Math.sin(turn);
  const spin = (x: number, y: number): [number, number] => [x * cos - y * sin, x * sin + y * cos];
  const raw = (u: number): [number, number] => {
    const d = u * length;
    if (reel) {
      // straight from the hinge, or back from it round the reel (centre at (0, -R))
      const [x, y] = d >= wound ? [d - wound, 0] : [-R * Math.sin((wound - d) / R), -R + R * Math.cos((wound - d) / R)];
      const [rx, ry] = spin(x, y + R);
      return [rx, ry - R];
    }
    if (k < 1e-6) return [d, 0];
    return spin(Math.sin(k * d) / k, (1 - Math.cos(k * d)) / k);
  };
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i <= SAMPLES; i++) {
    const [x, y] = raw(i / SAMPLES);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const ox = pad - minX, oy = pad - minY;
  const at = (u: number): [number, number] => { const [x, y] = raw(Math.min(1, Math.max(0, u))); return [x + ox, y + oy]; };
  const centre = k < 1e-6 ? null : reel ? ([ox, oy - R] as [number, number]) : ((): [number, number] => { const [x, y] = spin(0, 1 / k); return [x + ox, y + oy]; })();
  return { at, centre, radius: k < 1e-6 ? Infinity : 1 / k, width: maxX - minX + pad * 2, height: maxY - minY + pad * 2 + below, length };
}

function normalAt(at: (u: number) => [number, number], u: number): [number, number] {
  const e = 1 / (SAMPLES * 4);
  const [x0, y0] = at(u - e), [x1, y1] = at(u + e);
  const dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy) || 1;
  return [-dy / n, dx / n];
}

/** The curl, wound towards its target on the surface spring. */
function useCurl(target: number, initial: number, host: React.RefObject<HTMLDivElement | null>, onRest?: (curl: number) => void) {
  const [curl, setCurl] = React.useState(initial);
  const state = React.useRef({ x: initial, v: 0 });
  const rest = React.useRef(onRest);
  rest.current = onRest;
  React.useEffect(() => {
    if (motionReduced(host.current)) {
      state.current = { x: target, v: 0 };
      setCurl(target);
      rest.current?.(target);
      return;
    }
    const { stiffness, damping } = SPRINGS.surface;
    let frame = 0, last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const s = state.current;
      s.v += (-stiffness * (s.x - target) - damping * s.v) * dt;
      s.x = Math.min(1, Math.max(0, s.x + s.v * dt));
      if (Math.abs(s.x - target) < 0.001 && Math.abs(s.v) < 0.01) {
        state.current = { x: target, v: 0 };
        setCurl(target);
        rest.current?.(target);
        return;
      }
      setCurl(s.x);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, host]);
  return curl;
}

/** A slider wound into a ring: drag round it, wheel it, or use the slider keys. */
export function Dial({
  value: hostValue, min: hostMin, max: hostMax, onValueChange, step: hostStep, largeStep, curl: hostCurl, initialCurl, onCurlRest, barLength: hostBar,
  marks: hostMarks = [], ticks: hostTicks = [], className, ...aria
}: DialProps) {
  const ends = [finite(hostMin, 0), finite(hostMax, 100)];
  const min = Math.min(...ends), max = Math.max(...ends);
  const value = within(finite(hostValue, min), min, max);
  const step = finite(hostStep, 0) > 0 ? hostStep! : (max - min) / 100 || 1;
  const target = within(finite(hostCurl, 0), 0, 1);
  const barLength = hostBar === undefined ? undefined : Math.max(1, finite(hostBar, 1));
  const onTrack = (at: number) => at >= 0 && at <= 1;
  const marks = listed(hostMarks).filter(onTrack), ticks = listed(hostTicks).filter((t) => onTrack(t.at));
  const root = React.useRef<HTMLDivElement>(null);
  const curl = useCurl(target, within(finite(initialCurl, target), 0, 1), root, onCurlRest);
  const ring = cssPx(root.current, '--mu-r-dial-self-length', 200);
  const sweep = (cssPx(root.current, '--mu-r-dial-self-sweep', 300) * Math.PI) / 180;
  const bar = cssPx(root.current, '--mu-r-dial-self-track', 10);
  const groove = cssPx(root.current, '--mu-r-dial-self-groove', 6);
  const knob = cssPx(root.current, '--mu-r-dial-self-knob', 22);
  const discGap = cssPx(root.current, '--mu-r-dial-self-disc-gap', 5);
  const dot = cssPx(root.current, '--mu-r-dial-self-dot', 6);
  const dotInset = cssPx(root.current, '--mu-r-dial-self-dot-inset', 7);
  const tickOut = cssPx(root.current, '--mu-r-dial-self-tick-out', 3);
  const tickLen = cssPx(root.current, '--mu-r-dial-self-tick', 4);
  // how far the knob has become the disc: none while it is nearly a bar, all of it as the ring closes
  // (on a reel the knob stays the bar's knob while the bar travels, and grows as the ring closes)
  const reel = barLength != null;
  const e0 = Math.min(1, Math.max(0, reel ? (curl - 0.55) / 0.45 : (curl - 0.15) / 0.85));
  const disc = e0 * e0 * (3 - 2 * e0);
  const track = bar + (groove - bar) * disc;
  // the bar's line sits this far above the coil's foot; a host whose slot centres the bar on a
  // shorter row says so with --mu-scrubber-line (default: the scrubber's own centre)
  // resolved once per dial, before its first paint: it may need a layout probe, which must not run
  // every frame of a wind
  const [resolvedLine, setResolvedLine] = React.useState<number | null>(null);
  React.useLayoutEffect(() => {
    if (root.current) setResolvedLine(cssPx(root.current, '--mu-scrubber-line', cssPx(root.current, '--mu-scrubber-height', 50) / 2));
  }, []);
  const line = resolvedLine ?? 25;
  const below = reel ? Math.max(0, line - knob / 2) * (1 - disc) : 0;
  const g = shape(curl, barLength ?? ring, ring, sweep, knob / 2 + (track / 2 + tickOut + tickLen + 1 - knob / 2) * disc, reel, below);
  const span = Math.max(Number.EPSILON, max - min);
  const fraction = Math.min(1, Math.max(0, (value - min) / span));
  const last = React.useRef(fraction);
  last.current = fraction;
  // What the host was told last. Two moves can come before it has drawn the first.
  const told = React.useRef(hostValue);
  told.current = hostValue;
  const set = (v: number) => {
    const next = within(v, min, max);
    if (!Number.isFinite(next) || next === told.current) return;
    told.current = next;
    onValueChange(next);
  };
  // On a whole step. The ends are always reached, and a step as long as the range is no use to a drag.
  const land = (at: number) => {
    const steps = Math.round((at * span) / step);
    set(at <= 0 ? min : at >= 1 ? max : step < span && Number.isFinite(steps) ? tidy(min + steps * step) : min + at * span);
  };

  const points = Array.from({ length: SAMPLES + 1 }, (_, i) => g.at(i / SAMPLES));
  const d = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');
  const knobEl = React.useRef<HTMLSpanElement>(null);
  const svg = React.useRef<SVGSVGElement>(null);
  const hold = React.useRef<Hold | null>(null);
  const nearest = (x: number, y: number) => {
    let best = 0, bestD = Infinity;
    points.forEach(([ax, ay], i) => { const dd = (ax - x) ** 2 + (ay - y) ** 2; if (dd < bestD) { bestD = dd; best = i / SAMPLES; } });
    return best;
  };
  // A ring has a gap to keep out of once it has closed. Until then it is a bar on its way.
  const closed = curl >= 1 ? g.centre : null;
  const arc = sweep * curl, lap = TURN / arc, way = reel ? -1 : 1;
  const fromPointer = (e: React.PointerEvent, down = false) => {
    // On a canvas the dial may be scaled, turned or tilted. Its middle is where the box's is; the matrix says how it is
    // stretched and turned (in perspective the matrix has the place wrong).
    const r = root.current!.getBoundingClientRect(), m = svg.current?.getScreenCTM?.();
    const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
    const area = m ? m.a * m.d - m.b * m.c : 0;
    const px = g.width / 2 + (m && area ? (m.d * dx - m.c * dy) / area : dx), py = g.height / 2 + (m && area ? (m.a * dy - m.b * dx) / area : dy);
    if (!closed) {
      hold.current = null;
      const at = nearest(px, py), was = last.current;
      // Nearly wound, the ends are close together: a drag past one stays there.
      land(!down && curl > 0 && Math.abs(at - was) > 0.5 ? Math.round(was) : at);
      return;
    }
    const to = { x: px - closed[0], y: py - closed[1] }, out = Math.hypot(to.x, to.y), middle = size / 6;
    // Where the pointer is along the track, a little outside 0–1 in the gap.
    const along = () => {
      const [sx, sy] = g.at(0), spare = (lap - 1) / 2;
      const at = (way * (Math.atan2(to.y, to.x) - Math.atan2(sy - closed[1], sx - closed[0]))) / arc + spare;
      return at - lap * Math.floor(at / lap) - spare;
    };
    const was = down ? null : hold.current;
    if (!was) {
      const lands = out > size / 2;
      hold.current = { at: lands ? along() : fraction, ...to, lands };
      if (lands) land(hold.current.at);
      return;
    }
    // In the very middle a pixel is a quarter turn, and a line through it goes neither way round. Nothing turns there, and
    // a hand that had landed picks up where it comes out.
    const at = out < middle ? was.at : clearance(was, to) < middle ? (was.lands ? along() : was.at) : turned(was, to, way, lap);
    hold.current = { ...was, ...to, at };
    if (at !== was.at) land(at);
  };

  const scrolled = React.useRef({ when: 0, px: 0 });
  const onWheel = React.useRef((_: WheelEvent) => {});
  onWheel.current = (e) => {
    e.preventDefault();
    const by = e.deltaY || e.deltaX, s = scrolled.current;
    if (!by) return;
    // A trackpad sends a pixel or two at a time: the first counts, then every 12 px do. A mouse sends whole notches of 120,
    // whatever the system makes of them in pixels.
    const notch = Math.abs((e as WheelEvent & { wheelDelta?: number }).wheelDelta ?? 0);
    const fresh = e.timeStamp - s.when > WHEEL.pause || e.deltaMode !== 0 || (notch > 0 && notch % 120 === 0);
    s.when = e.timeStamp;
    s.px = fresh ? 0 : s.px + by;
    if (!fresh && Math.abs(s.px) < WHEEL.px) return;
    s.px = 0;
    set(within(finite(told.current, min), min, max) - Math.sign(by) * step);
  };
  React.useEffect(() => {
    const el = root.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => onWheel.current(e);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const big = finite(largeStep, 0) > 0 ? largeStep! : step * 10;
    const by = e.shiftKey ? big : step;
    const moves: Record<string, () => number> = {
      ArrowLeft: () => value - by, ArrowDown: () => value - by, ArrowRight: () => value + by, ArrowUp: () => value + by,
      PageDown: () => value - big, PageUp: () => value + big, Home: () => min, End: () => max,
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    set(move());
  };

  const [px, py] = g.at(fraction);
  const [cx, cy] = g.centre ?? [px, py];
  const kx = px + (cx - px) * disc, ky = py + (cy - py) * disc;
  // the disc grows into its resting size and never past it (mid-wind the ring is looser than at rest)
  const rest = 2 * (ring / sweep - groove / 2 - discGap);
  const discSize = Number.isFinite(g.radius) ? Math.max(knob, Math.min(rest, 2 * (g.radius - track / 2 - discGap))) : knob;
  const size = knob + (discSize - knob) * disc;
  // the disc faces the value: its knurl and dot turn to the point on the groove
  const facing = g.centre ? (Math.atan2(py - cy, px - cx) * 180) / Math.PI + 90 : 0;
  const bar01 = Math.max(0, 1 - curl * 4);
  // ticks sit below a bar and outside a ring: a plain one bends over them, so they swap sides while faded out mid-wind,
  // and a reel winds up above them, so they are outside all the way
  const side = reel || curl < 0.5 ? 1 : -1;
  const tickFade = reel ? 1 : Math.abs(1 - curl * 2);

  return (
    <div
      ref={root}
      className={className ? `${ROOT} ${className}` : ROOT}
      style={{ width: g.width, height: g.height }}
      onPointerDown={(e) => { if (e.button !== 0) return; root.current?.setPointerCapture(e.pointerId); knobEl.current?.focus({ preventScroll: true, focusVisible: false } as FocusOptions); fromPointer(e, true); }}
      // The press has put the keyboard on the knob, without the ring: that is for who came by key. The browser would take it
      // off again for a press beside the knob.
      onMouseDown={(e) => { if (!knobEl.current?.contains(e.target as Node)) e.preventDefault(); }}
      onPointerMove={(e) => { if (root.current?.hasPointerCapture(e.pointerId)) fromPointer(e); }}
    >
      <svg ref={svg} className={SVG} width={g.width} height={g.height} aria-hidden>
        <path d={d} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={track + 1} style={{ stroke: 'var(--mu-r-dial-track-edge)' }} />
        <path d={d} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={track} style={{ stroke: 'var(--mu-r-dial-track-color)' }} />
        {fraction > 0 && <path d={d} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={track} pathLength={1} strokeDasharray={`${fraction} 2`} style={{ stroke: 'var(--mu-r-dial-fill-color)' }} />}
        {marks.map((m, i) => {
          const [x, y] = g.at(m), [nx, ny] = normalAt(g.at, m), h = track / 2 - 2;
          return <line key={`m${i}`} x1={x - nx * h} y1={y - ny * h} x2={x + nx * h} y2={y + ny * h} strokeWidth={2} strokeLinecap="round" style={{ stroke: 'var(--mu-r-dial-mark-color)' }} />;
        })}
        {ticks.map((t, i) => {
          const [x, y] = g.at(t.at), [nx, ny] = normalAt(g.at, t.at), o = track / 2 + tickOut;
          return <line key={`t${i}`} x1={x + nx * o * side} y1={y + ny * o * side} x2={x + nx * (o + tickLen) * side} y2={y + ny * (o + tickLen) * side} strokeWidth={1} opacity={tickFade} style={{ stroke: 'var(--mu-r-dial-tick-color)' }} />;
        })}
      </svg>
      {bar01 > 0 && ticks.map((t, i) => {
        if (!t.label) return null;
        const [x, y] = g.at(t.at);
        return <span key={`l${i}`} className={LABEL} style={{ left: x, top: y + track / 2 + tickOut + tickLen + 2, opacity: bar01 }}>{t.label}</span>;
      })}
      <span
        ref={knobEl}
        role="slider"
        tabIndex={0}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-orientation="horizontal"
        {...aria}
        className={KNOB}
        style={{ left: kx, top: ky, width: size, height: size, rotate: `${facing * disc}deg` }}
        onKeyDown={onKeyDown}
      >
        <span className={DOT} style={{ top: dotInset, width: dot, height: dot, opacity: disc, background: 'var(--mu-r-dial-fill-color)' }} />
      </span>
    </div>
  );
}
