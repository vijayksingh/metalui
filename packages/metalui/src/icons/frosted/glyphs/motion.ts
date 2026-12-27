import { animate } from 'motion'
import { tweenOf } from '../time'
import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, glassOf, go, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * MOTION · click = the motion draws its own curve
 *
 * An animation curve is what motion looks like when you plot it. Here
 * the ball's movement is what draws the curve: x is time, y is value,
 * so the ball's position over time IS the curve.
 *
 * rest     a frosted graph card (glass) with an ease curve on it and a
 *          ball at its start: reads as a motion-curve editor. A dark
 *          panel sits behind the glass, peeking out at the top and right
 * hover    the ball draws back a hair at the start (anticipation)
 * press    the ball squashes, loaded
 *
 * click
 *    0ms   the ball leaves slowly (ease-in), the old curve fades
 *    …     the curve draws itself behind the ball, point by point (the
 *          ball's position over time IS the curve: x is time, y is value)
 *  380ms   the ball overshoots the end; the curve's tail overshoots
 *          with it
 *  560ms   both settle: the ball at the end of a freshly drawn curve
 *
 * selected  the ball at the end, the curve drawn
 * press while selected  the ball gives; the curve holds
 * unselect  the ball slides back to the start along the curve
 * leave     one quick slide home
 * must not look like: Compare's split line; a bouncing ball
 *
 * One system: only the ball's progress `p` is driven. The ball's point
 * is valueAt(p) on the ease (with its overshoot), and the trail is the
 * same function sampled from 0 up to p, so the two can never disagree.
 * The card rests on the plain ease; the curve the ball draws carries the
 * overshoot it really made (k = 1), so the held result is a different
 * curve from the one it replaced. Unselected, k relaxes back to 0 as the
 * ball slides home, the ball still riding the same function.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  draw: TURN, // the click's draw, as a tween: x is time, so the plot runs on one clock (15 f, ~500 ms, plus the anticipation's way back)
  overshoot: 380, // ms: the ball passes the peak of the curve (where PEAK_U lands on the draw's ease; not a timer)
  settle: 560, // ms: the draw ends, the ball at the end of the curve (not a timer)
}

// the graph card (glass) and the panel behind it
const CARD = { x: 2.5, y: 6, w: 18.5, h: 15, r: 3.2 }
const PANEL = { x: 6, y: 2.5, w: 15.5, h: 13.5, r: 3 } // dark behind the card's upper right: peeks out above and at the right

/* the plot: x is time (0 → 1), y is the value (0 → 1, with the overshoot above 1) */
const S = { x: 6.2, y: 18 } // the curve's start: time 0, value 0
const E = { x: 18.4, y: 10.2 } // its end: time 1, value 1
const PEAK_U = 0.68 // the time the value peaks, past its end value (the overshoot)
const OVER = 0.18 // how far past the end value the drawn curve goes, as a part of the rise (1.4 grid units: under ~1.2 is invisible at 144 px)
const STROKE = 1.4 // the curve's weight
const SAMPLES = 48 // points along the whole curve
const BALL = 1.75 // the ball's radius

/* the poses */
const DRAW_BACK = -1.3 / (E.x - S.x) // hover: the ball draws back 1.3 units before the start, along the curve's flat start
const LOADED = 0.24 // press: the ball squashes along its travel, loaded
const GIVE = 0.14 // press while selected: the ball gives, less
const PRESSED = -0.15 // the card pressed down onto the panel
const LIFT = 0.12 // the card lifts off the panel as the ball runs, most mid-draw
const DRAW_EASE: [number, number, number, number] = [0.5, 0, 0.25, 1] // the draw's clock: leaves slowly, arrives softly

const smooth = (k: number) => k * k * (3 - 2 * k)
/** the card's plain ease: an ease-in-out steep enough in the middle to read as an S at 24 px (smoothstep read as a straight line) */
const plain = (u: number) => u * u * u * (u * (u * 6 - 15) + 10)
/** the overshooting ease: rises from 0, flat at the start (ease-in), past 1 at PEAK_U, and settles back onto 1, flat at the end */
const overshot = (u: number) => (u < PEAK_U ? (1 + OVER) * smooth(u / PEAK_U) : 1 + OVER - OVER * smooth((u - PEAK_U) / (1 - PEAK_U)))
/**
 * The value at time u. `k` is how much of the overshoot the curve holds: 0 is the plain ease the card shows at rest,
 * 1 is the curve the ball draws when it overshoots. The ball and its trail read the same k, so they always agree.
 */
const valueAt = (u: number, k: number) => {
  if (u <= 0) return 0
  if (u >= 1) return 1
  return plain(u) + (overshot(u) - plain(u)) * k
}
/** the point on the plot at time u. Before 0 the curve carries straight on back, flat, the way it leaves */
const pointAt = (u: number, k: number) => ({ x: S.x + u * (E.x - S.x), y: S.y - valueAt(Math.min(1, u), k) * (S.y - E.y) })
/** the way the curve heads at time u, in degrees: the ball squashes along it */
const headingAt = (u: number, k: number) => {
  const a = pointAt(Math.max(0, u) - 0.01, k), b = pointAt(Math.max(0, u) + 0.01, k)
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
}
/** the curve drawn from time 0 up to time `to` */
const curveTo = (to: number, k: number) => {
  const end = Math.min(1, Math.max(0, to))
  const pts: string[] = []
  const n = Math.max(1, Math.ceil(SAMPLES * end))
  for (let i = 0; i <= n; i++) {
    const p = pointAt((end * i) / n, k)
    pts.push(`${p.x.toFixed(3)} ${p.y.toFixed(3)}`)
  }
  return 'M' + pts.join('L')
}
const PLAIN = curveTo(1, 0)

function motion(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { p: M(), squash: M(), old: M(1), depth: M(), k: M() }
    const opts: Opts = { slow: o.slow, now: false }
    // drawing: the trail is drawn up to the ball; otherwise it is drawn to `reach`, the furthest the ball got
    const st = { selected: false, drawing: false, reach: 1 }
    const ball = [...root.querySelectorAll<SVGElement>('.fr-m-ball')]
    const trail = [...root.querySelectorAll<SVGPathElement>('.fr-m-trail')]
    const old = [...root.querySelectorAll<SVGElement>('.fr-m-old')]
    for (const el of ball) el.style.transformBox = 'view-box'
    const glass = glassOf(root)
    const paint = () => {
      const p = v.p.get(), q = v.squash.get()
      if (st.drawing) st.reach = Math.max(0, Math.min(1, p))
      const k = v.k.get(), pt = pointAt(p, k), a = headingAt(p, k)
      for (const el of trail) el.setAttribute('d', curveTo(st.reach, k))
      // drawing, the old curve fades on its own; afterwards it comes back only as the drawn curve relaxes onto it
      for (const el of old) el.style.opacity = String(st.drawing ? v.old.get() : (1 - k) ** 3)
      // the ball sits on the curve at p, squashed along the way the curve heads there
      for (const el of ball) el.style.transform = `translate(${pt.x}px,${pt.y}px) rotate(${a}deg) scale(${1 - q},${1 + q * 0.6}) rotate(${-a}deg) translate(${-S.x}px,${-S.y}px)`
      glass(v.depth.get() + LIFT * Math.sin(Math.PI * Math.min(1, Math.max(0, p))) * Number(st.drawing))
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts, paint }
  })
  const { v, st, opts, paint } = r
  opts.slow = o.slow
  opts.now = o.now
  // the result going away: the drawn curve relaxes its overshoot back into the plain ease, the ball riding it
  const undraw = (t = OPEN) => {
    st.drawing = false
    v.old.jump(1)
    go(v.k, 0, t, 0, o)
  }
  if (home(to)) {
    st.selected = false
    undraw(HOME)
    go(v.p, 0, HOME, 0, o); go(v.squash, 0, HOME, 0, o); go(v.depth, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.selected) {
      // unselect: the ball slides back to the start along the curve, which holds
      st.selected = false
      undraw()
      go(v.p, 0, OPEN, 0, o); go(v.squash, 0, OPEN, 0.3, o)
      return
    }
    go(v.p, DRAW_BACK, OPEN, 0.3, o)
    if (v.squash.get() < LOADED / 2) go(v.squash, 0, PRESS, 0.3, o) // the hover between a press and the click keeps it loaded
  }
  if (to === 'press') {
    go(v.depth, PRESSED, PRESS, 0, o)
    go(v.squash, st.selected ? GIVE : LOADED, PRESS, 0, o)
    if (!st.selected) go(v.p, DRAW_BACK, PRESS, 0, o)
  }
  if (to === 'on') {
    go(v.depth, 0, OPEN, 0.3, o)
    go(v.squash, 0, OPEN, 0.5, o) // released: the loaded ball springs back into shape as it leaves
    if (st.selected) return // already drawn (a press on the selected icon let go)
    st.selected = true
    if (o.now) { st.drawing = true; v.old.jump(0); v.k.jump(1); v.p.jump(1); paint(); return }
    // the old curve fades; the new one is drawn from nothing, up to the ball, as it goes
    st.drawing = true
    st.reach = 0
    v.k.jump(1) // the new curve is the motion as it really runs: with its overshoot (the ball is still before the start, so nothing jumps)
    go(v.old, 0, OPEN, 0, o)
    const t = tweenOf(TURN, DRAW_EASE)
    animate(v.p, 1, { ...t, duration: t.duration * o.slow })
  }
}

const MOTION: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: motion,
}

// motion: a frosted graph card with an ease curve and a ball at its start, a dark panel behind
export const icon: Icon = {
  drawing: {
    back: [box(PANEL.x, PANEL.y, PANEL.w, PANEL.h, PANEL.r)],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      // the old curve, which fades when the ball draws a new one, and the trail the ball draws
      { d: PLAIN, w: STROKE, cls: 'old' },
      { d: PLAIN, w: STROKE, cls: 'trail' },
      // the ball, drawn at the curve's start and moved along it
      { d: circle(S.x, S.y, BALL), cls: 'ball' },
    ],
  },
  act: MOTION,
}

void TIMING
