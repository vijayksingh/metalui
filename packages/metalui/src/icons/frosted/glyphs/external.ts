import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, STAGGER, glassOf, go, knock, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * OPEN ELSEWHERE · click = the arrow goes out, and a new window opens there
 *
 *   object   a glass box with a dark arrow behind it, its tail inside the
 *            box, its head out past the top-right corner
 *   driver   the arrow, only. It shooting out of the corner is what opens
 *            the window where it went; the window opening is what loads its
 *            bar. Without the window it would be the arrow glyph moving (the
 *            look-alike to avoid: Download's parcel, Open larger)
 *
 * rest     the box, the arrow pointing out of its corner
 * hover    the arrow leans out further
 * press    the box presses down and sharpens; the arrow tucks in
 *
 * click
 *    0ms   the arrow shoots out of the corner and off the tile
 *  then    where it went, a dark window grows open behind the box, from
 *          its corner up to the top right: the new tab
 *  last    a pale bar runs across the window's top: it has loaded
 *
 * selected  the dark window open behind the box's corner
 * press on selected  the box gives; nothing else changes
 * unselect (lands on hover)  the window shrinks back into the corner, and
 *          the arrow slides back in from where it went
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  lean: OPEN, // hover: leaning out, and back
  shoot: PRESS, // the arrow leaving: quick
  open: OPEN, // the window growing open
  load: TURN, // the bar running across: a page loading takes a gesture's time
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const BOX = { x: 2.6, y: 8.8, w: 12.6, h: 12.6, r: 2 } // the glass box
const ARROW = { tail: [5.6, 18.4] as P, len: 22, head: 6.4, half: 3.6, shaft: 1.4 } // the dark arrow, up and right from its tail inside the box; the box's corner sits on its line
const U: P = [Math.SQRT1_2, -Math.SQRT1_2] // up and to the right
const LEAN = 0.9 // hover: how far it leans out
const TUCK = -0.7 // press: how far it tucks in
const GONE = 14 // shot out: this far along, off the tile
const FADE = { from: 4, over: 6 } // as it goes it fades, starting this far out
const WIN = { x: 9.4, y: 1.8, w: 12.6, h: 11.4, r: 1.4, from: [9.4, 13.2] as P } // the new window, opening from its bottom-left corner, behind the box
const BAR = { x: 11.4, y: 3.8, to: 20, w: 0.9 } // the bar across its top, loading
const PRESS_DEPTH = -0.1

/** the arrow moved k along its line */
const arrowD = (k: number) => {
  const [tx, ty] = ARROW.tail, n: P = [-U[1], U[0]]
  const at = (s: number, w: number): string => `${f(tx + U[0] * (s + k) + n[0] * w)} ${f(ty + U[1] * (s + k) + n[1] * w)}`
  const neck = ARROW.len - ARROW.head
  return `M${at(0, -ARROW.shaft)}L${at(neck, -ARROW.shaft)}L${at(neck, -ARROW.half)}L${at(ARROW.len, 0)}L${at(neck, ARROW.half)}L${at(neck, ARROW.shaft)}L${at(0, ARROW.shaft)}Z`
}
const windowD = box(WIN.x, WIN.y, WIN.w, WIN.h, WIN.r)
const barD = `M${BAR.x} ${BAR.y}H${BAR.to}`

function reference(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { k: M(), open: M(), load: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timers: [] as number[] }
    const arrow = root.querySelectorAll<SVGPathElement>('.fr-b-arrow'), win = root.querySelectorAll<SVGPathElement>('.fr-b-window')
    const bar = [...root.querySelectorAll<SVGPathElement>('.fr-m-bar path, path.fr-m-bar')], barG = root.querySelector<SVGGElement>('.fr-m-bar')
    for (const p of bar) p.setAttribute('pathLength', '1')
    const glass = glassOf(root)
    const paint = () => {
      const k = v.k.get()
      for (const p of arrow) {
        p.setAttribute('d', arrowD(k))
        p.style.opacity = String(f(Math.max(0, Math.min(1, 1 - (k - FADE.from) / FADE.over))))
      }
      const s = v.open.get(), [ax, ay] = WIN.from
      for (const p of win) {
        p.setAttribute('d', s > 0.01 ? windowD : '')
        p.setAttribute('transform', `translate(${ax} ${ay}) scale(${f(Math.max(0.01, s))}) translate(${-ax} ${-ay})`)
      }
      const l = v.load.get()
      if (barG) barG.setAttribute('opacity', l > 0.01 && s > 0.5 ? '1' : '0')
      for (const p of bar) p.style.strokeDasharray = `${f(l)} 1`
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
    if (st.on) { // unselect: the window shrinks back, and the arrow slides back in from where it went
      stop(); st.on = false
      go(v.load, 0, PRESS, 0, opts)
      go(v.open, 0, TIMING.open, 0, opts)
      later(STAGGER * 2, () => go(v.k, LEAN, TIMING.lean, 0.3, opts))
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold it tucked
    go(v.k, LEAN, TIMING.lean, 0.4, opts)
  }
  if (to === 'press') {
    if (st.on) { knock(v.depth, PRESS_DEPTH, 0, PRESS, 0.5, opts); return } // open, the box only gives
    go(v.k, TUCK, PRESS, 0, opts); go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.k.jump(GONE); v.open.jump(1); v.load.jump(1); return }
    go(v.k, GONE, TIMING.shoot, 0, opts) // it shoots out of the corner
    later(STAGGER / 2, () => { // where it went, the window opens: while the arrow is still leaving, so the corner is never empty
      go(v.open, 1, TIMING.open, 0.3, opts)
      const done = v.open.on('animationComplete', () => { done(); if (st.on) go(v.load, 1, TIMING.load, 0, opts) }) // and its bar loads
    })
  }
}

const REFERENCE: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: reference,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: '', cls: 'window' }, { d: arrowD(0), cls: 'arrow' }],
    glass: box(BOX.x, BOX.y, BOX.w, BOX.h, BOX.r),
    marks: [{ d: barD, w: BAR.w, cls: 'bar', light: true, free: true, hidden: true }],
  },
  act: REFERENCE,
}
