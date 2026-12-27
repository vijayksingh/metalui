import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, knock, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SELECTION CONTROLS · click = the choice moves to another option
 *
 *   rest     a glass card with three options (a ring and a label each), the
 *            dot of the choice in the first ring; a dark card behind
 *   hover    the invitation: the dot leans down toward the second ring
 *   press    held
 *
 *   click
 *    0–260ms  the dot goes: its leading edge drops into the second ring
 *             first and the rest runs after it, the dot stretched between
 *             the rings; it lands, squashes round, and the ring it lands in
 *             takes the knock
 *
 *   selected  the dot in the second ring
 *   unselect  it goes back up the same way
 *   leave     one quick slide home
 *   must not look like: Patterns' switch, a slider, a loading dot
 *
 * The dot is two edges (its top and its bottom) on their own springs, the
 * leading one quicker: its length is the gap between them, so the stretch
 * and the squash are the edges, not an animation of their own.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  lead: 'go on the leading edge (PRESS, a little bounce)',
  tail: 'go on the trailing edge (OPEN, a little bounce)',
  land: 'the tail arrives (caught): the ring it lands in knocks (PRESS)',
}

/* the drawing (24 grid) */
const CARD = { x: 2.8, y: 6.4, w: 15, h: 14.6, r: 3.2 } // the glass card
const DISC = { x: 16.4, y: 8, r: 5.8 } // the dark is a big radio disc behind the card's top right
const RX = 6.4 // the rings' middles
const ROWS = [10.2, 13.8, 17.4]
const RING = { r: 1.7, w: 0.75 }
const DOT = 0.85 // the dot's radius
const LABELS = [6.4, 5, 5.8] // the labels' lengths
const LEAN = 0.9 // hover: the dot's bottom edge leans this far down

const f = (n: number) => n.toFixed(3)
const dotAt = (top: number, bottom: number) => {
  const t = Math.min(top, bottom), b = Math.max(top, bottom)
  return box(+f(RX - DOT), +f(t), DOT * 2, +f(Math.max(DOT * 2, b - t)), DOT)
}

function selection(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { top: M(ROWS[0] - DOT), bottom: M(ROWS[0] + DOT), ring: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, landing: -1 }
    const dot = [...root.querySelectorAll<SVGPathElement>('.fr-m-dot')]
    const rings = ROWS.map((_, i) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-ring${i}`)])
    const glass = glassOf(root)
    const paint = () => {
      for (const e of dot) e.setAttribute('d', dotAt(v.top.get(), v.bottom.get()))
      const k = v.ring.get()
      rings.forEach((els, i) => { for (const e of els) e.setAttribute('d', circle(RX, ROWS[i], +f(RING.r * (i === st.landing ? 1 + k : 1)))) })
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  /** the choice goes to option i: the leading edge first, the tail after; the tail's arrival knocks the ring */
  const choose = (i: number) => {
    const T = ROWS[i] - DOT, B = ROWS[i] + DOT
    const down = T > v.top.get()
    const [lead, leadTo, tail, tailTo] = down ? [v.bottom, B, v.top, T] : [v.top, T, v.bottom, B]
    go(lead, leadTo, PRESS, 0.3, o)
    go(tail, tailTo, OPEN, 0.3, o)
    const off = tail.on('animationComplete', () => { off(); st.landing = i; knock(v.ring, 0.14, 0, PRESS, 0.4, opts); knock(v.depth, -0.06, 0, PRESS, 0.4, opts) })
  }

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // the choice stays
    go(v.top, ROWS[0] - DOT, HOME, 0, o); go(v.bottom, ROWS[0] + DOT, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; choose(0); return } // unselect: back up
    go(v.bottom, ROWS[0] + DOT + LEAN, OPEN, 0.3, o) // leaning toward the next
    return
  }
  if (to === 'press') { go(v.depth, -0.05, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) return // the release of a press on the chosen option
    st.on = true
    if (o.now) { v.top.jump(ROWS[1] - DOT); v.bottom.jump(ROWS[1] + DOT); return }
    choose(1)
  }
}

const SELECTION: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: selection,
}

// a glass card: three options (ring and label), the dot in the first; a dark card behind
export const icon: Icon = {
  drawing: {
    back: [circle(DISC.x, DISC.y, DISC.r)],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      ...ROWS.map((y, i) => ({ d: circle(RX, y, RING.r), w: RING.w, cls: `ring${i}` })),
      ...ROWS.map((y, i) => ({ d: `M${RX + 3} ${y}H${f(RX + 3 + LABELS[i])}`, w: 1.2 })),
      { d: dotAt(ROWS[0] - DOT, ROWS[0] + DOT), cls: 'dot' },
    ],
  },
  act: SELECTION,
}

void TIMING
