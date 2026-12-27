import { animate } from 'motion'
import { springOf, tweenOf } from '../time'
import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, glassOf, partsOf, go, rigOf, M, home } from '../kit'
import { circle, box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SLOW — clicking it turns slow motion on
 *
 *   hover     a preview of time as it runs now: the hand ticks twice at
 *             normal pace. A tick is a short quick step on a stiff
 *             spring (it shudders a hair as it stops) and then a hold
 *   press     the crown goes down, and pushes the watch down with it:
 *             the glass sinks onto the back, sharp, its shadow tucked
 *   click     the crown catches on its latch and stays down, the watch
 *             springs back up, and the next tick does not snap: the same
 *             step, stretched, one long slow sweep that never stops to
 *             hold. Slow motion is on
 *   selected  the crown down, the hand resting where the sweep ended
 *   unselect  the crown pops up, and the hand flies back to twelve the
 *             way a stopwatch resets (the only time it turns backwards)
 *   leave     one quick slide home
 *
 * The crown drives the watch body; the click's release drives the
 * sweep; the hand's ticks are the watch running, the only thing that
 * moves on its own.
 * ───────────────────────────────────────────────────────── */

const PIVOT = { x: 12, y: 13.5 } // the hand's pivot: the middle of the face
const TICK = 30 // degrees one tick steps the hand: a twelfth of the dial, big enough to see at 24 px
const TICK_BOUNCE = 0.35 // a tick stops on a stiff spring and shudders a hair: a hand caught by the escapement
const TICK_EVERY = springOf(OPEN).visualDuration * 1000 // ms from one tick to the next: an icon opening's time, so two fit in a hover
const SWEEP = 2 * TICK // degrees of the slow sweep: the next ticks, run together into one long move
const SWEEP_TIME = SWEEP / TICK // in turns' time: each tick's quick step (PRESS, 4 f) stretched to a full turn's (TURN, 15 f), near 4x slower
const SWEEP_EASE: [number, number, number, number] = [0.45, 0, 0.55, 1] // in and out gently, steady between: no snap, no hold
const CROWN_TRAVEL = 1.6 // how far the crown sinks into the case, pressed
const LATCH = 0.85 // where the crown catches and stays, selected: still well down, a little up from the press
const BODY_TRAVEL = 0.5 // how far the crown's press pushes the whole watch down
const POP = 0.5 // the crown popping up off its latch: a bouncy spring, nothing holding it

const at = (n: number) => (n * Math.PI) / 180
/** a capsule from one point to another, `w` wide, with round ends: a pusher on the side of the case */
const capsule = (x1: number, y1: number, x2: number, y2: number, w: number) => {
  const a = Math.atan2(y2 - y1, x2 - x1), r = w / 2
  const nx = -Math.sin(a) * r, ny = Math.cos(a) * r
  const p = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`
  return `M${p(x1 + nx, y1 + ny)}L${p(x2 + nx, y2 + ny)}A${r} ${r} 0 0 0 ${p(x2 - nx, y2 - ny)}L${p(x1 - nx, y1 - ny)}A${r} ${r} 0 0 0 ${p(x1 + nx, y1 + ny)}Z`
}
/** a point on the dial, `r` from the pivot, `deg` clockwise from twelve */
const onDial = (r: number, deg: number) => [PIVOT.x + r * Math.sin(at(deg)), PIVOT.y - r * Math.cos(at(deg))] as const

function slow(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { crown: M(), push: M(), hand: M(), lift: M() }
    const crown = partsOf(root, '.fr-b-crown'), body = partsOf(root, '.fr-glass'), hand = partsOf(root, '.fr-m-hand')
    const glass = glassOf(root)
    const paint = () => {
      for (const el of crown) el.style.transform = `translate(0px,${v.crown.get() * CROWN_TRAVEL}px)`
      for (const el of body) el.style.transform = `translate(0px,${v.push.get() * BODY_TRAVEL}px)`
      for (const el of hand) el.style.transform = `translate(${PIVOT.x}px,${PIVOT.y}px) rotate(${v.hand.get()}deg) translate(${-PIVOT.x}px,${-PIVOT.y}px)`
      glass(v.lift.get() * 0.1 - v.push.get() * 0.15)
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // `rest` is where the hand is headed (ticks land on whole steps); `on` is whether slow motion is on
    return { v, st: { rest: 0, on: false, last: 'rest' as IconState, wait: undefined as undefined | { stop: () => void } } }
  })
  const { v, st } = r
  // the page passes through hover on the way from press to selected (and stays there when a click unselects)
  const fromPress = st.last === 'press'
  st.last = to
  // a state change cancels a tick still waiting to happen
  st.wait?.stop()
  st.wait = undefined
  const tickTo = (deg: number) => {
    const sp = springOf(PRESS, TICK_BOUNCE)
    animate(v.hand, deg, { ...sp, visualDuration: sp.visualDuration * o.slow })
  }
  const handHome = (t: typeof HOME, bounce: number) => {
    // a hand that went round more than once only goes back the part of a turn it is off by
    v.hand.jump(v.hand.get() % 360)
    st.rest = 0
    go(v.hand, 0, t, bounce, o)
  }

  if (home(to)) {
    st.on = false
    go(v.crown, 0, HOME, 0, o); go(v.push, 0, HOME, 0, o); go(v.lift, 0, HOME, 0, o)
    return handHome(HOME, 0)
  }
  if (o.now) {
    // a held state: the pose it ends in
    st.on = to === 'on'
    v.crown.jump(to === 'press' ? 1 : to === 'on' ? LATCH : 0)
    v.push.jump(to === 'press' ? 1 : 0)
    v.lift.jump(to === 'hover' ? 1 : 0)
    v.hand.jump(to === 'on' ? 2 * TICK + SWEEP : 2 * TICK)
    return
  }
  if (to === 'hover' && st.on) {
    // unselect: the crown pops up off its latch, and the hand flies back to twelve
    st.on = false
    go(v.crown, 0, OPEN, POP, o); go(v.push, 0, OPEN, 0.3, o); go(v.lift, 1, OPEN, 0, o)
    return handHome(PRESS, 0.2)
  }
  if (to === 'hover' && fromPress) {
    // the release of a click on its way to selected: the crown lets go, the hand does not tick
    go(v.crown, 0, PRESS, 0, o); go(v.push, 0, PRESS, 0, o)
    return
  }
  if (to === 'hover') {
    // the watch running: two ticks at normal pace, then it holds
    go(v.lift, 1, OPEN, 0, o); go(v.crown, 0, PRESS, 0.3, o); go(v.push, 0, PRESS, 0.3, o)
    st.rest = Math.round(st.rest / TICK) * TICK
    const first = st.rest + TICK, second = st.rest + 2 * TICK
    tickTo(first)
    // the second tick waits its turn on a clock of its own, so it does not cut the first one short
    st.wait = animate(0, 1, { duration: (TICK_EVERY / 1000) * o.slow, onComplete: () => { st.wait = undefined; tickTo(second) } })
    st.rest = second
    return
  }
  if (to === 'press') {
    // the crown goes down and pushes the watch with it; the hand is left where it is
    go(v.crown, 1, PRESS, 0, o); go(v.push, 1, PRESS, 0, o); go(v.lift, 0, PRESS, 0, o)
    return
  }
  if (to === 'on') {
    // the crown catches on its latch, the watch springs back up, and the next tick stretches into one slow sweep
    go(v.crown, LATCH, PRESS, 0.3, o); go(v.push, 0, OPEN, 0.3, o); go(v.lift, 0, OPEN, 0, o)
    // already on (a press on it that slid off without a click): the crown goes back to its latch, nothing more
    if (st.on) return
    st.on = true
    st.rest += SWEEP
    const tw = tweenOf(TURN, SWEEP_EASE)
    animate(v.hand, st.rest, { ...tw, duration: tw.duration * SWEEP_TIME * o.slow })
  }
}

const SLOW: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: slow,
}

const [dx, dy] = onDial(7.9, 45) // where the side pusher leaves the case
const [ex, ey] = onDial(10.3, 45) // and its end

// slow: a stopwatch, its crown and side pusher behind, its hand and quarter marks on the glass
export const icon: Icon = {
  drawing: {
      back: [
        { d: box(9.5, 2, 5, 2.6, 1.2), cls: 'crown' }, // the crown's cap
        { d: box(11, 4, 2, 2.4, 0.5), cls: 'crown' }, // its stem, into the case
        capsule(dx, dy, ex, ey, 2.2), // the side pusher at one-thirty
      ],
      glass: circle(PIVOT.x, PIVOT.y, 8.5),
      marks: [
        // the quarter marks at three, six and nine (twelve is where the hand rests)
        ...[90, 180, 270].map((deg) => { const [x, y] = onDial(6.8, deg); return { d: circle(x, y, 0.65) } }),
        { d: `M${PIVOT.x} ${PIVOT.y}V8.9`, w: 1.9, cls: 'hand' },
        { d: circle(PIVOT.x, PIVOT.y, 1.3) },
      ],
    },
  act: SLOW,
}
