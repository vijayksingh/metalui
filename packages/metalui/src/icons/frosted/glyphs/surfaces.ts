import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, knock, outlineOf, partsOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SURFACES · click = a surface comes down over what is behind: a
 * frosted roller blind
 *
 *   rest     a window (the dark shape, its panes) with a frosted blind
 *            half down over it from its roller; a pull cord hangs from the
 *            blind's bar
 *   hover    the invitation: a hand tugs the cord, and the blind dips
 *   press    tugged further
 *
 *   click
 *    0–260ms  let go, the blind runs down over the window, gathering speed
 *     260ms   it meets the sill still moving: it bounces up a hair and
 *             settles; the cord swings. The window behind is soft and
 *             frosted under it: a layer over what is behind
 *
 *   selected  the blind down; the window only peeking out at its edge
 *   unselect  a tug, and the blind rolls back up to half
 *   leave     one quick slide home
 *   must not look like: a sheet on a phone (a diagram), a curtain, a
 *            projector screen
 *
 * One value is where the blind's bar is (`bar`, a y); the blind is cut
 * from the roller to there every frame (never scaled), its bar and cord
 * ride on it. The run down is aimed past the sill and caught there, so it
 * arrives moving and bounces.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  run: [0, 220], // ms: hand on `bar` (PRESS-length, aimed past the sill)
  sill: 260, // ms: caught at the sill: the bounce (knock), the cord's swing (knock), the glass's tap
}

/* the drawing (24 grid) */
const WINDOW = { x: 5, y: 3.6, w: 16.4, h: 17.6, r: 2.6 } // the dark window
const MULLION = 0.8 // the window's cross-bars, cut thin through the dark
const BLIND = { x: 3, w: 16.6, top: 3.2, r: 1.6 } // the frosted blind, from its roller
const ROLLER = { x: 2.6, y: 1.8, w: 17.4, h: 2, r: 1 } // the roller it hangs from
const HALF = 12 // the bar at rest: half down
const SILL = 20.2 // the bar, all the way down
const PAST = 1 // the run is aimed past the sill, so it arrives moving
const BOUNCE = -0.7 // it bounces up off the sill
const TUG = 0.9 // hover: the cord tugged, the blind dips
const BAR = { h: 1.2 } // the blind's bottom bar, in ink
const CORD = { len: 2.6, ring: 0.7, w: 0.6, x: 11.3 } // the pull cord and its ring
const SWING = 16 // degrees the cord swings when the blind stops
const GRIP = { stick: 0.15, tug: 0.2, over: 0.05, vary: 0.12 }
const RUN = { stick: 0.08, tug: 0.12, over: 0, vary: 0.1 } // a blind let go: it runs

const f = (n: number) => n.toFixed(3)
const blindAt = (bar: number) => box(BLIND.x, BLIND.top, BLIND.w, +f(Math.max(1, bar - BLIND.top)), BLIND.r)
/** the window: solid dark, its thin cross-bars cut through it (one plus-shaped hole, wound the other way) */
const windowPath = () => {
  const { x, y, w, h, r } = WINDOW, cx = x + w / 2, cy = y + h / 2, m = MULLION / 2, i = 2
  const [l, t, rr, b] = [x + i, y + i, x + w - i, y + h - i]
  const plus: [number, number][] = [[cx - m, t], [cx - m, cy - m], [l, cy - m], [l, cy + m], [cx - m, cy + m], [cx - m, b], [cx + m, b], [cx + m, cy + m], [rr, cy + m], [rr, cy - m], [cx + m, cy - m], [cx + m, t]]
  return box(x, y, w, h, r) + 'M' + plus.map(([px, py]) => `${f(px)} ${f(py)}`).join('L') + 'Z'
}

function surfaces(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { bar: M(HALF), swing: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, running: false }
    const outlineTo = outlineOf(root, blindAt(HALF))
    const riders = partsOf(root, '.fr-m-bar, .fr-m-cord, .fr-m-ring')
    const cord = partsOf(root, '.fr-m-cord, .fr-m-ring')
    const glass = glassOf(root)
    const paint = () => {
      const b = v.bar.get()
      outlineTo(blindAt(b))
      const dy = b - HALF
      for (const el of riders) el.style.transform = `translate(0px,${f(dy)}px)`
      for (const el of cord) el.style.transform = `translate(0px,${f(dy)}px) translate(${CORD.x}px,${HALF}px) rotate(${f(v.swing.get())}deg) translate(${-CORD.x}px,${-HALF}px)`
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // it meets the sill still moving: a bounce, the cord swings, the glass's tap
    v.bar.on('change', (b) => {
      if (!st.running || b < SILL) return
      st.running = false
      v.bar.jump(SILL)
      knock(v.bar, SILL + BOUNCE, SILL, PRESS, 0.4, opts)
      knock(v.swing, SWING, 0, OPEN, 0.6, opts)
      knock(v.depth, -0.08, 0, PRESS, 0.4, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // down stays down
    st.running = false
    go(v.bar, HALF, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: a tug, and the blind rolls back up to half
      st.on = false; st.running = false
      if (o.now) { v.bar.jump(HALF + TUG); return }
      hand(v.bar, SILL + TUG * 0.6, PRESS, o, GRIP)
      setTimeout(() => { if (!st.on) { go(v.bar, HALF + TUG, OPEN, 0.3, opts); knock(v.swing, -SWING * 0.6, 0, OPEN, 0.6, opts) } }, 90 * o.slow)
      return
    }
    if (st.running) return
    hand(v.bar, HALF + TUG, PRESS, o, GRIP) // the cord tugged: the blind dips
    return
  }
  if (to === 'press') { if (!st.on) hand(v.bar, HALF + TUG * 1.5, PRESS, o, GRIP); return }
  if (to === 'on') {
    if (st.on) return // the release of a press on the drawn blind
    st.on = true
    if (o.now) { v.bar.jump(SILL); return }
    st.running = true
    hand(v.bar, SILL + PAST, PRESS, o, RUN) // let go: it runs down over the window, fast (PRESS-length: the hand stretches it to ~210 ms)
  }
}

const SURFACES: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: surfaces,
}

// a window (dark, its panes) behind a frosted roller blind half down; the roller, the blind's bar, its cord
export const icon: Icon = {
  drawing: {
    back: [windowPath()],
    glass: blindAt(HALF),
    marks: [
      { d: box(ROLLER.x, ROLLER.y, ROLLER.w, ROLLER.h, ROLLER.r), free: true },
      { d: box(BLIND.x + 0.4, HALF - BAR.h, BLIND.w - 0.8, BAR.h, BAR.h / 2), cls: 'bar', free: true },
      { d: `M${CORD.x} ${HALF}V${HALF + CORD.len}`, w: CORD.w, cls: 'cord', free: true },
      { d: circle(CORD.x, HALF + CORD.len + CORD.ring, CORD.ring), w: CORD.w, cls: 'ring', free: true },
    ],
  },
  act: SURFACES,
}

void TIMING
