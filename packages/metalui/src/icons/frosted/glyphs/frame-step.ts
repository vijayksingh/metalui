import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, knock, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * FRAME STEP · click = one frame on: a projector's claw
 *
 *   rest     a glass film strip running across a dark gate: sprocket
 *            holes along its top and bottom, frame windows between them,
 *            each frame the same small drawing a step further on (a ball
 *            rising); a claw waits above the strip
 *   hover    the invitation: the claw drops into a sprocket hole
 *   press    it takes up the slack: the strip is drawn a hair
 *
 *   click
 *      0ms   the claw yanks the strip one frame along: a projector's
 *            pull, fast, and a dead stop
 *    120ms   the stop: the strip is pinned (the glass takes the jolt), the
 *            next drawing sits in the gate; the claw lifts out and goes
 *            back to wait
 *
 *   selected  one frame on: the next drawing in the gate
 *   press while selected  the strip is held
 *   unselect  the claw drops in the frame behind and pushes the strip
 *             back one frame, and stays in its hole (the hover pose)
 *   leave     the claw lifts out
 *   must not look like: a scroll bar, a carousel, a timeline scrubber
 *
 * One value is where the strip is (`pos`, in frames); every window,
 * hole and drawing on it is drawn from that and cut to the glass, so the
 * strip runs on past its ends. The claw is two values, how far down it
 * is and how far along; the pull moves the claw and the strip together,
 * because the claw is what moves the strip.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  pull: [0, 120], // ms: claw and strip together (PULL_MS, a sharp ease: fast, then a dead stop)
  pinned: 120, // ms: the pull's end (caught): the jolt (knock); the claw lifts out (PRESS), then goes back along (PRESS) once it is out
}

/* the drawing (24 grid) */
const STRIP = { x: 1.2, y: 6.6, w: 21.6, h: 10.8, r: 1.8 } // the glass film strip
const MID = { x: 12, y: STRIP.y + STRIP.h / 2 } // the gate's middle: the frame being shown
const GATE = { x: 6.8, y: 5, w: 10.4, h: 14, r: 2.2 } // the dark gate behind the strip, a frame's window, peeking just past its edges
const PITCH = 6.6 // one frame along the strip
const SLOTS = [-2, -1, 0, 1, 2, 3] // frames drawn, by place from the gate (positive: to the right, still to come)
const WINDOW = { w: 5.2, h: 5.6, r: 0.9, line: 0.55 } // a frame's window
const HOLE = { w: 1.3, h: 1.1, r: 0.35, inset: 0.75, apart: 1.7 } // sprocket holes: two a frame, along the top and the bottom
const BALL = { r: 1.15, rise: 1.15 } // the drawing: a ball, a step higher on each frame to come
const CLAW = { top: 3, elbow: 4.4, reach: 1.8, w: 1.1, hook: 0.8, down: 1.6 } // a short arm angled in from above, its hooked tip; how far it drops into a hole
const PULL_MS = 120
const PULL_EASE = [0.65, 0, 0.25, 1] as const // a projector's pull: fast, then a dead stop at the pin
const SLACK = 0.06 // press: the strip drawn this share of a frame
const JOLT = -0.06 // the glass, pinned

const f = (n: number) => n.toFixed(3)
/** the frame at slot k, the strip moved on by pos frames: its middle x */
const xOf = (k: number, pos: number) => MID.x + (k - pos) * PITCH
const holeY = { top: STRIP.y + HOLE.inset, bottom: STRIP.y + STRIP.h - HOLE.inset - HOLE.h }
const CLAW_X = MID.x + PITCH - HOLE.apart / 2 // over the first top hole of the frame to come
/** the claw, `dx` frames back toward the gate, dropped `dy` of the way into its hole */
const clawPath = (dx: number, dy: number) => {
  const x = CLAW_X - dx * PITCH, tip = holeY.top + HOLE.h / 2 - CLAW.down + dy * CLAW.down
  return `M${f(x + CLAW.reach)} ${f(CLAW.top + dy * CLAW.down)}L${f(x)} ${f(CLAW.elbow + dy * CLAW.down)}V${f(tip)}H${f(x - CLAW.hook)}`
}
/** a frame's four sprocket holes, two along the top and two along the bottom */
const holesAt = (x: number) =>
  [-1, 1].flatMap((s) => [holeY.top, holeY.bottom].map((y) => box(+f(x + (s * HOLE.apart) / 2 - HOLE.w / 2), +f(y), HOLE.w, HOLE.h, HOLE.r))).join('')
const windowAt = (x: number) => box(+f(x - WINDOW.w / 2), +f(MID.y - WINDOW.h / 2), WINDOW.w, WINDOW.h, WINDOW.r)
const ballAt = (x: number, k: number) => circle(+f(x), +f(MID.y + 1.1 - BALL.rise * k), BALL.r)

function frameStep(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { pos: M(), hook: M(), along: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, run: 0 }
    const windows = SLOTS.map((_, i) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-win${i}`)])
    const holes = SLOTS.map((_, i) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-hole${i} path`)])
    const balls = SLOTS.map((_, i) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-ball${i}`)])
    const claw = [...root.querySelectorAll<SVGPathElement>('.fr-m-claw')]
    const glass = glassOf(root)
    const paint = () => {
      const p = v.pos.get()
      SLOTS.forEach((k, i) => {
        const x = xOf(k, p)
        for (const e of windows[i]) e.setAttribute('d', windowAt(x))
        for (const e of holes[i]) e.setAttribute('d', holesAt(x))
        for (const e of balls[i]) e.setAttribute('d', ballAt(x, k))
      })
      for (const e of claw) e.setAttribute('d', clawPath(v.along.get(), v.hook.get()))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  /** the claw moves the strip one frame, to `target` (1 on, 0 back), carried with it */
  const pull = (target: 0 | 1, then: () => void) => {
    const me = ++st.run
    const duration = (PULL_MS / 1000) * o.slow
    animate(v.along, target, { duration, ease: [...PULL_EASE] })
    animate(v.pos, target, { duration, ease: [...PULL_EASE] }).then(() => {
      if (st.run !== me) return
      knock(v.depth, JOLT, 0, PRESS, 0.4, opts) // pinned
      then()
    })
  }

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    go(v.hook, 0, HOME, 0, o) // the claw lifts out
    if (st.on) return // leaving keeps the frame
    st.run++
    go(v.pos, 0, HOME, 0, o); go(v.along, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the claw moves back over the frame behind, drops in, pushes the strip back one frame, and stays in
      st.on = false
      if (o.now) { st.run++; v.pos.jump(0); v.along.jump(0); v.hook.jump(1); return }
      const me = ++st.run
      go(v.along, 1, PRESS, 0, o)
      setTimeout(() => {
        if (st.run !== me) return
        go(v.hook, 1, PRESS, 0, opts)
        setTimeout(() => { if (st.run === me) pull(0, () => {}) }, 70 * o.slow)
      }, 80 * o.slow)
      return
    }
    if (v.pos.get() > 0.01 && v.pos.get() < 0.99) return // a pull still running
    go(v.hook, 1, PRESS, 0.35, o) // drops into a hole
    return
  }
  if (to === 'press') {
    go(v.depth, -0.06, PRESS, 0, o)
    if (st.on) return // the strip held
    go(v.hook, 1, PRESS, 0, o)
    go(v.pos, SLACK, PRESS, 0, o); go(v.along, SLACK, PRESS, 0, o) // the slack taken up
    return
  }
  if (to === 'on') {
    go(v.depth, 0, OPEN, 0.3, o)
    if (st.on) return // the release of a press on the held strip
    st.on = true
    if (o.now) { st.run++; v.pos.jump(1); v.along.jump(0); v.hook.jump(0); return }
    v.hook.jump(1)
    // the yank: one frame along; then the claw lifts out and goes back to wait
    pull(1, () => {
      go(v.hook, 0, PRESS, 0, opts)
      setTimeout(() => { if (st.on) go(v.along, 0, PRESS, 0, opts) }, 60 * o.slow)
    })
  }
}

const FRAME_STEP: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: frameStep,
}

// a film strip across a projector's gate, a claw above it
export const icon: Icon = {
  drawing: {
    back: [box(GATE.x, GATE.y, GATE.w, GATE.h, GATE.r)],
    glass: box(STRIP.x, STRIP.y, STRIP.w, STRIP.h, STRIP.r),
    marks: [
      ...SLOTS.map((k, i) => ({ d: windowAt(xOf(k, 0)), w: WINDOW.line, cls: `win${i}`, clip: true })),
      ...SLOTS.map((k, i) => ({ d: holesAt(xOf(k, 0)), cls: `hole${i}`, light: true, clip: true })),
      ...SLOTS.map((k, i) => ({ d: ballAt(xOf(k, 0), k), cls: `ball${i}`, clip: true })),
      { d: clawPath(0, 0), w: CLAW.w, cls: 'claw', free: true },
    ],
  },
  act: FRAME_STEP,
}

void TIMING
