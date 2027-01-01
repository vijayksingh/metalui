import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, knock, outlineOf, partsOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * CLOSE · click = it shuts: cabinet doors meet
 *
 *   rest     two glass doors standing open, the dark inside of the
 *            cabinet showing between them
 *   hover    the invitation: the doors swing a little toward each other
 *   press    pushed a touch further
 *
 *   click
 *    0–200ms  both doors swing shut together, gathering speed
 *     200ms   they meet in the middle still moving: they knock and give
 *             back a hair, the cabinet takes the jolt, and settle. Shut,
 *             they are the family's own glass card, the dark only peeking
 *             out at the corner: closing is the glass covering the dark
 *
 *   selected  shut
 *   unselect  the doors swing open again, to where the hands hold them
 *             (the hover pose)
 *   leave     they swing back open to rest
 *   must not look like: an ✕, a trash can, a single door, a book
 *
 * One value is how far open both doors are (`open`, an angle); each
 * door's width and the flare of its free edge follow from it. The shut is
 * aimed past closed and caught where the doors meet, so they arrive
 * moving and the meeting is a knock.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  swing: [0, 200], // ms: the push (hand on `open`, PRESS-length, aimed past shut)
  meet: 200, // ms: the doors meet (caught, not a timer): their knock (knock on `open`), the cabinet's jolt and the glass's (knock)
}

/* the drawing (24 grid) */
const CARD = { x: 2.4, y: 5.8, w: 15.6, h: 15.6, r: 3.2 } // the doors shut: the family's glass card
const INSIDE = { x: 6.2, y: 2.4, w: 15.4, h: 15.2, r: 3 } // the dark inside of the cabinet, behind, peeking out at the top right
const GAP = 0.35 // between the doors, shut
const HALF = (CARD.w - GAP) / 2 // a door's width
const HANDLE = { inset: 1.4, h: 4, w: 0.9 } // a handle on each door, in from its free edge
const AJAR = 62 // degrees open at rest
const HOVER = 44
const PRESSED = 36
const PAST = -6 // the shut is aimed past closed, so they arrive moving
const MEET = 5 // degrees the doors give back as they knock
const FLARE = 0.07 // a free edge out toward you is seen taller, per unit it has swung out
const GRIP = { stick: 0.15, tug: 0.2, over: 0, vary: 0.12 }
const SHUT = { stick: 0.05, tug: 0.1, over: 0, vary: 0.1 }

const f = (n: number) => n.toFixed(3)
const rad = (d: number) => (Math.max(0, d) * Math.PI) / 180
const TOP = CARD.y, BOTTOM = CARD.y + CARD.h

/** the free edge of a door open by `deg`: how far from its hinge it reaches, and how much taller it is seen */
const edgeOf = (deg: number) => ({ reach: HALF * Math.cos(rad(deg)), grow: HALF * Math.sin(rad(deg)) * FLARE })
/** one door: hinged at `hinge`, opening toward `dir` (1 for the left door, whose free edge is to its right) */
const door = (hinge: number, dir: 1 | -1, deg: number) => {
  const { reach, grow } = edgeOf(deg), r = CARD.r
  const edge = hinge + dir * Math.max(r + 0.1, reach)
  const out = hinge + dir * r // where the hinge side's rounding ends
  // the hinge side keeps the card's own rounded corners; the free edge is straight, seen a little taller as it swings out
  return `M${f(out)} ${TOP}L${f(edge)} ${f(TOP - grow)}L${f(edge)} ${f(BOTTOM + grow)}L${f(out)} ${BOTTOM}Q${hinge} ${BOTTOM} ${hinge} ${BOTTOM - r}V${TOP + r}Q${hinge} ${TOP} ${f(out)} ${TOP}Z`
}
const doorsAt = (deg: number) => door(CARD.x, 1, deg) + door(CARD.x + CARD.w, -1, deg)
/** the two handles, in from each free edge */
const handlesAt = (deg: number) => {
  const { reach } = edgeOf(deg), k = Math.cos(rad(deg))
  const mid = (TOP + BOTTOM) / 2
  return [CARD.x + reach - HANDLE.inset * k, CARD.x + CARD.w - reach + HANDLE.inset * k].map((x) => `M${f(x)} ${f(mid - HANDLE.h / 2)}V${f(mid + HANDLE.h / 2)}`).join('')
}

function close(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { open: M(AJAR), jolt: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, shutting: false }
    const outlineTo = outlineOf(root, doorsAt(AJAR))
    const handles = [...root.querySelectorAll<SVGPathElement>('.fr-m-handles')]
    const inside = partsOf(root, '.fr-back')
    const glass = glassOf(root)
    const paint = () => {
      const deg = v.open.get()
      outlineTo(doorsAt(deg))
      for (const e of handles) e.setAttribute('d', handlesAt(deg))
      for (const e of inside) e.style.transform = `translate(0px,${f(v.jolt.get())}px)`
      glass(v.depth.get() + 0.003 * Math.max(0, deg - AJAR)) // doors opened wider than they rest stand off the cabinet
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the doors meet still moving: they knock and give back a hair, the cabinet takes the jolt
    v.open.on('change', (deg) => {
      if (!st.shutting || deg > 0) return
      st.shutting = false
      v.open.jump(0)
      knock(v.open, MEET, 0, PRESS, 0.3, opts)
      knock(v.jolt, 0.3, 0, PRESS, 0.4, opts)
      knock(v.depth, -0.1, 0, PRESS, 0.4, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // shut stays shut
    st.shutting = false
    go(v.open, AJAR, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; st.shutting = false; hand(v.open, HOVER, OPEN, o, GRIP); return } // unselect: swung open again
    if (st.shutting) return
    hand(v.open, HOVER, PRESS, o, GRIP) // a little toward each other
    return
  }
  if (to === 'press') { if (!st.on) hand(v.open, PRESSED, PRESS, o, GRIP); return }
  if (to === 'on') {
    if (st.on) return // the release of a press on the shut doors
    st.on = true
    if (o.now) { v.open.jump(0); return }
    st.shutting = true
    hand(v.open, PAST, PRESS, o, SHUT) // swung shut, aimed past closed
  }
}

const CLOSE: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: close,
}

// two glass cabinet doors, open, the dark inside behind them
export const icon: Icon = {
  drawing: {
    back: [box(INSIDE.x, INSIDE.y, INSIDE.w, INSIDE.h, INSIDE.r)],
    glass: doorsAt(AJAR),
    marks: [{ d: handlesAt(AJAR), w: HANDLE.w, cls: 'handles' }],
  },
  act: CLOSE,
}

void TIMING
