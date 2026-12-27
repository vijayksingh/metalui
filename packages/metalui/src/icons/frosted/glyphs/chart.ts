import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, knock, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * CHART · click = the chart builds to the claim
 *
 *   object   a glass chart card with ink axes, two ink bars and a dashed claim
 *            line; the last bar stands dark behind its right edge, half out
 *   driver   the bars' growth, only. The last bar crossing the dashed line
 *            is what lights it; the bar coming to rest above it is what
 *            the pale dot lands on. Without the line being crossed it would
 *            be a bar chart animating in (the look-alike to avoid: any
 *            analytics icon)
 *
 * rest     the card, the dashed claim line across it and past it, three
 *          bars below the line, the last one peeking out at the right
 * hover    the bars stir up a little, one after another
 * press    the card is pressed flat and sharpens
 *
 * click
 *    0ms   the bars grow, a beat apart, each on a spring
 *  cross   the last breaks up through the dashed line and out above the
 *          card's top; the line lights where it is crossed
 *  peak    a pale dot drops onto its top: the claim is shown
 *
 * selected  the bars tall, the dot on the last
 * press on selected  the card gives; nothing else changes
 * unselect (lands on hover)  the dot drops off, the bars sink back
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  grow: OPEN, // each bar growing, on a spring with a little bounce
  stir: OPEN, // hover: the bars stirring up
  flash: OPEN, // the claim line lighting where it is crossed, and fading
  dot: PRESS, // the dot dropping onto the peak
}

const f = (n: number) => +n.toFixed(3)
const CARD = { x: 2.4, y: 4.8, w: 14, h: 15.4, r: 1.8 } // the glass chart card
const BARS = { x: [6, 10, 14.2], w: [2.8, 2.8, 4.6], r: 0.7, foot: 17.4 } // the dark bars behind it: the last stands at its right edge, half out
const REST = [4.4, 6.8, 7.4] // their heights at rest: all below the claim
const STIR = 0.9 // hover: how far each stirs up
const TALL = [6.4, 8.4, 13.8] // after the click: the last breaks through the claim and out above the card
const CLAIM = { y: 8.4, from: 4.4, to: 21.4, w: 0.6, dash: 0.9 } // the dashed claim line, across the card and past it over the last bar
const AXES = { d: 'M4.6 7V18.2H15.4', w: 0.7 }
const DOT = { r: 1.1, gap: 0.3, drop: 3 } // the pale dot on the peak: its size, its gap above the bar, and how far it drops from
const PRESS_DEPTH = -0.1

const barD = (i: number, h: number) => box(BARS.x[i], f(BARS.foot - h), BARS.w[i], f(Math.max(0.6, h)), BARS.r)
const flashD = `M${BARS.x[2] - 0.4} ${CLAIM.y}H${BARS.x[2] + BARS.w[2] + 0.4}` // the stretch of the claim line the last bar crosses

function evidence(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { h: REST.map((x) => M(x)), flash: M(), dot: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, crossed: false, timers: [] as number[] }
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const dot = paths('dot')
    const dotG = root.querySelector<SVGGElement>('.fr-m-dot'), flashG = root.querySelector<SVGGElement>('.fr-m-flash')
    const bars = v.h.map((_, i) => i < 2 ? paths(`bar${i}`) : [...root.querySelectorAll<SVGPathElement>(`.fr-b-bar${i}`)])
    const glass = glassOf(root)
    const paint = () => {
      bars.forEach((els, i) => { for (const x of els) x.setAttribute('d', barD(i, v.h[i].get())) })
      const d = v.dot.get(), top = BARS.foot - v.h[2].get()
      for (const p of dot) p.setAttribute('d', circle(f(BARS.x[2] + BARS.w[2] / 2), f(top - DOT.r - DOT.gap - (1 - d) * DOT.drop), DOT.r))
      if (dotG) dotG.setAttribute('opacity', String(Math.min(1, d * 2)))
      if (flashG) flashG.setAttribute('opacity', String(v.flash.get()))
      glass(v.depth.get())
    }
    for (const x of [...v.h, v.flash, v.dot, v.depth]) x.on('change', paint)
    // the last bar crosses the claim line: the line lights there
    v.h[2].on('change', (h) => {
      if (!st.on || st.crossed || BARS.foot - h > CLAIM.y) return
      st.crossed = true
      knock(v.flash, 1, 0, TIMING.flash, 0, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const later = (ms: number, fn: () => void) => st.timers.push(window.setTimeout(fn, ms * opts.slow))
  const stop = () => { st.timers.forEach(clearTimeout); st.timers = [] }
  const each = (to: number[], t: typeof OPEN, bounce: number) => v.h.forEach((x, i) => later(i * STAGGER, () => go(x, to[i], t, bounce, opts)))
  if (home(to)) {
    stop(); st.on = false
    v.h.forEach((x, i) => go(x, REST[i], HOME, 0, opts))
    for (const x of [v.flash, v.dot, v.depth]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the dot drops off, the bars sink back
      stop(); st.on = false
      go(v.dot, 0, PRESS, 0, opts)
      later(STAGGER, () => each(REST.map((x) => x + STIR), TIMING.grow, 0.2))
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    stop()
    each(REST.map((x) => x + STIR), TIMING.stir, 0.4)
  }
  if (to === 'press') {
    if (st.on) { knock(v.depth, PRESS_DEPTH, 0, PRESS, 0.5, opts); return } // built, the card only gives
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true; st.crossed = false
    stop()
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.h.forEach((x, i) => x.jump(TALL[i])); v.dot.jump(1); return }
    each(TALL, TIMING.grow, 0.35) // the bars grow, a beat apart
    later(STAGGER * 2, () => { // once the last has come to rest above the claim, the dot drops onto it
      const done = v.h[2].on('animationComplete', () => { done(); if (st.on) go(v.dot, 1, TIMING.dot, 0.4, opts) })
    })
  }
}

const EVIDENCE: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: evidence,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: barD(2, REST[2]), cls: 'bar2' }],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      AXES,
      ...[0, 1].map((i) => ({ d: barD(i, REST[i]), cls: `bar${i}` })), // the first two bars, in ink on the card: behind it the frost blurred them away
      { d: `M${CLAIM.from} ${CLAIM.y}H${CLAIM.to}`, w: CLAIM.w, dash: CLAIM.dash, free: true },
      { d: flashD, w: 0.9, cls: 'flash', light: true, free: true, hidden: true },
      { d: circle(BARS.x[2] + BARS.w[2] / 2, BARS.foot - TALL[2] - DOT.r - DOT.gap, DOT.r), cls: 'dot', light: true, free: true, hidden: true },
    ],
  },
  act: EVIDENCE,
}
