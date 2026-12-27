import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * CINEMAGRAPH · click = one thing in a still picture comes alive
 *
 *   rest     a glass photo card over the sun (the dark disc peeking out
 *            behind it), calm water a flat line across it
 *   hover    the invitation: the water stirs at its left edge, the only
 *            thing in the picture that does
 *   press    held there
 *
 *   click
 *    0–420ms  a ripple runs along the water from left to right and leaves
 *             it moving behind it; the sun and the card never stir: the
 *             stillness is the point
 *
 *   selected  the water alive (waved), everything else still
 *   unselect  the water calms back to its flat line
 *   leave     one quick slide home
 *   must not look like: Sound's waveform, a loader, a wave emoji
 *
 * One value is the ripple's front (`front`, an x along the water): the
 * water is waved where the front has passed and flat ahead of it, so the
 * ripple is what brings it alive. Nothing else in the picture is rigged.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  run: [0, 420], // ms: hand on `front` across the water (OPEN): a ripple, not a machine
  calm: 'unselect: `alive` to 0 (OPEN), the water lies flat',
}

/* the drawing (24 grid) */
const CARD = { x: 2.8, y: 6.4, w: 15, h: 14.6, r: 3.2 } // the glass photo card
const SUN = { x: 15.8, y: 7.4, r: 5.4 } // the dark is the sun itself: a disc behind the photo, peeking out at its top right
const WATER = { y: 15.6, x0: 5, x1: 15.6, w: 1.3, amp: 0.75, k: 1.35 } // the water line: its height, its ends, its stroke, a wave's height and tightness
const FRONT_SOFT = 1.6 // the ripple's front is this soft: the water comes alive over this width
const STIR = WATER.x0 + 2.2 // hover: how far the front gets, at the left edge
const N = 40 // points along the water
const GRIP = { stick: 0.05, tug: 0.1, over: 0, vary: 0.1 }

const f = (n: number) => n.toFixed(3)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))

/** the water: waved behind the front, flat ahead of it */
const waterAt = (front: number, alive: number) => {
  const pts: string[] = []
  for (let i = 0; i <= N; i++) {
    const x = WATER.x0 + ((WATER.x1 - WATER.x0) * i) / N
    const on = clamp((front - x) / FRONT_SOFT + 0.5) * alive
    pts.push(`${f(x)} ${f(WATER.y + WATER.amp * on * Math.sin((x - WATER.x0) * WATER.k))}`)
  }
  return 'M' + pts.join('L')
}

function cinemagraph(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { front: M(WATER.x0 - FRONT_SOFT), alive: M(1), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false }
    const water = [...root.querySelectorAll<SVGPathElement>('.fr-m-water')]
    const glass = glassOf(root)
    const paint = () => {
      const d = waterAt(v.front.get(), v.alive.get())
      for (const e of water) e.setAttribute('d', d)
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now
  const OFF = WATER.x0 - FRONT_SOFT, ALL = WATER.x1 + FRONT_SOFT

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // the water stays alive
    go(v.front, OFF, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the water calms flat; then the front waits at the left edge again (the hover)
      st.on = false
      go(v.alive, 0, OPEN, 0, o)
      setTimeout(() => { if (!st.on) { v.front.jump(OFF); v.alive.jump(1); hand(v.front, STIR, OPEN, opts, GRIP) } }, 300 * o.slow)
      return
    }
    hand(v.front, STIR, OPEN, o, GRIP) // the water stirs at its left edge
    return
  }
  if (to === 'press') { go(v.depth, -0.05, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) return // the release of a press on the living picture
    st.on = true
    v.alive.jump(1)
    if (o.now) { v.front.jump(ALL); return }
    hand(v.front, ALL, OPEN, o, GRIP) // the ripple runs across and leaves the water moving
  }
}

const CINEMAGRAPH: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: cinemagraph,
}

// a glass photo card with a flat water line, over a dark sun
export const icon: Icon = {
  drawing: {
    back: [circle(SUN.x, SUN.y, SUN.r)],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      { d: waterAt(WATER.x0 - FRONT_SOFT, 1), w: WATER.w, cls: 'water' },
    ],
  },
  act: CINEMAGRAPH,
}

void TIMING
