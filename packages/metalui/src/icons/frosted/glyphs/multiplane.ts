import { type IconState, type Act, type Opts, PRESS, HOME, glassOf, go, hand, knock, partsOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * MULTIPLANE OCCLUSION · click = a layer passes in front and hides the change
 *
 *   rest     a pale circle on the dark card behind; the glass card (the
 *            near layer) beside it, overlapping its edge
 *   hover    the invitation: the glass leans in toward the circle
 *   press    held there
 *
 *   click
 *    0–200ms  the glass slides across in front of the circle and covers it
 *     200ms   covered: behind the frost, the circle becomes a star
 *   200–420   the glass slides back to its place and shows the change it
 *             hid; the card takes the knock as it arrives
 *
 *   selected  the star, the glass back in its place
 *   unselect  it passes again, and the star is a circle once more
 *   leave     one quick slide home
 *   must not look like: a wipe transition's bar, a slider, Compare
 *
 * One value is where the near layer is (`pass`); the swap behind it
 * happens when it is fully covered (caught, never timed), so the layer
 * passing is what hides the change.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  across: [0, 200], // ms: hand on `pass` to 1 (PRESS-length): in front of the circle
  swap: 200, // ms: covered (caught): the circle becomes the star
  back: [200, 420], // ms: go on `pass` to 0 (PRESS, a little bounce); arriving, the knock
}

/* the drawing (24 grid) */
const ARCH = 'M9.8 18.6V8.6A6 6 0 0 1 21.8 8.6V18.6Z' // the dark is an arched backdrop, a stage the near layer passes in front of
const CARD = { x: 2.6, y: 5.8, w: 12.6, h: 15.4, r: 3.2 } // the glass card: the near layer
const MARK = { x: 15.8, y: 10, r: 2.3 } // the pale shape on the dark card
const ACROSS = 6.4 // how far the near layer slides to cover it
const LEAN = 0.9 // hover: leaning in
const COVERED = 0.92 // the swap happens once the layer is this far across

const f = (n: number) => n.toFixed(3)
const star = (cx: number, cy: number, r: number) => {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const a = ((-90 + 36 * i) * Math.PI) / 180, rr = i % 2 ? r * 0.45 : r
    pts.push(`${f(cx + rr * Math.cos(a))} ${f(cy + 0.2 + rr * Math.sin(a))}`)
  }
  return 'M' + pts.join('L') + 'Z'
}
const SHAPES = [circle(MARK.x, MARK.y, MARK.r), star(MARK.x, MARK.y, MARK.r * 1.25)]

function multiplane(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { pass: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, shown: 0 as 0 | 1, want: 0 as 0 | 1, passing: false }
    const near = partsOf(root, '.fr-glass')
    const marks = [...root.querySelectorAll<SVGPathElement>('.fr-b-mark')]
    const glass = glassOf(root)
    const paint = () => {
      const p = v.pass.get()
      for (const el of near) el.style.transform = `translate(${f(p * ACROSS)}px,0px)`
      glass(v.depth.get() + 0.12 * Math.min(1, Math.max(0, p))) // passing, it stands off the card
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // fully in front: behind the frost, the shape changes; then the layer goes back and shows it
    v.pass.on('change', (p) => {
      if (!st.passing || p < COVERED) return
      st.passing = false
      st.shown = st.want
      for (const e of marks) e.setAttribute('d', SHAPES[st.shown])
      go(v.pass, 0, PRESS, 0.3, opts)
      setTimeout(() => knock(v.depth, -0.08, 0, PRESS, 0.4, opts), 180 * o.slow)
    })
    return { v, st, opts, marks }
  })
  const { v, st, opts, marks } = r
  opts.slow = o.slow; opts.now = o.now

  /** pass in front, change what is behind to `to`, come back */
  const passTo = (want: 0 | 1) => {
    st.want = want
    if (o.now) { st.shown = want; for (const e of marks) e.setAttribute('d', SHAPES[want]); v.pass.jump(0); return }
    st.passing = true
    hand(v.pass, 1.05, PRESS, o, { stick: 0.05, tug: 0.1, over: 0, vary: 0.1 })
  }

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (!st.passing) go(v.pass, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; passTo(0); return } // unselect: it passes again, back to the circle
    if (st.passing) return
    go(v.pass, LEAN / ACROSS, PRESS, 0.3, o) // leaning in
    return
  }
  if (to === 'press') { go(v.depth, -0.05, PRESS, 0, o); return }
  if (to === 'on') {
    if (st.on) return // the release of a press on the changed picture
    st.on = true
    passTo(1)
  }
}

const MULTIPLANE: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: multiplane,
}

// a pale circle on a dark card; the glass card beside it, the near layer
export const icon: Icon = {
  drawing: {
    back: [ARCH, { d: SHAPES[0], cls: 'mark', paper: true }],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [],
  },
  act: MULTIPLANE,
}

void TIMING
