import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * ANNOTATION · click = the part that matters is marked and named
 *
 *   rest     a glass picture card: a small subject (a dot on a line of
 *            ground) in it; behind its top right, a dark label tag
 *   hover    the invitation: a dashed ring hovers loosely round the
 *            subject, asking "this one?"
 *   press    the ring tightens a little
 *
 *   click
 *    0–260ms  a pen circles the subject: the dashed ring is drawn over in
 *             one solid stroke, running a little past where it started
 *   +60ms     a leader line runs out from the circle, up and to the right
 *   end       a label tag pops at its end: named
 *
 *   selected  the subject circled, its leader and its label
 *   unselect  the label and leader go back into the circle, the circle
 *             undraws; the dashed ring hovers again (the hover pose)
 *   leave     one quick slide home
 *   must not look like: a target, a map pin, Search's lens
 *
 * One value draws the mark (`mark`, 0 → 1): the circle over its first
 * part, the leader over the next, the label as it ends; so the circle is
 * what the leader grows from, and the leader is what brings the label.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  mark: [0, 520], // ms: `mark` 0 → 1 (MARK_MS, eased): circle to CIRCLE_END, leader to LEADER_END, then the label
  label: 'pops as the leader arrives (OPEN, bouncy)',
}

/* the drawing (24 grid) */
const CARD = { x: 2.8, y: 6.4, w: 15, h: 14.6, r: 3.2 } // the glass picture card
// the dark is a label tag hanging behind the picture's top right: what annotation is
const TAG = (() => {
  const l = 11.6, tip = 14.4, r = 21.8, t = 2.4, b = 11.2, hole = { x: 15.4, y: (t + b) / 2, r: 0.9 }
  return `M${l} ${(t + b) / 2}L${tip} ${t}H${r - 1.6}Q${r} ${t} ${r} ${t + 1.6}V${b - 1.6}Q${r} ${b} ${r - 1.6} ${b}H${tip}Z` + `M${hole.x + hole.r} ${hole.y}A${hole.r} ${hole.r} 0 1 0 ${hole.x - hole.r} ${hole.y}A${hole.r} ${hole.r} 0 1 0 ${hole.x + hole.r} ${hole.y}Z`
})()
const GROUND = { y: 17.2, x0: 4.8, x1: 15.6 } // a line of ground in the picture
const SUBJECT = { x: 7.8, y: 14.8, r: 1.6 } // the subject: a figure on the ground
const RING = { r: 3.3, w: 1, dash: 1, loose: 0.6 } // the circle round it; the hover's ring is this much looser
const LEADER = { to: { x: 13.2, y: 9.8 }, w: 0.9 } // the leader line's end: up and to the right, still on the glass (ink over the dark card would vanish)
const LABEL = { w: 4.4, h: 2, r: 1 } // the label tag, in ink, at the leader's end
const CIRCLE_END = 0.5, LEADER_END = 0.82 // `mark`: the circle is drawn by here, the leader by here
const OVERRUN = 0.08 // the pen runs this share of a turn past where it began
const MARK_MS = 520

const f = (n: number) => n.toFixed(3)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** the circle drawn to k (0 → 1 + OVERRUN), starting at the top left as a hand starts a circle */
const ringPath = (r: number, k: number) => {
  if (k <= 0.005) return ''
  const pts: string[] = []
  const n = Math.max(2, Math.ceil(48 * k)), start = -2.4
  for (let i = 0; i <= n; i++) {
    const a = start + 2 * Math.PI * k * (i / n)
    const rr = r * (1 + 0.04 * Math.sin(a * 1.5)) // a hand's circle: not quite round
    pts.push(`${f(SUBJECT.x + rr * Math.cos(a))} ${f(SUBJECT.y + rr * Math.sin(a))}`)
  }
  return 'M' + pts.join('L')
}
/** where the leader leaves the circle: toward its end */
const LEAVE = (() => {
  const dx = LEADER.to.x - SUBJECT.x, dy = LEADER.to.y - SUBJECT.y, l = Math.hypot(dx, dy)
  return { x: SUBJECT.x + (dx / l) * RING.r, y: SUBJECT.y + (dy / l) * RING.r }
})()
const leaderPath = (k: number) => (k <= 0.005 ? '' : `M${f(LEAVE.x)} ${f(LEAVE.y)}L${f(LEAVE.x + (LEADER.to.x - LEAVE.x) * k)} ${f(LEAVE.y + (LEADER.to.y - LEAVE.y) * k)}`)
const labelPath = (k: number) => {
  if (k <= 0.01) return ''
  const w = LABEL.w * k, h = LABEL.h * k
  return box(+f(LEADER.to.x - 0.2), +f(LEADER.to.y - h / 2), +f(w), +f(h), +f(Math.min(LABEL.r, h / 2)))
}

function annotation(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { mark: M(), hint: M(), label: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, run: 0 }
    const ring = [...root.querySelectorAll<SVGPathElement>('.fr-m-ring')]
    const hintG = root.querySelector<SVGGElement>('.fr-m-hint'), hint = hintG?.querySelector('path')
    const leader = [...root.querySelectorAll<SVGPathElement>('.fr-m-leader')]
    const labelG = root.querySelector<SVGGElement>('.fr-m-label'), label = labelG?.querySelector('path')
    const glass = glassOf(root)
    const paint = () => {
      const m = v.mark.get()
      for (const e of ring) e.setAttribute('d', ringPath(RING.r, clamp(m / CIRCLE_END) * (1 + OVERRUN)))
      for (const e of leader) e.setAttribute('d', leaderPath(clamp((m - CIRCLE_END) / (LEADER_END - CIRCLE_END))))
      const h = v.hint.get()
      hintG?.setAttribute('opacity', f(clamp(h) * (1 - clamp(m / CIRCLE_END)))) // the solid stroke draws over the dashed ring
      hint?.setAttribute('d', circle(SUBJECT.x, SUBJECT.y, +f(RING.r + RING.loose * (1 - h * 0.5) + (1 - clamp(h)) * 0.8)))
      const k = Math.max(0, v.label.get())
      labelG?.setAttribute('opacity', f(clamp(k * 3)))
      label?.setAttribute('d', labelPath(k))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // the mark stays
    st.run++
    go(v.hint, 0, HOME, 0, o); go(v.mark, 0, HOME, 0, o); go(v.label, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the label and leader go back into the circle, the circle undraws, the dashed ring hovers again
      st.on = false
      st.run++
      go(v.label, 0, PRESS, 0, o)
      animate(v.mark, 0, { duration: (MARK_MS / 1000) * 0.6 * o.slow, ease: 'easeInOut' })
      go(v.hint, 1, OPEN, 0.3, o)
      return
    }
    go(v.hint, 1, OPEN, 0.3, o) // "this one?"
    return
  }
  if (to === 'press') { if (!st.on) go(v.hint, 1.4, PRESS, 0, o); go(v.depth, -0.05, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) return // the release of a press on the marked picture
    st.on = true
    const me = ++st.run
    if (o.now) { v.mark.jump(1); v.label.jump(1); v.hint.jump(0); return }
    animate(v.mark, 1, { duration: (MARK_MS / 1000) * o.slow, ease: [0.4, 0, 0.3, 1] })
    setTimeout(() => { if (st.run === me) go(v.label, 1, OPEN, 0.45, opts) }, (MARK_MS * LEADER_END - STAGGER) * o.slow)
  }
}

const ANNOTATION: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: annotation,
}

// a glass picture card: a figure on a line of ground; the marks (hidden until they are drawn)
export const icon: Icon = {
  drawing: {
    back: [TAG],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      { d: `M${GROUND.x0} ${GROUND.y}H${GROUND.x1}`, w: 1.2 },
      { d: circle(SUBJECT.x, SUBJECT.y, SUBJECT.r) },
      { d: circle(SUBJECT.x, SUBJECT.y, RING.r + RING.loose), w: RING.w * 0.8, dash: RING.dash, cls: 'hint', hidden: true },
      { d: '', w: RING.w, cls: 'ring', free: true },
      { d: '', w: LEADER.w, cls: 'leader', free: true },
      { d: '', cls: 'label', free: true, hidden: true },
    ],
  },
  act: ANNOTATION,
}

void TIMING
