import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, knock, partsOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * NEWTON'S CRADLE · click = a knock passed through the row: Newton's cradle
 *
 *   outcome  cause and effect at opposite ends; the middle passes it on
 *   rest     a dark beam and base behind the glass (the frame); four steel balls (ink, a small
 *            highlight each) hang on thin strings in a touching row
 *   hover    the invitation: a hand draws the left ball back and holds it
 *            (a little strain, then up), ready to let go
 *   press    the hand pulls it a touch further, the string taut
 *
 *   click (the release)
 *    0–150ms  the ball falls, gathering speed as a pendulum does
 *      150ms  the hit: the left ball stops dead; the two middle balls
 *             flinch a hair, one after the other; the glass takes a small
 *             knock and the beam jolts; the far ball leaves at full speed
 *   150–330   the far ball rises, slowing into the top of its swing
 *      330ms  the hand catches it there and holds it
 *
 *   selected  the far ball held out on the right: the mirror of hover
 *   press while selected  the grip tightens a touch
 *   unselect  the hand lets the right ball go: the same chain mirrored,
 *             the left ball flies out and is caught (the hover pose)
 *   leave     the hand lowers the held ball back into the row
 *   must not look like: a pendulum clock, a loader, balls bouncing alone
 *
 * Each end ball is one angle about its own pivot. The fall and the
 * flight are a pendulum's quarter swings (speeding into the bottom,
 * slowing into the top), not springs: gravity, not a hand. The hit is
 * the fall's end, and it sets off everything else.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  fall: [0, 150], // ms: the released ball swings down (a quarter swing, speeding up)
  hit: 150, // ms: the fall's end (caught, not a timer): flinches (STAGGER_FLINCH apart), the glass's knock, the beam's jolt
  flight: [150, 330], // ms: the far ball swings up (a quarter swing, slowing)
  catch: 330, // ms: the hand takes it at the top (PRESS, a little give)
}

/* the drawing (24 grid) */
const BEAM = { x: 3.2, y: 2.6, w: 17.6, h: 4.6, r: 2 } // the dark beam, behind the glass's top edge
const BASE = { x: 3.2, y: 16.8, w: 17.6, h: 5, r: 2 } // the dark base, peeking out below the glass: beam and base are the frame
const GLASS = { x: 2.4, y: 5.6, w: 19.2, h: 14.6, r: 3.4 }
const BALL = 1.7 // radius
const PIVOT_Y = 6.7 // where the strings hang from, just inside the glass's top
const LENGTH = 8.4 // pivot to a ball's middle
const XS = [-3, -1, 1, 3].map((k) => 12 + k * BALL) // the row: four balls touching
const SHINE = { r: 0.42, dx: -0.6, dy: -0.6 } // a ball's highlight, up and to the left (the room's light)
const STRING = 0.45

/* the swing (degrees from hanging; the left ball swings to negative, the right to positive) */
const HOLD = 32 // held back by the hand
const PULL = 37 // pressed: pulled a touch further
const KEEP = 0.94 // the far ball rises to this share of the held ball's height: a little is lost in the knock
const FALL_MS = 150 // a quarter swing from HOLD; shorter from lower (a pendulum's period hardly depends on its height)
const FLIGHT_MS = 180
const FLINCH = 0.22 // how far a middle ball is shoved by the knock passing through
const STAGGER_FLINCH = 0.018 // s: the knock reaches the second middle ball this much later
const GRIP = { stick: 0.2, tug: 0.25, over: 0.06, vary: 0.12 } // a hand drawing a ball back
const LOWER = { stick: 0.05, tug: 0.1, over: 0, vary: 0.1 } // a hand lowering it back into the row

const f = (n: number) => n.toFixed(3)
const rad = (deg: number) => (deg * Math.PI) / 180
const fallEase = (t: number) => 1 - Math.cos((Math.PI / 2) * t) // speeding into the bottom
const riseEase = (t: number) => Math.sin((Math.PI / 2) * t) // slowing into the top

/** ball i's middle, its end swung by deg or its middle shoved by dx */
const ballAt = (i: number, deg: number, dx: number) => ({
  x: XS[i] + LENGTH * Math.sin(rad(deg)) + dx,
  y: PIVOT_Y + LENGTH * Math.cos(rad(deg)),
})

function principles(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { left: M(), right: M(), m1: M(), m2: M(), beam: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, run: 0, chain: false } // chain: a release is still running, from the let-go to the catch
    const balls = [0, 1, 2, 3].map((i) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-ball${i}`)])
    const shines = [0, 1, 2, 3].map((i) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-shine${i} path`)])
    const strings = [0, 1, 2, 3].map((i) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-string${i}`)])
    const beam = partsOf(root, '.fr-back')
    const glass = glassOf(root)
    const paint = () => {
      const at = [ballAt(0, v.left.get(), 0), ballAt(1, 0, v.m1.get()), ballAt(2, 0, v.m2.get()), ballAt(3, v.right.get(), 0)]
      at.forEach((p, i) => {
        for (const e of balls[i]) e.setAttribute('d', circle(+f(p.x), +f(p.y), BALL))
        for (const e of shines[i]) e.setAttribute('d', circle(+f(p.x + SHINE.dx), +f(p.y + SHINE.dy), SHINE.r))
        for (const e of strings[i]) e.setAttribute('d', `M${f(XS[i])} ${PIVOT_Y}L${f(p.x)} ${f(p.y)}`)
      })
      for (const e of beam) e.style.transform = `translate(${f(v.beam.get())}px,0px)`
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  /** let the ball at `from` go: it falls, hits, and the ball at the other end flies out and is caught at `to` */
  const release = (from: typeof v.left, out: typeof v.left, to: number, dir: 1 | -1) => {
    const me = ++st.run
    st.chain = true
    const height = Math.abs(from.get())
    const ms = FALL_MS * Math.sqrt(Math.max(0.2, height / HOLD)) // a lower start is a little quicker to the bottom
    animate(from, 0, { duration: (ms / 1000) * o.slow, ease: fallEase }).then(() => {
      if (st.run !== me) return
      // the hit: the knock passes through the still middle, the frame takes it, the far ball leaves
      const [first, second] = dir > 0 ? [v.m1, v.m2] : [v.m2, v.m1]
      knock(first, FLINCH * dir, 0, PRESS, 0, opts)
      setTimeout(() => knock(second, FLINCH * dir, 0, PRESS, 0, opts), STAGGER_FLINCH * 1000 * o.slow)
      knock(v.depth, -0.06, 0, PRESS, 0.4, opts)
      knock(v.beam, 0.18 * dir, 0, PRESS, 0.5, opts)
      animate(out, to * KEEP, { duration: (FLIGHT_MS / 1000) * o.slow, ease: riseEase }).then(() => {
        if (st.run !== me) return
        st.chain = false
        go(out, to, PRESS, 0.3, opts) // caught at the top: the hand takes it, with a little give
      })
    })
  }

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // leaving keeps the far ball held out
    st.run++; st.chain = false
    hand(v.left, 0, OPEN, o, LOWER) // lowered back into the row
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the right ball is let go; the chain runs the other way, and the left ball is caught (the hover pose)
      st.on = false
      if (o.now) { st.run++; st.chain = false; v.right.jump(0); v.left.jump(-HOLD); return }
      release(v.right, v.left, -HOLD, -1)
      return
    }
    if (st.chain) return // the chain is still running: the hand is waiting to catch
    hand(v.left, -HOLD, OPEN, o, GRIP) // drawn back and held, ready
    return
  }
  if (to === 'press') {
    if (st.on) { hand(v.right, PULL, PRESS, o, GRIP); return } // the grip tightens
    hand(v.left, -PULL, PRESS, o, GRIP)
    return
  }
  if (to === 'on') {
    if (st.on) { go(v.right, HOLD, PRESS, 0.3, o); return } // the release of a press on the held ball
    st.on = true
    if (o.now) { st.run++; st.chain = false; v.left.jump(0); v.right.jump(HOLD); return }
    release(v.left, v.right, HOLD, 1)
  }
}

const PRINCIPLES: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: principles,
}

// a Newton's cradle: a dark beam behind the glass, four balls hanging in a touching row
export const icon: Icon = {
  drawing: {
    back: [box(BEAM.x, BEAM.y, BEAM.w, BEAM.h, BEAM.r), box(BASE.x, BASE.y, BASE.w, BASE.h, BASE.r)],
    glass: box(GLASS.x, GLASS.y, GLASS.w, GLASS.h, GLASS.r),
    marks: [
      ...XS.map((x, i) => ({ d: `M${f(x)} ${PIVOT_Y}L${f(x)} ${f(PIVOT_Y + LENGTH)}`, w: STRING, cls: `string${i}` })),
      ...XS.map((x, i) => ({ d: circle(x, PIVOT_Y + LENGTH, BALL), cls: `ball${i}` })),
      ...XS.map((x, i) => ({ d: circle(x + SHINE.dx, PIVOT_Y + LENGTH + SHINE.dy, SHINE.r), cls: `shine${i}`, light: true })),
    ],
  },
  act: PRINCIPLES,
}

void TIMING
