import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, partsOf, go, follow, rigOf, M, home } from '../kit'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * STANDARDS — clicking it checks the work against the rules
 *
 *   object    a glass set square standing on a dark ruler. The ruler
 *             carries the scale: notches along its top edge, SCALE apart
 *   driver    the slide along the ruler, and the lift off its edge.
 *             Everything else follows from those two
 *   drag      the square leans with its speed, as a thing pushed along
 *             a straightedge does: its top lags behind its base
 *   hover     a preview: the square lifts off the edge and slides along
 *             it, partway to the next mark
 *   press     pressed down flush on the ruler: the ruler sharpens
 *             through the glass, the shadow tucks in
 *   click     it snaps on to the next mark and seats flush; the ruler
 *             takes the knock, and the landing draws a check on the
 *             glass: it meets the standard
 *   selected  the check stays, the square sits on its mark
 *   unselect  the check undraws
 *   leave     one quick slide home
 * ───────────────────────────────────────────────────────── */

/* the scale both share */
const SCALE = 2.5 // the distance between the ruler's marks: big enough that a snap of one mark reads at icon size
const PEEK = 1.6 // hover: how far the square slides, over half a mark: between marks, not yet on one
const SNAP = SCALE // click: it snaps on to the next mark

/* the lift off the ruler's edge (positive is up, away from it) */
const LIFT_HOVER = 0.6 // hover: held a little off the edge while it slides
const LIFT_PRESS = -0.25 // press: pushed down on to it
const DEPTH_UP = 0.3 // how much the glass stands off the back per unit of lift
const DEPTH_DOWN = 0.75 // and how much it sharpens per unit pressed down

/* the drag */
const LEAN = 0.3 // degrees of lean per unit/s of slide speed
const LEAN_MAX = 3 // never more than this: it is a square, not a pendulum
const LEAN_BOUNCE = 0.4 // the lean overshoots once as the square stops

/* the snap */
const ARRIVED = 0.04 // within this of its mark, the square has hit it
const KNOCK = 0.94 // the ruler's squash as the square seats on it

/* the drawing (24 grid) */
const LEG = 14 // the square's two legs
const CORNER = { x: 3, y: 18.5 } // its right angle, at the bottom left: half a slide left of the middle, so rest and selected sit either side of it
const PIVOT = { x: CORNER.x + LEG / 2, y: CORNER.y } // it leans about the middle of its base
/** the window: the square's own shape, every edge moved in by INSET (top, right angle, right), in the same order */
const INSET = 2.4
const WINDOW: [number, number][] = (() => {
  const x = CORNER.x + INSET, y = CORNER.y - INSET
  const k = INSET * (1 + Math.SQRT2) // how much shorter each inner leg is than the square's
  return [[x, y - (LEG - k)], [x, y], [x + (LEG - k), y]]
})()
const RULER = { x: 2, y: 14.25, w: 20, h: 5.5, r: 1.2 } // with the square, spans 4.5–19.75: the middle of the grid

/** a polygon with each corner rounded by its own radius: the corner is cut back that far along both edges and joined on a curve */
function rounded(pts: [number, number][], radii: number[]) {
  const n = pts.length
  const at = (i: number) => pts[(i + n) % n]
  const toward = ([ax, ay]: [number, number], [bx, by]: [number, number], d: number): [number, number] => {
    const l = Math.hypot(bx - ax, by - ay)
    return [ax + ((bx - ax) * d) / l, ay + ((by - ay) * d) / l]
  }
  const f = (p: [number, number]) => `${p[0].toFixed(3)} ${p[1].toFixed(3)}`
  return pts.map((p, i) => {
    const a = toward(p, at(i - 1), radii[i]), b = toward(p, at(i + 1), radii[i])
    return `${i === 0 ? 'M' : 'L'}${f(a)}Q${f(p)} ${f(b)}`
  }).join('') + 'Z'
}

/** the ruler: a bar with round-bottomed notches cut down into its top edge, a long one every second mark */
function ruler(notches: { x: number; long: boolean }[]) {
  const { x, y, w, h, r } = RULER
  const half = 0.35 // a notch's half-width
  const cut = notches.map((n) => `H${n.x - half}V${y + (n.long ? 2.1 : 1.3) - half}a${half} ${half} 0 0 0 ${half * 2} 0V${y}`).join('')
  return `M${x + r} ${y}${cut}H${x + w - r}a${r} ${r} 0 0 1 ${r} ${r}V${y + h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${x + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}z`
}
// the ruler's marks, SCALE apart, seen beyond the square's slope; a long one every second mark
const RULER_MARKS = [12, 14, 16, 18, 20].map((x, i) => ({ x, long: i % 2 === 0 }))

function standards(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { slide: M(), lift: M(), lean: M(), knock: M(1), check: M() }
    const square = partsOf(root, '.fr-glass'), back = partsOf(root, '.fr-back')
    const check = root.querySelector<SVGGElement>('.fr-m-check')
    const tick = check?.querySelector('path')
    tick?.setAttribute('pathLength', '1')
    if (tick) tick.style.strokeDasharray = '1'
    const glass = glassOf(root)
    const st = { seated: false, snapping: false }
    const opts: Opts = { slow: o.slow, now: false }
    const paint = () => {
      const lift = v.lift.get()
      for (const el of square) el.style.transform = `translate(${v.slide.get()}px,${-lift}px) translate(${PIVOT.x}px,${PIVOT.y}px) rotate(${v.lean.get()}deg) translate(${-PIVOT.x}px,${-PIVOT.y}px)`
      // the ruler squashes down on to its own bottom edge when the square lands
      for (const el of back) el.style.transform = `translate(0px,${RULER.y + RULER.h}px) scale(1,${v.knock.get()}) translate(0px,${-(RULER.y + RULER.h)}px)`
      const c = v.check.get()
      if (check) check.setAttribute('opacity', c > 0.001 ? '1' : '0')
      if (tick) tick.style.strokeDashoffset = String(1 - c)
      glass(lift > 0 ? lift * DEPTH_UP : lift * DEPTH_DOWN)
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // pushed along, the top lags behind the base: sliding right it leans back to the left
    follow(v.slide, v.lean, (_, speed) => Math.max(-LEAN_MAX, Math.min(LEAN_MAX, -speed * LEAN)), PRESS, LEAN_BOUNCE, opts)
    // it hits its mark: the ruler takes the knock, and the landing draws the check
    v.slide.on('change', (s) => {
      if (!st.snapping || Math.abs(s - SNAP) > ARRIVED) return
      st.snapping = false
      v.knock.jump(KNOCK)
      go(v.knock, 1, OPEN, 0.45, opts)
      go(v.check, 1, OPEN, 0, opts)
    })
    return { v, st, opts }
  })
  const { v, st } = r
  r.opts.slow = o.slow
  const wasSeated = st.seated
  st.snapping = false
  if (home(to)) {
    st.seated = false
    go(v.slide, 0, HOME, 0, o); go(v.lift, 0, HOME, 0, o); go(v.check, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    // back from selected, it stays on its mark and only lifts; the check goes
    st.seated = false
    go(v.slide, wasSeated ? SNAP : PEEK, OPEN, 0.2, o)
    go(v.lift, LIFT_HOVER, OPEN, 0.3, o)
    go(v.check, 0, HOME, 0, o)
  }
  if (to === 'press') go(v.lift, LIFT_PRESS, PRESS, 0, o)
  if (to === 'on') {
    st.seated = true
    if (o.now) { v.slide.jump(SNAP); v.lift.jump(0); v.check.jump(1); return }
    go(v.lift, 0, PRESS, 0.3, o)
    if (Math.abs(v.slide.get() - SNAP) <= ARRIVED) return void go(v.check, 1, OPEN, 0, o)
    st.snapping = true
    go(v.slide, SNAP, PRESS, 0.3, o)
  }
}

const STANDARDS: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: standards,
}

// standards: a glass set square standing on a marked ruler
export const icon: Icon = {
  drawing: {
    back: [ruler(RULER_MARKS)],
    // the square: the right angle at the bottom left, its acute corners rounded tighter than the square one
    // and the window every real set square has, cut through the glass (wound the other way, so it is a hole):
    // its crisp inner edge is what gives the pale square its shape
    glass:
      rounded([[CORNER.x, CORNER.y - LEG], [CORNER.x, CORNER.y], [CORNER.x + LEG, CORNER.y]], [1.2, 1.6, 1.2]) +
      rounded([WINDOW[0], WINDOW[2], WINDOW[1]], [0.7, 0.7, 0.9]),
    marks: [
      // meets the standard: the check the landing draws, in the window
      { d: `M${WINDOW[1][0] + 0.9} ${WINDOW[1][1] - 1.9}L${WINDOW[1][0] + 2} ${WINDOW[1][1] - 0.9}L${WINDOW[1][0] + 3.7} ${WINDOW[1][1] - 3.1}`, w: 1.5, cls: 'check', hidden: true },
    ],
  },
  act: STANDARDS,
}
