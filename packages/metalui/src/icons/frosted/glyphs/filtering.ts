import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, knock, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SEARCH AND FILTERING · click = what matches passes; the rest is caught
 *
 *   rest     a glass funnel with three shapes in its mouth (two circles, a
 *            square); a dark cup under its spout
 *   hover    the invitation: the funnel is given a shake; the shapes jostle
 *   press    held still
 *
 *   click
 *    0–480ms  the shapes drop in: the circles run down the cone, through
 *             the spout and into the cup (they show there as pale dots,
 *             counted), the square jams where the cone narrows; the funnel
 *             takes the knock as it catches
 *
 *   selected  two pale dots in the cup, the square caught in the funnel
 *   unselect  everything goes back to the mouth
 *   leave     one quick slide home
 *   must not look like: Search's lens, an hourglass, a download arrow
 *
 * One value runs the drop (`fall`, 0 → 1); each shape's path down the
 * funnel follows from it (the circles a beat apart); the square stops where
 * the cone is as narrow as it is wide, so the funnel's shape is what
 * catches it.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  shake: 'hover: a sway on `jostle` (PRESS)',
  drop: [0, 480], // ms: `fall` 0 → 1 (DROP_MS, speeding up as things fall); the square's stop knocks the funnel (PRESS)
}

/* the drawing (24 grid) */
const MOUTH = { y: 3.4, l: 3.2, r: 20.8 } // the funnel's rim
const NECK = { y: 12.6, l: 10.6, r: 13.4 } // where the cone meets the spout
const SPOUT = 17.4 // the spout's foot
const CX = 12
const FUNNEL = `M${MOUTH.l + 1.2} ${MOUTH.y}H${MOUTH.r - 1.2}Q${MOUTH.r} ${MOUTH.y} ${MOUTH.r - 0.6} ${MOUTH.y + 1.1}L${NECK.r} ${NECK.y}V${SPOUT - 0.5}Q${NECK.r} ${SPOUT} ${NECK.r - 0.5} ${SPOUT}H${NECK.l + 0.5}Q${NECK.l} ${SPOUT} ${NECK.l} ${SPOUT - 0.5}V${NECK.y}L${MOUTH.l + 0.6} ${MOUTH.y + 1.1}Q${MOUTH.l} ${MOUTH.y} ${MOUTH.l + 1.2} ${MOUTH.y}Z`
const CUP = { x: 7.2, y: 15.6, w: 9.6, h: 6.2, r: 2.2 } // the dark cup under the spout
const ITEMS = [ // in the mouth: a circle, a square, a circle
  { kind: 'circle', x: 7.8, y: 6.4, size: 1.4, delay: 0 },
  { kind: 'square', x: 12, y: 6.2, size: 3.6, delay: 0.1 },
  { kind: 'circle', x: 16.2, y: 6.4, size: 1.4, delay: 0.22 },
] as const
const STUCK = NECK.y - 1.6 // the square's middle where the cone is as narrow as it is wide
const IN_CUP = [{ x: 10.2, y: 19 }, { x: 13.8, y: 19 }] // where the circles show, counted, in the cup
const DROP_MS = 480
const JOSTLE = 0.5

const f = (n: number) => n.toFixed(3)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const fall = (t: number) => t * t // speeding up as it falls

/** where shape i is at the drop's t: to the neck and down the spout, or stuck */
const placeOf = (i: number, t: number) => {
  const it = ITEMS[i]
  const k = clamp((t - it.delay) / (1 - it.delay * 0.6))
  if (it.kind === 'square') {
    const s = fall(clamp(k * 1.6))
    return { x: it.x + (CX - it.x) * s, y: it.y + (STUCK - it.y) * s, shown: 1 }
  }
  const s = fall(k)
  // down the cone to the neck, then straight down the spout; gone into the cup past the spout's foot
  const toNeck = clamp(s / 0.7), down = clamp((s - 0.7) / 0.3)
  return { x: it.x + (CX - it.x) * toNeck, y: it.y + (NECK.y - it.y) * toNeck + (SPOUT + 1 - NECK.y) * down, shown: 1 - clamp((down - 0.6) / 0.4) }
}
const shapeAt = (i: number, x: number, y: number) => {
  const it = ITEMS[i]
  return it.kind === 'circle' ? circle(+f(x), +f(y), it.size) : box(+f(x - it.size / 2), +f(y - it.size / 2), it.size, it.size, 0.6)
}

function filtering(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { fall: M(), jostle: M(), counted: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, run: 0 }
    const items = ITEMS.map((_, i) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-item${i}`)])
    const dotsG = root.querySelector<SVGGElement>('.fr-m-counted')
    const glass = glassOf(root)
    const paint = () => {
      const t = v.fall.get(), j = v.jostle.get()
      ITEMS.forEach((_, i) => {
        const p = placeOf(i, t)
        const jx = Math.sin((i + 1) * 2.1) * j, jy = Math.cos((i + 1) * 1.7) * j * 0.6
        for (const e of items[i]) { e.setAttribute('d', shapeAt(i, p.x + jx, p.y + jy)); e.setAttribute('opacity', f(p.shown)) }
      })
      dotsG?.setAttribute('opacity', f(clamp(v.counted.get())))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o); go(v.jostle, 0, HOME, 0, o)
    if (st.on) return // filtered stays filtered
    st.run++
    go(v.fall, 0, HOME, 0, o); go(v.counted, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; st.run++; go(v.counted, 0, PRESS, 0, o); go(v.fall, 0, OPEN, 0.2, o); return } // unselect: back to the mouth
    knock(v.jostle, JOSTLE, 0, OPEN, 0.7, o) // the funnel given a shake: the shapes jostle
    return
  }
  if (to === 'press') { go(v.depth, -0.05, PRESS, 0, o); go(v.jostle, 0, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) return // the release of a press on the filtered set
    st.on = true
    const me = ++st.run
    if (o.now) { v.fall.jump(1); v.counted.jump(1); return }
    animate(v.fall, 1, { duration: (DROP_MS / 1000) * o.slow, ease: 'linear' }).then(() => {
      if (st.run !== me) return
      knock(v.depth, -0.08, 0, PRESS, 0.4, opts) // the square jammed: the funnel takes the knock
      go(v.counted, 1, OPEN, 0, opts) // the circles counted in the cup
    })
  }
}

const FILTERING: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: filtering,
}

// a glass funnel with three shapes in its mouth, a dark cup under its spout; the counted dots (shown once filtered)
export const icon: Icon = {
  drawing: {
    back: [box(CUP.x, CUP.y, CUP.w, CUP.h, CUP.r)],
    glass: FUNNEL,
    marks: [
      ...ITEMS.map((it, i) => ({ d: shapeAt(i, it.x, it.y), cls: `item${i}`, free: true })),
      { d: IN_CUP.map((p) => circle(p.x, p.y, 1.1)).join(''), cls: 'counted', free: true, light: true, hidden: true },
    ],
  },
  act: FILTERING,
}

void TIMING
