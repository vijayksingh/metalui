import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, knock, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SKETCH · click = the rough sketch becomes the icon
 *
 *   object   a glass sketch card with a wobbly pencil square on it, a
 *            finished dark icon peeking behind, up and to the right
 *   driver   the sides of the sketch, pulling straight one after another.
 *            The outline closing true is what lets it fill in; filling in
 *            is the idea decided. Without the wobble it would be a square
 *            filling (the look-alike to avoid: Selection's radio dot)
 *
 * rest     the card, the rough square on it, the finished icon behind
 * hover    the wobbly lines ease toward straight, about to settle
 * press    the glass sharpens
 *
 * click
 *    0ms   each side pulls straight, a beat after the last
 *  then    the outline fills in solid, its corners rounded: a clean icon
 *  last    it pops once, decided
 *
 * selected  the clean icon on the card
 * press on selected  it pops again
 * unselect (lands on hover)  it goes back to the rough sketch
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  settle: OPEN, // hover: the lines easing toward straight
  straighten: OPEN, // each side pulling true
  fill: PRESS, // the fill coming in
  pop: OPEN, // the pop, as it is decided
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const CARD = box(2.4, 5, 16, 16.6, 1.6) // the glass sketch card
const FINISHED = box(11, 2.2, 11, 11, 2.6) // the finished icon, dark, behind
const SQ = { x0: 6.6, y0: 7.6, x1: 16.6, y1: 17.4, r: 2.4 } // the drawing: a rounded square once decided
const ROUGH = { bow: [1.3, -1.1, 1.2, -0.9], ends: [[-0.6, 0.5], [0.7, -0.4], [0.5, 0.7], [-0.5, -0.6]] as P[] } // each side's bow, and how far each corner overshoots, in the rough
const NEAR = 0.65 // hover: how much of the roughness is left
const POP = 0.1 // the pop
const PRESS_DEPTH = -0.1

const CORNERS: P[] = [[SQ.x0, SQ.y0], [SQ.x1, SQ.y0], [SQ.x1, SQ.y1], [SQ.x0, SQ.y1]]
/** the sketch: each side bowed by its roughness w[i]; corners overshoot by the roughness of the sides that meet there */
const sketchD = (w: number[]) => CORNERS.map((a, i) => {
  const b = CORNERS[(i + 1) % 4], k = w[i], [ox, oy] = ROUGH.ends[i]
  const s: P = [f(a[0] + ox * k), f(a[1] + oy * k)], e: P = [f(b[0] - oy * k * 0.6), f(b[1] + ox * k * 0.6)]
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len
  return `M${s[0]} ${s[1]}Q${f(mx + nx * ROUGH.bow[i] * k)} ${f(my + ny * ROUGH.bow[i] * k)} ${e[0]} ${e[1]}`
}).join('')
const FILL = box(SQ.x0, SQ.y0, SQ.x1 - SQ.x0, SQ.y1 - SQ.y0, SQ.r)
const CENTRE: P = [(SQ.x0 + SQ.x1) / 2, (SQ.y0 + SQ.y1) / 2]

function conceptsPage(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { w: [M(1), M(1), M(1), M(1)], fill: M(), pop: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timers: [] as number[] }
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const sketch = paths('sketch'), fill = paths('fill')
    const sketchG = root.querySelector<SVGGElement>('.fr-m-sketch'), fillG = root.querySelector<SVGGElement>('.fr-m-fill')
    const glass = glassOf(root)
    const paint = () => {
      const k = v.fill.get()
      for (const p of sketch) p.setAttribute('d', sketchD(v.w.map((x) => x.get())))
      if (sketchG) sketchG.style.opacity = String(f(1 - k))
      if (fillG) fillG.setAttribute('opacity', String(f(k)))
      const s = 1 + v.pop.get()
      for (const p of fill) p.setAttribute('transform', `translate(${CENTRE[0]} ${CENTRE[1]}) scale(${f(s)}) translate(${-CENTRE[0]} ${-CENTRE[1]})`)
      glass(v.depth.get())
    }
    for (const x of [...v.w, v.fill, v.pop, v.depth]) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const later = (ms: number, fn: () => void) => st.timers.push(window.setTimeout(fn, ms * opts.slow))
  const stop = () => { st.timers.forEach(clearTimeout); st.timers = [] }
  if (home(to)) {
    stop(); st.on = false
    v.w.forEach((x) => go(x, 1, HOME, 0, opts))
    for (const x of [v.fill, v.pop, v.depth]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { stop(); st.on = false; go(v.fill, 0, TIMING.fill, 0, opts); v.w.forEach((x) => go(x, NEAR, TIMING.settle, 0.3, opts)); return } // unselect: back to the rough sketch
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    v.w.forEach((x) => go(x, NEAR, TIMING.settle, 0.3, opts))
  }
  if (to === 'press') {
    if (st.on) { knock(v.pop, POP, 0, TIMING.pop, 0.5, opts); return } // it pops again
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.w.forEach((x) => x.jump(0)); v.fill.jump(1); return }
    v.w.forEach((x, i) => later(i * STAGGER, () => go(x, 0, TIMING.straighten, 0.3, opts))) // each side pulls straight
    const last = v.w[3]
    later(3 * STAGGER, () => {
      const done = last.on('animationComplete', () => { // true: it fills in, and pops
        done()
        if (!st.on) return
        go(v.fill, 1, TIMING.fill, 0, opts)
        knock(v.pop, POP, 0, TIMING.pop, 0.5, opts)
      })
    })
  }
}

const CONCEPTS: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: conceptsPage,
}

export const icon: Icon = {
  drawing: {
    back: [FINISHED],
    glass: CARD,
    marks: [
      { d: sketchD([1, 1, 1, 1]), w: 0.6, cls: 'sketch' },
      { d: FILL, cls: 'fill', hidden: true },
    ],
  },
  act: CONCEPTS,
}
