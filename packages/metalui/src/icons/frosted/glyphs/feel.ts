import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { tweenOf } from '../time'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * INTERACTION FEEL · click = poke the jelly
 *
 *   object   a glass jelly with a cherry on top, on a dark plate
 *   driver   the finger, only. Its push stores the squash; letting go
 *            springs the jelly up tall; that rebound is what flicks the
 *            cherry off, and the cherry landing is what the plate answers.
 *            Without the cherry it would be a button squashing (the
 *            look-alike to avoid: a keycap that "just shakes")
 *
 * rest     the jelly on its plate, the cherry on top
 * hover    a pale fingertip comes down over the jelly
 * press    the finger pushes in: the top dents, the cherry sinks with it
 *
 * click
 *    0ms   the finger lets go and lifts away; the jelly springs up tall
 *  peak    at the top of the rebound the cherry is flicked off: it flips
 *          over and falls beside the plate
 *  then    the jelly wobbles side to side and settles; the plate rattles
 *          when the jelly lands and again, smaller, when the cherry does
 *
 * selected  the jelly still, the cherry on the table beside the plate
 * press on selected  the jelly gives a little wobble; the cherry stays put
 * unselect (lands on hover)  the cherry hops back on top; the jelly squashes
 *          a little under it
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  finger: OPEN, // the fingertip coming down, or lifting away
  spring: TURN, // the jelly springing back from the push, and its wobble
  fly: TURN, // the cherry's flight, off the top and down beside the plate
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const PLATE = { cx: 10.8, cy: 19.4, rx: 8.4, ry: 2.6 } // the dark plate, a little left so the cherry has table to land on
const JELLY = { cx: 10.8, base: 19.2, half: 7.4, top: 7.6, topHalf: 4.8, corner: 2.2 } // the mould: wide at the foot, domed at the top
const CHERRY = { r: 1.5, sit: 1.3, aside: 1.4 } // the cherry: its radius, how far it sits above the top, how far right of the middle
const LANDING: P = [20.4, 21] // where the cherry ends up: on the table, right of the plate (ink on the dark plate would vanish)
const FINGER = { x: 8.6, w: 3, h: 8, above: 0.6 } // the fingertip, coming down left of the cherry
const PUSH = 2.4 // press: how far the finger dents the top
const TALL = -0.7 // the rebound past rest that flicks the cherry off
const WOBBLE = 22 // the side-to-side the rebound starts, in units a second
const RATTLE = 0.45 // the plate's jolt when the jelly lands
const LAND_RATTLE = 0.25 // and when the cherry does
const FLIPS = 300 // degrees the cherry turns in flight
const ARC = 7 // how high the arc rises over the straight line from the top to the table: high enough to clear the jelly's shoulder (4 slid it down the jelly's face)
const PRESS_DEPTH = -0.1

/** the jelly: its top dented by squash (negative: stretched tall) and pushed sideways by lean */
const jellyD = (lean: number, squash: number) => {
  const { cx, base, half, corner } = JELLY
  const top = JELLY.top + squash, th = JELLY.topHalf + squash * 0.4, c = cx + lean
  const l = c - th, r = c + th
  return `M${f(cx - half)} ${base}L${f(l)} ${f(top + corner)}Q${f(l)} ${f(top)} ${f(l + corner)} ${f(top)}L${f(r - corner)} ${f(top)}Q${f(r)} ${f(top)} ${f(r)} ${f(top + corner)}L${f(cx + half)} ${base}Q${cx} ${base + 1.2} ${f(cx - half)} ${base}Z`
}
/** the mould's three ridges, from the top down to the foot, bent with the jelly */
const ridgesD = (lean: number, squash: number) => {
  const { cx, base, half } = JELLY
  const top = JELLY.top + squash, th = JELLY.topHalf + squash * 0.4, c = cx + lean
  return [-0.5, 0, 0.5].map((k) => {
    const x0 = c + k * th * 1.2, x1 = cx + k * half * 1.1
    return `M${f(x0)} ${f(top + 1.6)}Q${f((x0 + x1) / 2 + lean * 0.15)} ${f((top + base) / 2)} ${f(x1)} ${f(base - 1.4)}`
  }).join('')
}
/** where the cherry sits on the jelly's top */
const perch = (lean: number, squash: number): P => [f(JELLY.cx + lean + CHERRY.aside), f(JELLY.top + squash - CHERRY.sit)]
/** the cherry and its stem at p, turned by deg */
const cherryD = ([x, y]: P, deg: number) => {
  const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t)
  const q = (dx: number, dy: number) => `${f(x + dx * c - dy * s)} ${f(y + dx * s + dy * c)}`
  const r = CHERRY.r
  return {
    fruit: `M${q(-r, 0)}A${r} ${r} 0 1 0 ${q(r, 0)}A${r} ${r} 0 1 0 ${q(-r, 0)}Z`,
    stem: `M${q(0, -r * 0.8)}Q${q(0.3, -r - 1)} ${q(1.5, -r - 1.7)}`,
  }
}
const fingerD = (tip: number) => {
  const { x, w, h } = FINGER, r = w / 2
  return `M${x - r} ${f(tip - h)}V${f(tip - r)}A${r} ${r} 0 0 0 ${x + r} ${f(tip - r)}V${f(tip - h)}Z`
}
const plateD = (dy: number) => {
  const { cx, cy, rx, ry } = PLATE, y = f(cy + dy)
  return `M${cx - rx} ${y}A${rx} ${ry} 0 1 0 ${cx + rx} ${y}A${rx} ${ry} 0 1 0 ${cx - rx} ${y}Z`
}
const UP = -9 // the finger's tip, out of sight above the tile
const OVER = JELLY.top - FINGER.above // hover: the tip just above the top

function feel(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { lean: M(), squash: M(), tip: M(UP), touch: M(), fly: M(), plate: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, armed: false }
    const outline = outlineOf(root, jellyD(0, 0))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const ridges = paths('ridges'), fruit = paths('fruit'), stem = paths('stem'), finger = paths('finger')
    const fingerG = root.querySelector<SVGGElement>('.fr-m-finger')
    const plate = root.querySelectorAll<SVGPathElement>('.fr-b-plate')
    const glass = glassOf(root)
    const paint = () => {
      const l = v.lean.get(), s = v.squash.get(), k = v.fly.get()
      outline(jellyD(l, s))
      for (const p of ridges) p.setAttribute('d', ridgesD(l, s))
      // the cherry: on its perch, in flight, or on the table
      const from = perch(l, s)
      const across = 1 - (1 - k) ** 2 // it is flicked sideways fast, then falls: most of the sideways travel comes first
      const at: P = [f(from[0] + (LANDING[0] - from[0]) * across), f(from[1] + (LANDING[1] - from[1]) * k - ARC * 4 * k * (1 - k))]
      const c = cherryD(at, FLIPS * k)
      for (const p of fruit) p.setAttribute('d', c.fruit)
      for (const p of stem) p.setAttribute('d', c.stem)
      const shown = v.touch.get() > 0.01
      for (const p of finger) p.setAttribute('d', shown ? fingerD(v.tip.get()) : '') // away, it draws nothing: an invisible finger above the tile would still catch the clicks meant for the icon above
      if (fingerG) fingerG.setAttribute('opacity', String(v.touch.get()))
      for (const p of plate) p.setAttribute('d', plateD(v.plate.get()))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the rebound peaks: the cherry is flicked off
    v.squash.on('change', (s) => {
      if (!st.armed || s > TALL) return
      st.armed = false
      const { duration } = tweenOf(TIMING.fly)
      const flight = animate(v.fly, 1, { duration: duration * opts.slow, ease: 'linear' })
      flight.then(() => { if (st.on) knock(v.plate, LAND_RATTLE, 0, PRESS, 0.6, opts) }) // the cherry lands: the plate answers
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const fingerTo = (tip: number, shown: number, t = TIMING.finger) => { go(v.tip, tip, t, 0, opts); go(v.touch, shown, t, 0, opts) }
  if (home(to)) {
    st.on = false; st.armed = false
    fingerTo(UP, 0, HOME)
    for (const x of [v.lean, v.squash, v.fly, v.plate, v.depth]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the cherry hops back on top, and the jelly takes its weight
      st.on = false; st.armed = false
      const { duration } = tweenOf(TIMING.fly)
      if (o.now) { v.fly.jump(0); return }
      animate(v.fly, 0, { duration: duration * opts.slow, ease: 'linear' }).then(() => knock(v.squash, 0.6, 0, TIMING.spring, 0.6, opts))
      fingerTo(OVER, 1)
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: the finger stays pressed in
    fingerTo(OVER, 1)
  }
  if (to === 'press') {
    if (st.on) { knock(v.lean, 0.8, 0, TIMING.spring, 0.7, opts); knock(v.depth, PRESS_DEPTH, 0, PRESS, 0.5, opts); return } // the jelly gives a wobble; the cherry stays on the table
    go(v.squash, PUSH, PRESS, 0, opts); go(v.tip, OVER + PUSH + FINGER.above, PRESS, 0, opts); go(v.touch, 1, PRESS, 0, opts); go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    if (o.now) { v.fly.jump(1); v.squash.jump(0); v.lean.jump(0); v.tip.jump(UP); v.touch.jump(0); v.depth.jump(0); return }
    st.armed = true
    fingerTo(UP, 0)
    go(v.depth, 0, OPEN, 0.3, opts)
    go(v.squash, 0, TIMING.spring, 0.75, opts) // let go: it springs up past rest, tall, and back
    go(v.lean, 0, TIMING.spring, 0.8, opts, WOBBLE) // and wobbles side to side
    knock(v.plate, RATTLE, 0, PRESS, 0.6, opts)
  }
}

const FEEL: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: feel,
}

const c0 = cherryD(perch(0, 0), 0)
export const icon: Icon = {
  drawing: {
    back: [{ d: plateD(0), cls: 'plate' }],
    glass: jellyD(0, 0),
    marks: [
      { d: ridgesD(0, 0), w: 0.7, cls: 'ridges' },
      { d: c0.stem, w: 0.5, cls: 'stem', free: true },
      { d: c0.fruit, cls: 'fruit', free: true }, // ink, over the pale ground: on the dark plate it would vanish
      { d: '', cls: 'finger', light: true, free: true, hidden: true },
    ],
  },
  act: FEEL,
}
