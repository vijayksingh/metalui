import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, follow, knock, outlineOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * DESIGN · click = shape it
 *
 *   object    a shape selected in a design tool: a glass card with a
 *             square selection handle on three corners, its top right
 *             corner being edited, a dark shape (the layer under it)
 *             behind, about half under the glass. On the edited corner,
 *             a pen tool's curve handle: an anchor on the curve, a line,
 *             a round knob (at rest folded into a point on the corner)
 *   driver    only the knob is driven: how far it has been dragged out
 *             from the corner, along the corner's diagonal (reach)
 *   slack     the first HANDLE of reach only draws the handle out of
 *             its anchor; past that the line is taut, and the corner's
 *             radius is worked out from how much further the knob is
 *             pulled. The curve follows the knob, never a timer, and
 *             the anchor rides the curve's middle, so the line stretches.
 *             The other three corners round from the same driver at the
 *             same instant (no corner trails), stopping a little
 *             short of it, so the whole card rounds as one shape; the
 *             selection handles ride the middles of their corners' curves
 *   hover     the handle draws out from the anchor; the corner holds
 *   press     the knob is grabbed: it gives under the finger, the glass
 *             is pressed down onto the shape behind (it sharpens)
 *   click     the knob is dragged out, aimed past the curve it wants so
 *             it arrives moving; reaching the right curve it snaps: it
 *             is caught there, carries a little of its speed on into a
 *             short settle, and the knob squashes along the drag by how
 *             fast it was caught. The glass lifts with the drag's speed
 *   selected  the whole card rounded, the handle resting at its new place
 *   press while selected  the knob gives; the curve holds
 *   unselect  the knob springs back: the corner straightens to sharp
 *             first (the others back to the card's radius), then the
 *             slack line folds into the anchor
 *   leave     one quick slide home
 *
 * The glass's outline is rebuilt every frame from the radius (outlineOf),
 * never scaled, so the other corners keep their radius.
 * ───────────────────────────────────────────────────────── */

/* the drawing (24 grid) */
const CARD = { x: 3, y: 7, w: 14, h: 14, r: 3 } // the glass card; its selection handles reach 2.2–21.8, inside the live area. Its top right corner (17, 7) is the one being edited
const CORNER = { x: CARD.x + CARD.w, y: CARD.y }
const SHAPE = box(7.5, 3, 14, 14, 4) // the dark layer behind: its top right sits under the edited corner, so the knob is dragged over dark; it fills about half the card, so the glass reads as glass
const DIAG = Math.SQRT1_2 // the corner's diagonal, out toward the top right: (+DIAG, -DIAG)

/* the reach: how far the knob is from the corner along the diagonal */
const HANDLE = 2.2 // hover: the handle drawn out this far. Past it the line is taut and pulls the curve
const SELECTED = 4.2 // selected: the knob's resting place, over the dark layer
const PAST = 1.6 // the drag aims this far beyond SELECTED, so it is still moving when the curve catches it
const R_SHARP = 0.6 // the corner at rest: sharp, but not a knife edge
const R_PER_REACH = 2.9 // corner radius per unit of reach past HANDLE: selected gives a radius of ~6.4, the card's own curve
const R_SELECTED = R_SHARP + R_PER_REACH * (SELECTED - HANDLE) // ~6.4
/* the other three corners round with it, from the same driver: they start at the card's own radius and land
   on the same curve as the dragged corner, so the whole card ends as one shape */
const R_OTHERS = 4.5 // where the other three corners stop, selected: rounder than at rest, but the card stays a card (not a near-circle)
const R_FOLLOW = (R_OTHERS - CARD.r) / (R_SELECTED - R_SHARP) // their radius gained per unit the dragged corner gains

/* the handle */
const KNOB = 1.35 // the knob's radius, drawn out
const KNOB_TUCKED = 0.8 // folded into the anchor at rest: a point on the corner, the pen tool's mark
const LINE = 0.7 // the handle's line
const ANCHOR = 1.1 // the anchor's square, on the curve

const GIVE = 0.78 // press: the knob gives under the finger
const SINK = -0.15 // press: the glass pressed down onto the layer behind

/* the selection: the card is selected in a design tool, a square handle on each corner of its box */
const GRIP = 2.2 // a handle's square
const GRIP_EDGE = 0.6 // its ink edge, round a paper face
const grip = (x: number, y: number, s: number) => box(x - s / 2, y - s / 2, s, s, s * 0.15)
const gripFace = (x: number, y: number, s: number) => grip(x, y, s - GRIP_EDGE * 2)
// three corners, each riding the middle of its corner's curve; on the fourth, the one being edited, the pen tool's anchor stands in
const gripsAt = (r: number, d: (x: number, y: number) => string) => {
  const a = r * (1 - DIAG) // the curve's middle sits this far in from the box's corner, on both axes
  const { x, y, w, h } = CARD
  return d(x + a, y + a) + d(x + a, y + h - a) + d(x + w - a, y + h - a)
}
const GRIP_EDGES = gripsAt(CARD.r, (x, y) => grip(x, y, GRIP))
const GRIP_FACES = gripsAt(CARD.r, (x, y) => gripFace(x, y, GRIP))

/* the snap */
const CARRY = 0.35 // how much of its speed the knob keeps past the catch: the settle
const SETTLE_BOUNCE = 0.5 // a detent's short, lively settle
const SQUASH_PER_SPEED = 0.012 // the knob's squash along the drag, per grid unit a second it is caught at
const SQUASH_MAX = 0.3
const SQUASH_BOUNCE = 0.5
const LIFT_PER_SPEED = 0.006 // the glass's depth per grid unit a second of drag
const LIFT_MAX = 0.15 // more and the layer behind washes out of the glass in a flash

const f = (n: number) => n.toFixed(3)

/** the corner's radius for a reach: none while the handle is slack, then the curve follows the knob */
const radiusAt = (reach: number) => R_SHARP + R_PER_REACH * Math.max(0, reach - HANDLE)

/** the card with its top right corner curved by r, and the other three by c */
const cardAt = (r: number, c: number) => {
  const { x, y, w, h } = CARD
  return `M${f(x + c)} ${y}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 1 ${x + w} ${f(y + r)}V${f(y + h - c)}A${f(c)} ${f(c)} 0 0 1 ${f(x + w - c)} ${y + h}H${f(x + c)}A${f(c)} ${f(c)} 0 0 1 ${x} ${f(y + h - c)}V${f(y + c)}A${f(c)} ${f(c)} 0 0 1 ${f(x + c)} ${y}Z`
}
const GLASS = cardAt(R_SHARP, CARD.r)

/** where the handle's parts are for a reach: the anchor on the middle of the curve, the knob out on the diagonal */
const handleAt = (reach: number) => {
  const r = radiusAt(reach)
  const a = r * (1 - DIAG) // the curve's middle sits this far in from the corner, on both axes
  const k = Math.max(0, reach) * DIAG
  return { ax: CORNER.x - a, ay: CORNER.y + a, kx: CORNER.x + k, ky: CORNER.y - k, out: Math.min(1, Math.max(0, reach) / HANDLE) }
}

function design(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { reach: M(), give: M(1), sink: M(), lift: M(), squash: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const outline = outlineOf(root, GLASS)
    const knob = root.querySelector<SVGPathElement>('.fr-m-knob path')
    const line = root.querySelector<SVGPathElement>('.fr-m-line path')
    const anchor = root.querySelector<SVGPathElement>('.fr-m-anchor path')
    const grips = root.querySelector<SVGPathElement>('path.fr-m-grip')
    const faces = root.querySelector<SVGPathElement>('.fr-m-gface path')
    const glass = glassOf(root)
    const st = { on: false, catching: false }
    const paint = () => {
      const reach = v.reach.get()
      const h = handleAt(reach)
      // all four corners from the one driver, at the same instant: no corner trails another (all four move at the same speed)
      const c = CARD.r + R_FOLLOW * (radiusAt(v.reach.get()) - R_SHARP)
      outline(cardAt(radiusAt(reach), c))
      grips?.setAttribute('d', gripsAt(c, (x, y) => grip(x, y, GRIP)))
      faces?.setAttribute('d', gripsAt(c, (x, y) => gripFace(x, y, GRIP)))
      line?.setAttribute('d', h.out > 0.02 ? `M${f(h.ax)} ${f(h.ay)}L${f(h.kx)} ${f(h.ky)}` : '')
      const s = ANCHOR * h.out
      anchor?.setAttribute('d', s > 0.05 ? box(h.ax - s / 2, h.ay - s / 2, s, s, s * 0.2) : '')
      const kr = (KNOB_TUCKED + (KNOB - KNOB_TUCKED) * h.out) * v.give.get()
      if (knob) {
        knob.setAttribute('d', circle(h.kx, h.ky, kr))
        // squashed along the drag (the diagonal), widened across it
        const q = v.squash.get()
        knob.style.transformBox = 'view-box'
        knob.style.transform = `translate(${f(h.kx)}px,${f(h.ky)}px) rotate(-45deg) scale(${f(1 - q)},${f(1 + q * 0.6)}) rotate(45deg) translate(${f(-h.kx)}px,${f(-h.ky)}px)`
      }
      glass(v.lift.get() + v.sink.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the glass lifts off the layer behind with the drag's speed
    follow(v.reach, v.lift, (_, speed) => Math.min(LIFT_MAX, Math.abs(speed) * LIFT_PER_SPEED), PRESS, 0, opts)
    // the snap: reaching the right curve, the knob is caught there and settles, squashed by how fast it hit
    v.reach.on('change', (reach) => {
      if (!st.catching || reach < SELECTED) return
      st.catching = false
      const speed = Math.abs(v.reach.getVelocity())
      v.reach.jump(SELECTED)
      go(v.reach, SELECTED, PRESS, SETTLE_BOUNCE, opts, speed * CARRY)
      knock(v.squash, Math.min(SQUASH_MAX, speed * opts.slow * SQUASH_PER_SPEED), 0, PRESS, SQUASH_BOUNCE, opts)
    })
    return { v, st, opts }
  })
  const { v, st } = r
  r.opts.slow = o.slow; r.opts.now = o.now
  if (to !== 'on') st.catching = false
  if (home(to)) {
    st.on = false
    go(v.reach, 0, HOME, 0, o); go(v.give, 1, HOME, 0, o); go(v.sink, 0, HOME, 0, o); go(v.squash, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.give, 1, PRESS, 0.3, o); go(v.sink, 0, PRESS, 0.3, o)
    // after selected this is the unselect: the corner springs back to sharp, then the slack line folds away
    if (st.on) { st.on = false; go(v.reach, 0, OPEN, 0.2, o); return }
    // otherwise the handle draws out (straight from a press it is already there); no bounce, so the corner holds
    go(v.reach, HANDLE, OPEN, 0, o)
  }
  // grabbed: the knob gives; the reach (and a held curve) stays where it is
  if (to === 'press') { go(v.give, GIVE, PRESS, 0, o); go(v.sink, SINK, PRESS, 0, o) }
  if (to === 'on') {
    go(v.give, 1, OPEN, 0.4, o); go(v.sink, 0, OPEN, 0.3, o)
    const was = st.on
    st.on = true
    if (o.now) { v.reach.jump(SELECTED); return }
    if (was) return // the release of a press on the selected icon: the curve holds
    st.catching = true
    go(v.reach, SELECTED + PAST, OPEN, 0, o)
  }
}

const DESIGN: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: design,
}

// design: a glass card being shaped, a dark layer behind, a pen tool's curve handle on its top right corner
export const icon: Icon = {
  drawing: {
    back: [SHAPE],
    glass: GLASS,
    marks: [
      // the selection: an ink-edged paper square on each corner of the card's box
      { d: GRIP_EDGES, cls: 'grip' },
      { d: GRIP_FACES, cls: 'gface', light: true },
      // the handle, in paper over both layers; at rest it is folded into its anchor: only the knob shows, a point on the corner
      { d: '', w: LINE, cls: 'line', free: true, light: true },
      { d: '', cls: 'anchor', free: true, light: true },
      { d: circle(CORNER.x, CORNER.y, KNOB_TUCKED), cls: 'knob', free: true, light: true },
    ],
  },
  act: DESIGN,
}
