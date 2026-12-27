import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * ALIGNMENT AND BALANCE · click = hang it true
 *
 *   object   a glass picture hanging crooked on a nail by its wire, beside a
 *            dark picture hanging straight
 *   driver   the swing, only. The picture coming to rest level is what
 *            makes its top meet its neighbour's; meeting is what draws the
 *            guide line. Without the line it would only be a picture swinging
 *            (the look-alike to avoid: the generic image icon)
 *
 * rest     crooked 9°, on its wire and nail, the dark picture beside it straight
 * hover    it sways toward level on its wire, not all the way
 * press    the glass is pressed to the wall: it sharpens
 *
 * click
 *    0ms   a nudge: it swings on the nail past level and back, a pendulum
 *  settle  the frame it comes to rest level: a pale guide line draws across
 *          both tops, left to right, and the dark picture gives a small nod
 *  then    the line fades; the two pictures stay lined up
 *
 * selected  level, its top on its neighbour's
 * press on selected  the glass gives; nothing else changes
 * unselect (lands on hover)  the wire slips: it drops a hair and swings crooked
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  sway: OPEN, // hover: toward level and back, on the wire
  swing: TURN, // the click's pendulum, from the nudge to rest
  guide: OPEN, // the guide line drawing across both tops
  fade: TURN, // the guide line fading once it is drawn
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const NAIL: P = [8.8, 4.4] // the picture swings about this
const FRAME = { cx: 8.8, cy: 14, w: 12.4, h: 11.6, r: 1.6 } // the glass picture, hanging level
const TOP = FRAME.cy - FRAME.h / 2 // 8.2: its top edge, level
const NEIGHBOUR = box(11.4, TOP, 10.2, 9.6, 1.4) // the dark picture beside it, hanging straight, its top at the same height
const WIRE = 4.6 // the wire meets the frame this far either side of its middle
const CROOKED = -9 // rest: degrees off level
const SWAY = -5 // hover: how far toward level it sways
const NUDGE = 170 // the click's push, in degrees a second: it swings clearly past level and back, twice, before it rests
const SETTLED = 0.5 // within this many degrees of level, it has come to rest
const SLIP = 0.7 // unselect: how far it drops as the wire slips
const NOD = 0.35 // the dark picture's nod, when the tops meet
const PRESS_DEPTH = -0.1
const GUIDE = { from: 0.8, to: 23.2, w: 0.5 } // the guide line across both tops, in ink: a pale line vanished on the pale glass

/** a point turned by deg about the nail, then dropped */
const hang = ([x, y]: P, deg: number, drop: number): P => {
  const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t)
  return [f(NAIL[0] + (x - NAIL[0]) * c - (y - NAIL[1]) * s), f(NAIL[1] + (x - NAIL[0]) * s + (y - NAIL[1]) * c + drop)]
}
/** the frame, hung at deg: a rounded box, every point turned about the nail */
const frameD = (deg: number, drop = 0) => {
  const { cx, cy, w, h, r } = FRAME, x = cx - w / 2, y = cy - h / 2
  const p = (q: P) => hang(q, deg, drop).join(' ')
  const a = (q: P) => `A${r} ${r} 0 0 1 ${p(q)}`
  return `M${p([x + r, y])}L${p([x + w - r, y])}${a([x + w, y + r])}L${p([x + w, y + h - r])}${a([x + w - r, y + h])}L${p([x + r, y + h])}${a([x, y + h - r])}L${p([x, y + r])}${a([x + r, y])}Z`
}
/** the picture in the frame: two rolling hills and a sun, hung with it */
const hillsD = (deg: number, drop = 0) => {
  const p = (q: P) => hang(q, deg, drop).join(' ')
  return `M${p([4.2, 18.4])}L${p([4.2, 15.8])}Q${p([6.6, 12.6])} ${p([9.2, 15.2])}Q${p([11.4, 13])} ${p([13.4, 14.6])}L${p([13.4, 18.4])}Z`
}
const sunD = (deg: number, drop = 0) => circle(...hang([11.2, 11.2], deg, drop), 1.2)
/** the wire from the frame's top corners up to the nail */
const wireD = (deg: number, drop = 0) => `M${hang([FRAME.cx - WIRE, TOP], deg, drop).join(' ')}L${NAIL[0]} ${NAIL[1]}L${hang([FRAME.cx + WIRE, TOP], deg, drop).join(' ')}`

function alignment(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { ang: M(CROOKED), drop: M(), guide: M(), flash: M(), nod: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { swinging: false, on: false }
    const outline = outlineOf(root, frameD(CROOKED))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const hills = paths('hills'), sun = paths('sun'), wire = paths('wire'), guide = paths('guide')
    const guideG = root.querySelector<SVGGElement>('.fr-m-guide')
    const neighbour = root.querySelectorAll<SVGPathElement>('.fr-b-neighbour')
    const glass = glassOf(root)
    const paint = () => {
      const a = v.ang.get(), d = v.drop.get()
      outline(frameD(a, d))
      for (const p of hills) p.setAttribute('d', hillsD(a, d))
      for (const p of sun) p.setAttribute('d', sunD(a, d))
      for (const p of wire) p.setAttribute('d', wireD(a, d))
      const g = v.guide.get()
      for (const p of guide) p.setAttribute('d', `M${GUIDE.from} ${TOP}H${f(GUIDE.from + (GUIDE.to - GUIDE.from) * Math.max(0.001, g))}`)
      if (guideG) guideG.setAttribute('opacity', String(v.flash.get()))
      for (const n of neighbour) n.setAttribute('transform', `translate(0 ${f(v.nod.get())})`)
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // it comes to rest level: its top meets its neighbour's, and the guide line draws across both
    v.ang.on('change', (a) => {
      if (!st.swinging || Math.abs(a) > SETTLED || Math.abs(v.ang.getVelocity()) * opts.slow > 20) return
      st.swinging = false
      v.guide.jump(0)
      v.flash.jump(1)
      go(v.guide, 1, TIMING.guide, 0, opts)
      knock(v.nod, NOD, 0, OPEN, 0.5, opts)
      const done = v.guide.on('animationComplete', () => { done(); go(v.flash, 0, TIMING.fade, 0, opts) })
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const selected = () => Math.abs(v.ang.get()) < 2 && !st.swinging && v.drop.get() === 0 && st.on
  if (home(to)) {
    st.swinging = false; st.on = false
    go(v.ang, CROOKED, HOME, 0, opts); go(v.drop, 0, HOME, 0, opts); go(v.depth, 0, HOME, 0, opts); go(v.flash, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the wire slips, it drops a hair and swings crooked
      st.on = false; st.swinging = false
      go(v.flash, 0, HOME, 0, opts)
      knock(v.drop, SLIP, 0, OPEN, 0.3, opts)
      go(v.ang, CROOKED, TIMING.sway, 0.45, opts)
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold for the nudge
    go(v.ang, SWAY, TIMING.sway, 0.5, opts); go(v.depth, 0, OPEN, 0, opts)
  }
  if (to === 'press') {
    if (selected()) { knock(v.depth, PRESS_DEPTH, 0, PRESS, 0.5, opts); return } // the level picture only gives
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.ang.jump(0); v.drop.jump(0); return }
    st.swinging = true
    go(v.ang, 0, TIMING.swing, 0.6, opts, NUDGE)
  }
}

const ALIGNMENT: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: alignment,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: NEIGHBOUR, cls: 'neighbour' }],
    glass: frameD(CROOKED),
    marks: [
      { d: hillsD(CROOKED), cls: 'hills' },
      { d: sunD(CROOKED), cls: 'sun' },
      { d: wireD(CROOKED), w: 0.45, cls: 'wire', light: true, free: true }, // pale: it crosses the ground, not the dark
      { d: circle(NAIL[0], NAIL[1], 0.8), light: true, free: true }, // the nail
      { d: `M${GUIDE.from} ${TOP}H${GUIDE.from + 0.01}`, w: GUIDE.w, cls: 'guide', free: true, hidden: true },
    ],
  },
  act: ALIGNMENT,
}
