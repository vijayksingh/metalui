import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, hand, knock, outlineOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * DRAFTING · click = slide the set square, rule a line
 *
 *   object   a glass set square, a triangle with its cut-out, standing on a
 *            dark rule in front of a dark drawing board
 *   driver   the set square, slid by a hand. Its stopping is what lets the
 *            pencil run up its upright edge; the line left behind, when it
 *            slides on, is the drawing. Without the line it would be a
 *            triangle sliding (the look-alike to avoid: Play's triangle)
 *
 * rest     the set square at the left of the board, on its rule
 * hover    it nudges along the rule
 * press    it is held down: the glass sharpens
 *
 * click
 *    0ms   a hand slides it along the rule and it stops
 *  draw    a pencil runs up its upright edge, leaving a ruled line
 *  then    it slides on a little, showing the line it left
 *
 * selected  the line on the board, the set square past it
 * press on selected  the set square nudges
 * unselect (lands on hover)  the line fades; it slides back
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  slide: OPEN, // a slide along the rule, as a hand does it (hand() runs it 1.6 times longer)
  draw: OPEN, // the pencil running up the edge
  nudge: OPEN, // hover
}
const GRIP = { stick: 0.2, tug: 0.1, over: 0.02 } // a set square held flat: a catch, then a smooth slide

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const DESK = box(7.4, 3.2, 14.6, 15.8, 1.4) // the dark drawing sheet, behind and up to the right (larger, it outweighed the glass)
const RULE = box(2, 20.6, 20, 1.6, 0.8) // the dark rule the set square stands on and slides along
const SQUARE: P[] = [[2.4, 4.6], [2.4, 20.4], [16, 20.4]] // the set square, its right angle at the bottom left, its upright edge on the left: the hero, so large
const CUT: P[] = [[5.2, 12], [10.2, 17.4], [5.2, 17.4]] // its cut-out, wound the other way so it is a hole
const AT = { nudge: 0.8, stop: 3.4, past: 5.6 } // how far it slides: on hover, to where it stops to draw, and on past the line
const LINE = { x: SQUARE[0][0] + AT.stop, from: 20, to: 5.6, w: 0.5 } // the line the pencil leaves, up the upright edge where it stopped
const TIP = 0.6 // the pencil's point, in ink, at the head of the line
const PRESS_DEPTH = -0.1

const tri = (pts: P[], dx: number) => `M${pts.map(([x, y]) => `${f(x + dx)} ${y}`).join('L')}Z`
const squareD = (dx: number) => tri(SQUARE, dx) + tri(CUT, dx)
const lineD = `M${LINE.x} ${LINE.from}V${LINE.to}`

function drawings(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { dx: M(), draw: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timers: [] as number[] }
    const outline = outlineOf(root, squareD(0))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const line = paths('line'), tip = paths('tip')
    const lineG = root.querySelector<SVGGElement>('.fr-m-line'), tipG = root.querySelector<SVGGElement>('.fr-m-tip')
    for (const p of line) p.setAttribute('pathLength', '1')
    const glass = glassOf(root)
    const paint = () => {
      const k = v.draw.get()
      outline(squareD(v.dx.get()))
      if (lineG) lineG.setAttribute('opacity', k > 0.01 ? '1' : '0')
      for (const p of line) p.style.strokeDasharray = `${f(k)} 1`
      for (const p of tip) p.setAttribute('d', circle(LINE.x, f(LINE.from + (LINE.to - LINE.from) * k), TIP))
      if (tipG) tipG.setAttribute('opacity', k > 0.01 && k < 0.99 && st.on ? '1' : '0')
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const later = (ms: number, fn: () => void) => st.timers.push(window.setTimeout(fn, ms * opts.slow))
  const stop = () => { st.timers.forEach(clearTimeout); st.timers = [] }
  if (home(to)) {
    stop(); st.on = false
    for (const x of Object.values(v)) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { stop(); st.on = false; go(v.draw, 0, PRESS, 0, opts); go(v.dx, AT.nudge, TIMING.slide, 0.2, opts); return } // unselect: the line fades, it slides back
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    go(v.dx, AT.nudge, TIMING.nudge, 0.4, opts)
  }
  if (to === 'press') {
    if (st.on) { knock(v.dx, AT.past + 0.6, AT.past, OPEN, 0.5, opts); return } // it nudges
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.dx.jump(AT.past); v.draw.jump(1); return }
    hand(v.dx, AT.stop, TIMING.slide, opts, GRIP).then(() => { // it stops: the pencil runs up its edge
      if (!st.on) return
      go(v.draw, 1, TIMING.draw, 0, opts)
      const drawn = v.draw.on('animationComplete', () => { drawn(); later(STAGGER, () => { if (st.on) hand(v.dx, AT.past, TIMING.slide, opts, GRIP) }) }) // and it slides on, showing the line
    })
  }
}

const DRAWINGS: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: drawings,
}

export const icon: Icon = {
  drawing: {
    back: [DESK + RULE],
    glass: squareD(0),
    marks: [
      { d: lineD, w: 0.6, cls: 'line', free: true, hidden: true }, // in ink: it falls on the pale ground just left of the sheet
      { d: circle(LINE.x, LINE.from, TIP), cls: 'tip', free: true, hidden: true },
    ],
  },
  act: DRAWINGS,
}
