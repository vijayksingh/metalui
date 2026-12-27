import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, STAGGER, glassOf, go, knock, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * CROP · click = the crop closes in, and the picture is composed
 *
 *   object   a glass picture card over a dark ground, a figure in ink on it
 *            to one side, four ink crop corners loose and wide around the card
 *   driver   the corners, closing in one after another. Their landing round
 *            the figure is what puts it on a third; being on the third is
 *            what flashes the grid. Without the grid it would be a selection
 *            box (the look-alike to avoid: Annotation's circle)
 *
 * rest     the card, the figure off to one side, the corners wide
 * hover    the corners twitch inward
 * press    the glass sharpens
 *
 * click
 *    0ms   the corners slide in, each a beat after the last, and snap
 *  frame   they frame the figure on a third: the thirds grid flashes pale
 *          across the crop and fades
 *
 * selected  the crop tight, the figure on the third
 * press on selected  the grid flashes again
 * unselect (lands on hover)  the corners ease back out
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  close: OPEN, // each corner sliding in (with a snap of bounce)
  twitch: OPEN, // hover
  flash: TURN, // the grid flashing and fading
}

const f = (n: number) => +n.toFixed(3)
const CARD = { x: 2.4, y: 4, w: 19.2, h: 16, r: 1.6 } // the glass picture
const FIGURE = circle(14.6, 10.2, 1.9) + 'M11.4 15.8A3.2 3.4 0 0 1 17.8 15.8Z' // the figure, in ink on the picture (behind the glass it blurred into a blob and its place on the third was lost)
const GROUND = 'M2 15.6Q12 12.6 22 15.6V21.4A1.4 1.4 0 0 1 20.6 22.8H3.4A1.4 1.4 0 0 1 2 21.4Z' // the dark ground it stands on, behind the picture and below it
const WIDE = { x0: 1.2, y0: 2.6, x1: 22.8, y1: 21.4 } // the corners, loose round the whole card
const TIGHT = { x0: 7.4, y0: 7.4, x1: 18.2, y1: 15.8 } // and framing the figure close: its head (14.6, 10.2) on the upper-right thirds crossing
const ARM = { wide: 2.6, tight: 2.4, w: 0.9 } // each corner's arms
const TWITCH = 0.12 // hover: how far in they twitch
const GRID = { w: 0.35 } // the thirds grid, pale
const PRESS_DEPTH = -0.1

const CORNERS: [keyof typeof WIDE, keyof typeof WIDE, number, number][] = [['x0', 'y0', 1, 1], ['x1', 'y0', -1, 1], ['x1', 'y1', -1, -1], ['x0', 'y1', 1, -1]] // which edges each corner sits on, and which way its arms run
/** a corner k of the way in */
const cornerD = (i: number, k: number) => {
  const [cx, cy, sx, sy] = CORNERS[i]
  const x = WIDE[cx] + (TIGHT[cx] - WIDE[cx]) * k, y = WIDE[cy] + (TIGHT[cy] - WIDE[cy]) * k, l = ARM.wide + (ARM.tight - ARM.wide) * k
  return `M${f(x)} ${f(y + l * sy)}V${f(y)}H${f(x + l * sx)}`
}
const gridD = (() => {
  const { x0, y0, x1, y1 } = TIGHT, w = x1 - x0, h = y1 - y0
  return [1, 2].map((k) => `M${f(x0 + (w * k) / 3)} ${y0}V${y1}M${x0} ${f(y0 + (h * k) / 3)}H${x1}`).join('')
})()

function frame(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { c: CORNERS.map(() => M()), flash: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timers: [] as number[] }
    const corners = CORNERS.map((_, i) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-corner${i} path, path.fr-m-corner${i}`)])
    const gridG = root.querySelector<SVGGElement>('.fr-m-grid')
    const glass = glassOf(root)
    const paint = () => {
      corners.forEach((els, i) => { for (const p of els) p.setAttribute('d', cornerD(i, v.c[i].get())) })
      if (gridG) gridG.setAttribute('opacity', String(f(v.flash.get())))
      glass(v.depth.get())
    }
    for (const x of [...v.c, v.flash, v.depth]) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const later = (ms: number, fn: () => void) => st.timers.push(window.setTimeout(fn, ms * opts.slow))
  const stop = () => { st.timers.forEach(clearTimeout); st.timers = [] }
  if (home(to)) {
    stop(); st.on = false
    for (const x of [...v.c, v.flash, v.depth]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { stop(); st.on = false; go(v.flash, 0, PRESS, 0, opts); v.c.forEach((x) => go(x, TWITCH, TIMING.close, 0.2, opts)); return } // unselect: the corners ease back out
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    v.c.forEach((x) => go(x, TWITCH, TIMING.twitch, 0.5, opts))
  }
  if (to === 'press') {
    if (st.on) { knock(v.flash, 1, 0, TIMING.flash, 0, opts); return } // the grid flashes again
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.c.forEach((x) => x.jump(1)); return }
    v.c.forEach((x, i) => later(i * STAGGER, () => go(x, 1, TIMING.close, 0.4, opts))) // the corners close in, a beat apart
    later(CORNERS.length * STAGGER, () => {
      const last = v.c[v.c.length - 1]
      const done = last.on('animationComplete', () => { done(); if (st.on) knock(v.flash, 1, 0, TIMING.flash, 0, opts) }) // framed on the third: the grid flashes
    })
  }
}

const FRAME: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: frame,
}

export const icon: Icon = {
  drawing: {
    back: [GROUND],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      { d: FIGURE },
      ...CORNERS.map((_, i) => ({ d: cornerD(i, 0), w: ARM.w, cls: `corner${i}`, free: true })),
      { d: gridD, w: GRID.w, cls: 'grid', light: true, free: true, hidden: true },
    ],
  },
  act: FRAME,
}
