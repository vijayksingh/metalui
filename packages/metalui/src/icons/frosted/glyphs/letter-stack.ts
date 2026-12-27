import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, rigOf, M, home, STAGGER } from '../kit'
import type { Icon } from '../types'
import { tube, type Seg } from './material'

/* ─────────────────────────────────────────────────────────
 * STACKED LETTER · click = the sign-painted letter stacks up deep, layer after layer
 *
 *   rest     a big cursive e, its face glass; behind it, dark, two painted layers stepped down and to the right, so the
 *            letter stands a little off the wall
 *   hover    the invitation: the layers ease apart, the letter lifting off the wall
 *   press    pressed flat: the layers slide in under the face
 *   click
 *    0ms      the first layer steps out deep (OPEN, a bounce)
 *    +STAGGER the second follows, deeper still: the letter stands out like a painted sign
 *   selected  the deep stack
 *   unselect  the layers fold back in to the shallow rest, the last one first
 *   leave     one quick slide home
 *   must not look like: Copy (cards), a shadow, a 3D button
 *
 * Values: `a` and `b`, how far each layer stands out (1 at rest), `depth` the glass's standoff.
 * ───────────────────────────────────────────────────────── */

const TIMING = { step: OPEN, gap: STAGGER, home: HOME } // each layer on its own spring, a beat apart

const E: Seg[] = [
  [[3.4, 14.2], [7.8, 13.2], [14.6, 10.8], [13.2, 6.8]], // into the eye
  [[13.2, 6.8], [11.8, 3], [4.8, 4.6], [5, 10.6]], // round it
  [[5, 10.6], [5.2, 16.6], [11.8, 18.4], [18.4, 14.2]], // and out
]
const W = 3.6 // the letter's face
const STEP = 1.25 // each painted layer stands this much down and to the right of the one in front
const POSE = { hover: 1.35, press: 0.35, deep: 2.1 } // how far the layers stand out, as a share of STEP
const BOUNCE = 0.45

function stack(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { a: M(1), b: M(1), depth: M() }
    const st = { on: false }
    const glass = glassOf(root)
    const A = [...root.querySelectorAll<SVGElement>('.fr-b-near')], B = [...root.querySelectorAll<SVGElement>('.fr-b-far')]
    for (const el of [...A, ...B]) el.style.transformBox = 'view-box'
    // a layer is drawn at its rest place; it moves by how much further (or nearer) it stands
    const paint = () => {
      const a = (v.a.get() - 1) * STEP, b = (v.b.get() - 1) * STEP * 2
      for (const el of A) el.style.transform = `translate(${a.toFixed(3)}px,${a.toFixed(3)}px)`
      for (const el of B) el.style.transform = `translate(${b.toFixed(3)}px,${b.toFixed(3)}px)`
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st }
  })
  const { v, st } = r
  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return
    go(v.a, 1, HOME, 0, o); go(v.b, 1, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0.12, OPEN, 0.3, o)
    if (st.on) { st.on = false; go(v.b, POSE.hover, OPEN, 0, o); setTimeout(() => go(v.a, POSE.hover, OPEN, 0, o), o.now ? 0 : STAGGER * o.slow); return } // fold back, the far one first
    go(v.a, POSE.hover, OPEN, 0.3, o); go(v.b, POSE.hover, OPEN, 0.3, o)
    return
  }
  if (to === 'press') {
    go(v.depth, -0.15, PRESS, 0, o)
    if (!st.on) { go(v.a, POSE.press, PRESS, 0, o); go(v.b, POSE.press, PRESS, 0, o) }
    return
  }
  if (to === 'on') {
    go(v.depth, 0.3, OPEN, 0.3, o)
    if (st.on) return
    st.on = true
    go(v.a, POSE.deep, OPEN, BOUNCE, o) // the first layer steps out
    setTimeout(() => { if (st.on) go(v.b, POSE.deep, OPEN, BOUNCE, o) }, o.now ? 0 : STAGGER * o.slow) // and the next, a beat after
  }
}

const STACK: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: stack,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: tube(E, W, STEP * 2, STEP * 2), cls: 'far', shade: 0.82 }, { d: tube(E, W, STEP, STEP), cls: 'near' }],
    glass: tube(E, W),
    marks: [],
  },
  act: STACK,
}

void TIMING
