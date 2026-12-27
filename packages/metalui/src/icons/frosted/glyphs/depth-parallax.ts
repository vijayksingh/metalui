import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, partsOf, rigOf, M, home } from '../kit'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * DEPTH PARALLAX · click = the camera moves, and the near things move most
 *
 *   rest     a landscape in three layers: dark mountains far back, a glass
 *            hill in the middle, an ink tree nearest
 *   hover    the invitation: the camera eases a hair to the side; the
 *            layers part, each by its depth
 *   press    held there
 *
 *   click
 *    0–360ms  the camera pans: the tree slides furthest, the hill less,
 *             the mountains least; they settle with a little give
 *
 *   selected  panned: the layers spread by depth
 *   unselect  the camera pans back; the layers close up
 *   leave     one quick slide home
 *   must not look like: Copy's duplicate, a stack of cards dealt, Versions
 *
 * One value is the camera (`cam`); each layer's slide is the camera times
 * its nearness, so the depth is the only reason they move differently.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  pan: [0, 360], // ms: go on `cam` (OPEN, a little bounce)
}

/* the drawing (24 grid) */
// a landscape in three layers: dark mountains far back, a glass hill in the middle, an ink tree nearest
const FAR = 'M1.6 15.6L6.6 6.2L9.8 10.4L14.2 3.2L18.4 9.6L20.8 6.8L23.2 10.6V15.6Z' // the mountains
const MID = 'M1.6 21.4V14.8C5.4 10.6 9.4 10 13.4 12.6C16.4 14.6 19.2 14 22.4 11.6V18.4Q22.4 21.4 19.4 21.4H4.6Q1.6 21.4 1.6 18.4Z' // the hill: the glass
const NEAR = { x: 16.6, base: 21.4, w: 5.6, h: 8.2, trunk: 1.2 } // the tree, nearest, standing in front of the hill
const tree = () => {
  const { x, base, w, h, trunk } = NEAR, top = base - h, crown = base - 2.4
  return `M${x} ${top}L${x + w / 2} ${crown}H${x + trunk / 2}V${base}H${x - trunk / 2}V${crown}H${x - w / 2}Z`
}
const DEPTH = { far: 0.15, mid: 0.45, near: 1 } // how much of the camera's move each layer takes: the nearer, the more
const PAN = -4.2 // the camera's move: the near card slides this far (to the left): far enough that the depth difference reads
const PEEK = 0.22 // hover: the camera eases this share of the way

const f = (n: number) => n.toFixed(3)

function depthParallax(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { cam: M(), depth: M() }
    const st = { on: false }
    const far = partsOf(root, '.fr-back'), mid = partsOf(root, '.fr-glass'), near = partsOf(root, '.fr-m-near')
    const glass = glassOf(root)
    const paint = () => {
      const c = v.cam.get() * PAN
      for (const el of far) el.style.transform = `translate(${f(c * DEPTH.far)}px,0px)`
      for (const el of mid) el.style.transform = `translate(${f(c * DEPTH.mid)}px,0px)`
      for (const el of near) el.style.transform = `translate(${f(c * DEPTH.near)}px,0px)`
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st }
  })
  const { v, st } = r

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // panned stays panned
    go(v.cam, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; go(v.cam, PEEK, OPEN, 0.25, o); return } // unselect: the camera pans back (to the hover's peek)
    hand(v.cam, PEEK, OPEN, o, { stick: 0.05, tug: 0.1, over: 0, vary: 0.1 }) // the layers part, each by its depth
    return
  }
  if (to === 'press') { go(v.depth, -0.05, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) return // the release of a press on the panned layers
    st.on = true
    if (o.now) { v.cam.jump(1); return }
    go(v.cam, 1, OPEN, 0.25, o) // the camera pans
  }
}

const DEPTH_PARALLAX: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: depthParallax,
}

// a landscape at three depths: dark mountains, the glass hill, an ink tree
export const icon: Icon = {
  drawing: {
    back: [FAR],
    glass: MID,
    marks: [{ d: tree(), cls: 'near', free: true }],
  },
  act: DEPTH_PARALLAX,
}

void TIMING
