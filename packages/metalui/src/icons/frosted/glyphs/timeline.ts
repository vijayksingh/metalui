import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, knock, outlineOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import { tweenOf } from '../time'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * TIMELINE · click = pull the tape out, and lock it there
 *
 *   object   a glass tape-measure case, its dark coiled tape blurred through
 *            the glass, a little tape and its hook out at the side
 *   driver   the hook, pulled by a hand. Pulling it is what unwinds the coil
 *            (it shrinks) and runs the marks out; the lock is what holds it.
 *            Letting go is what zips it back, and the hook hitting the case
 *            is what jolts it. Without the coil it would be a bar growing (the
 *            look-alike to avoid: a progress bar)
 *
 * rest     the case, its coil blurred inside, the lock at its mouth, the
 *          tape's hook just out
 * hover    the hook is pulled out a little
 * press    the hook is gripped: the glass sharpens
 *
 * click
 *    0ms   a hand pulls the tape out across the tile, the marks running out
 *          with it, the coil inside shrinking, the case dragged back a little
 *  end     the lock at the tape's mouth presses down: it holds there
 *
 * selected  the tape out to the edge, locked
 * press on selected  the case gives
 * unselect (lands on hover)  the lock slides back and the tape zips home,
 *          quick and gathering speed; the hook snaps against the case and the
 *          case jolts
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  tease: OPEN, // hover: the hook pulled out a little, and back
  pull: OPEN, // the pull, as a hand does it (hand() runs it 1.6 times longer)
  lock: PRESS, // the lock sliding across
  zip: PRESS, // the tape zipping home: a tween that eases in, gathering speed
}
const GRIP = { stick: 0.15, tug: 0.12, over: 0.02 } // a tape: a catch as the spring takes the strain, then it pays out

const f = (n: number) => +n.toFixed(3)
const CASE = { x: 2.4, y: 4.8, s: 12.6, r: 3.8 } // the glass case
const COIL = { cx: 8.7, cy: 11.1, r: 4.6, spent: 1.8 } // the dark coiled tape inside, and how much it shrinks paying out (no mark at its hub: a ring read as a camera's lens, a dot as an eye)
const TAPE = { from: 9, y: 14.2, h: 3, r: 0.3 } // the tape: from the coil's bottom out of the case
const HOOK = { w: 1.2, y: 12.8, h: 5.8, r: 0.4 } // the hook at its end
const OUT = { rest: 17.8, tease: 19.6, full: 22 } // the hook's x: just out, teased, pulled out to the edge
const DRAG = 1.2 // the case dragged back by the pull
const TICK = { from: CASE.x + CASE.s + 0.6, step: 1.6, h: 1.2, w: 0.4 } // the marks on the tape outside the case
const LOCK = { x: 10.8, y: 10.4, w: 2.8, h: 1.4, slide: 1.6 } // the lock at the tape's mouth, at the case's edge, pressing down onto the tape to hold (on the top it read as a camera's shutter, on the face as an eye)
const JOLT = 0.7 // the case's knock when the hook snaps home
const PRESS_DEPTH = -0.1

const caseD = (dx: number) => box(CASE.x + dx, CASE.y, CASE.s, CASE.s, CASE.r)
/** the tape out to x (the hook's left), with the case at dx: the coil, the run of tape, the hook */
const tapeD = (x: number, dx: number, k: number) =>
  circle(COIL.cx + dx, COIL.cy, f(COIL.r - COIL.spent * k)) + box(TAPE.from + dx, TAPE.y, f(x - TAPE.from - dx + 0.2), TAPE.h, TAPE.r) + box(x, HOOK.y, HOOK.w, HOOK.h, HOOK.r)
/** the marks, counted back from the hook, so they run out with it */
const ticksD = (x: number, dx: number) => {
  let d = ''
  for (let t = x - 1.2; t >= TICK.from + dx; t -= TICK.step) d += `M${f(t)} ${TAPE.y + 0.2}V${f(TAPE.y + 0.2 + TICK.h)}`
  return d || `M${x} ${TAPE.y}h0`
}
const lockD = (dx: number, k: number) => box(f(LOCK.x + dx), f(LOCK.y + LOCK.slide * k), LOCK.w, LOCK.h, LOCK.h / 2)

function timeline(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { x: M(OUT.rest), lock: M(), jolt: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false }
    const outline = outlineOf(root, caseD(0))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const ticks = paths('ticks'), lock = paths('lock')
    const tape = root.querySelectorAll<SVGPathElement>('.fr-b-tape')
    const glass = glassOf(root)
    const paint = () => {
      const x = v.x.get(), k = (x - OUT.rest) / (OUT.full - OUT.rest), dx = f(-DRAG * Math.max(0, k) + v.jolt.get())
      outline(caseD(dx))
      for (const p of tape) p.setAttribute('d', tapeD(x, dx, Math.max(0, k)))
      for (const p of ticks) p.setAttribute('d', ticksD(x, dx))
      for (const p of lock) p.setAttribute('d', lockD(dx, v.lock.get()))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  if (home(to)) {
    st.on = false
    go(v.x, OUT.rest, HOME, 0, opts)
    for (const x of [v.lock, v.jolt, v.depth]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the lock slides back and the tape zips home; the hook snaps against the case
      st.on = false
      go(v.lock, 0, TIMING.lock, 0, opts)
      if (o.now) { v.x.jump(OUT.rest); return }
      const { duration } = tweenOf(TIMING.zip, 'easeIn')
      animate(v.x, OUT.rest, { duration: duration * opts.slow, ease: 'easeIn' }).then(() => {
        if (!st.on) knock(v.jolt, JOLT, 0, OPEN, 0.5, opts) // snap: the case jolts
      })
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    go(v.x, OUT.tease, TIMING.tease, 0.3, opts)
  }
  if (to === 'press') {
    if (st.on) { knock(v.depth, PRESS_DEPTH, 0, PRESS, 0.5, opts); return } // locked, the case only gives
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.x.jump(OUT.full); v.lock.jump(1); return }
    hand(v.x, OUT.full, TIMING.pull, opts, GRIP).then(() => { if (st.on) go(v.lock, 1, TIMING.lock, 0.3, opts) }) // pulled out, then locked
  }
}

const TIMELINE: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: timeline,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: tapeD(OUT.rest, 0, 0), cls: 'tape' }],
    glass: caseD(0),
    marks: [
      { d: lockD(0, 0), cls: 'lock' },
      { d: ticksD(OUT.rest, 0), w: TICK.w, cls: 'ticks', light: true, free: true },
    ],
  },
  act: TIMELINE,
}
