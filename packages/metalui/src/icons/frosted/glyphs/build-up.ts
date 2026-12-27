import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, hand, knock, partsOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * BUILD-UP · click = built in the order it really is: a card from its plan
 *
 *   rest     a glass card holding only its plan: dashed slots where its
 *            image, its title and its button will go; a dark card behind
 *   hover    the invitation: the image is held up over its slot
 *   press    lowered a little nearer
 *
 *   click
 *    0–140ms  the image drops into its slot; the card takes the knock and
 *             that slot's dashes are used up
 *   then      the title drops into its slot, knock; then the button, which
 *             lands with a little pop: each landing sends the next, in
 *             the order a card is really built
 *
 *   selected  the card built: image, title, button
 *   unselect  the pieces lift out in reverse, their slots come back, and
 *             the image is held up again (the hover pose)
 *   leave     one quick slide home
 *   must not look like: a loading skeleton, Copy's lines, a wireframe tool
 *
 * Each piece is one value (0 not there, HANG held up, 1 in its slot); a
 * piece is sent when the one before it lands (caught, never timed), and
 * its slot's plan fades as it lands in it.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  drop: 140, // ms: each piece falls into its slot (DROP_MS, speeding up as things fall)
  land: 'each landing (caught): the card knocks (PRESS), the slot fades, the next is sent a half beat (STAGGER / 2) later',
}

/* the drawing (24 grid) */
const CARD = { x: 3, y: 6.2, w: 14.6, h: 15, r: 3.2 } // the glass card
// the dark is a drafting set square behind the card's top right: the plan's own tool (solid: cut out, it read as an expand arrow at 24 px)
const SET_SQUARE = 'M8.4 2.4H21.8V15.8Z'
const PAD = 2 // the card's inner margin
const SLOTS = [
  { name: 'image', x: CARD.x + PAD, y: CARD.y + PAD, w: CARD.w - PAD * 2, h: 5.6, r: 1.3 },
  { name: 'title', x: CARD.x + PAD, y: CARD.y + PAD + 7.1, w: 7.4, h: 1.5, r: 0.75 },
  { name: 'button', x: CARD.x + PAD, y: CARD.y + PAD + 9.8, w: 5.4, h: 2.2, r: 1.1 },
]
const PLAN = { w: 0.45, dash: 0.75, inset: 0.3 } // the dashed slots
const HANG = 0.55 // a piece held up over its slot: this far along its drop
const DROP = 3.4 // how far above its slot a piece starts
const POP = 0.18 // the button lands with this much pop
const DROP_MS = 140
const GRIP = { stick: 0.1, tug: 0.15, over: 0.05, vary: 0.12 }

const f = (n: number) => n.toFixed(3)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const slotBox = (s: (typeof SLOTS)[number], inset = 0) => box(s.x + inset, s.y + inset, s.w - inset * 2, s.h - inset * 2, Math.max(0.2, s.r - inset))

function buildUp(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { p: SLOTS.map(() => M()), pop: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, run: 0 }
    const pieces = SLOTS.map((s) => partsOf(root, `.fr-m-${s.name}`))
    const plans = SLOTS.map((s) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-plan-${s.name}`)])
    const glass = glassOf(root)
    const paint = () => {
      SLOTS.forEach((s, i) => {
        const p = v.p[i].get()
        const dy = -DROP * (1 - clamp(p))
        const k = i === 2 ? 1 + v.pop.get() : 1 // the button's pop, about its middle
        const cx = s.x + s.w / 2, cy = s.y + s.h / 2
        for (const el of pieces[i]) {
          el.setAttribute('opacity', f(clamp(p / 0.25))) // it comes into the hand as it is picked up
          el.style.transform = `translate(0px,${f(dy)}px) translate(${f(cx)}px,${f(cy)}px) scale(${f(k)}) translate(${f(-cx)}px,${f(-cy)}px)`
        }
        for (const e of plans[i]) e.setAttribute('opacity', f(1 - clamp((p - 0.85) / 0.15))) // the plan is used up as the piece lands in it
      })
      glass(v.depth.get())
    }
    for (const x of [...v.p, v.pop, v.depth]) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  /** drop piece i into its slot; its landing knocks the card and sends the next */
  const drop = (i: number, me: number) => {
    if (i >= SLOTS.length || st.run !== me) return
    if (v.p[i].get() < HANG) v.p[i].jump(HANG)
    animate(v.p[i], 1, { duration: (DROP_MS / 1000) * o.slow, ease: [0.55, 0, 1, 0.45] }).then(() => {
      if (st.run !== me) return
      knock(v.depth, -0.08, 0, PRESS, 0.4, opts)
      if (i === 2) knock(v.pop, POP, 0, PRESS, 0.5, opts)
      setTimeout(() => drop(i + 1, me), (STAGGER / 2) * o.slow)
    })
  }

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // built stays built
    st.run++
    v.p.forEach((x) => go(x, 0, HOME, 0, o))
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the pieces lift out in reverse, their slots come back, the image held up again
      st.on = false
      const me = ++st.run
      if (o.now) { v.p.forEach((x, i) => x.jump(i === 0 ? HANG : 0)); return }
      go(v.p[2], 0, PRESS, 0, o)
      setTimeout(() => { if (st.run === me) go(v.p[1], 0, PRESS, 0, opts) }, (STAGGER / 2) * o.slow)
      setTimeout(() => { if (st.run === me) hand(v.p[0], HANG, OPEN, opts, GRIP) }, STAGGER * o.slow)
      return
    }
    if (v.p[0].get() > HANG + 0.01) return // a drop running
    hand(v.p[0], HANG, OPEN, o, GRIP) // the image held up over its slot
    return
  }
  if (to === 'press') { if (!st.on) hand(v.p[0], HANG + 0.15, PRESS, o, GRIP); return }
  if (to === 'on') {
    if (st.on) return // the release of a press on the built card
    st.on = true
    st.run++
    if (o.now) { v.p.forEach((x) => x.jump(1)); return }
    drop(0, st.run)
  }
}

const BUILD_UP: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: buildUp,
}

// a glass card with its plan (dashed slots), a dark card behind; the pieces (hidden until they are brought)
export const icon: Icon = {
  drawing: {
    back: [SET_SQUARE],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      ...SLOTS.map((s) => ({ d: slotBox(s, PLAN.inset), w: PLAN.w, dash: PLAN.dash, cls: `plan-${s.name}` })),
      ...SLOTS.map((s) => ({ d: slotBox(s), cls: s.name, hidden: true })),
    ],
  },
  act: BUILD_UP,
}

void TIMING
