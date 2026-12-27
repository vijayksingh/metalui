import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SCROLL AND MOMENTUM · click = flicked: it coasts, and stretches at the end
 *
 *   rest     a glass card with a list on it (rows cut to the card); behind its
 *            right edge the dark scroll track, a pale thumb riding it
 *   hover    the invitation: the list is drawn up a hair under the finger
 *   press    held
 *
 *   click
 *    0–480ms  flicked: the rows run up fast and slow down as they coast;
 *             the scroll bar runs down its track with them
 *    end      the list runs past its end, stretches, and springs back:
 *             the last rows settle at the bottom of the card
 *
 *   selected  scrolled to the end, the bar at the bottom of its track
 *   unselect  flicked back to the top, the same coast and stretch
 *   leave     one quick slide home
 *   must not look like: Frame step's strip, a menu, a loader
 *
 * One value is how far the list has scrolled (`y`); the rows and the
 * scroll bar both follow it, so the bar is the list's own place. The coast
 * is a deceleration aimed past the end; the end is caught there and
 * springs back: the rubber band.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  coast: [0, 360], // ms: `y` decelerates to past the end (COAST_MS, an ease-out: fast, then slower)
  band: [360, 480], // ms: caught past the end: springs back (OPEN, a little bounce)
}

/* the drawing (24 grid) */
const CARD = { x: 2.6, y: 5.4, w: 15, h: 15.6, r: 3.2 } // the glass card
const TRACK = { x: 15.6, y: 3, w: 6, h: 17.6, r: 3 } // the dark is the scroll track itself: a tall bar behind the card's right edge
const ROW = { x: CARD.x + 2, h: 1.9, gap: 4.4, w: [9.4, 6.4, 8.2, 5.6, 9, 7] } // the list's rows: thick and few, about three in view, so it reads as a list and not as text
const TOP = CARD.y + 2.6 // the first row's middle
const LENGTH = ROW.gap * (ROW.w.length - 1) // the list, top row to last
const VIEW = CARD.h - 5.2 // how much of the list the card shows
const END = LENGTH - VIEW // scrolled to the end
const PAST = 2.4 // the coast runs this far past the end before the band pulls it back
const BAR = { x: 19.8, top: 5, len: 13.6, h: 4.4, w: 1.8 } // the scroll thumb, pale, riding the dark track out past the card's edge (ink there would vanish)
const DRAW = 0.6 // hover: the list drawn up this far
const COAST_MS = 360

const f = (n: number) => n.toFixed(3)
const rowsAt = (y: number) => ROW.w.map((w, i) => `M${ROW.x} ${f(TOP + i * ROW.gap - y)}H${f(ROW.x + w)}`).join('')
const barAt = (y: number) => {
  const k = Math.min(1, Math.max(0, y / END)), over = Math.max(0, y - END) + Math.max(0, -y) // past an end, the bar squashes against it
  const h = Math.max(1.2, BAR.h - over * 0.6)
  const t = BAR.top + (BAR.len - h) * k
  return `M${f(BAR.x)} ${f(t)}V${f(t + h)}`
}

function scrolling(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { y: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, run: 0 }
    const rows = [...root.querySelectorAll<SVGPathElement>('.fr-m-rows')]
    const bar = [...root.querySelectorAll<SVGPathElement>('.fr-m-bar path')] // a light mark: its class is on its wrapper
    const glass = glassOf(root)
    const paint = () => {
      const y = v.y.get()
      for (const e of rows) e.setAttribute('d', rowsAt(y))
      for (const e of bar) e.setAttribute('d', barAt(y))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  /** flicked toward `end`: it coasts past it, and the band pulls it back */
  const flick = (end: number) => {
    const me = ++st.run
    const past = end + (end > v.y.get() ? PAST : -PAST)
    animate(v.y, past, { duration: (COAST_MS / 1000) * o.slow, ease: [0.1, 0.7, 0.3, 1] }).then(() => {
      if (st.run === me) go(v.y, end, OPEN, 0.3, opts)
    })
  }

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // scrolled stays scrolled
    st.run++
    go(v.y, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; if (o.now) { v.y.jump(0); return } flick(0); return } // unselect: flicked back to the top
    hand(v.y, DRAW, PRESS, o, { stick: 0.1, tug: 0.15, over: 0, vary: 0.1 }) // drawn up a hair
    return
  }
  if (to === 'press') { go(v.depth, -0.05, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) return // the release of a press at the end
    st.on = true
    if (o.now) { v.y.jump(END); return }
    flick(END)
  }
}

const SCROLLING: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: scrolling,
}

// a glass card with a list (rows cut to the card) and a scroll bar; a dark card behind
export const icon: Icon = {
  drawing: {
    back: [box(TRACK.x, TRACK.y, TRACK.w, TRACK.h, TRACK.r)],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      { d: rowsAt(0), w: ROW.h, cls: 'rows', clip: true },
      { d: barAt(0), w: BAR.w, cls: 'bar', light: true },
    ],
  },
  act: SCROLLING,
}

void TIMING
