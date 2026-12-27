import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, knock, partsOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SCENE · click = the clapperboard claps: scene one, take one
 *
 *   rest     a glass slate (the hero) with its scene lines and a number;
 *            the dark striped bar along its top shows through the glass,
 *            and the striped clapper stick lies shut on it
 *   hover    the invitation: the stick lifts open on its hinge, held up
 *   press    lifted a touch higher
 *
 *   click
 *    0–110ms  the stick swings down hard
 *     110ms   it claps shut, still moving: the slate takes the knock, the
 *             stick bounces a hair; the scene number rolls over (1 → 2)
 *
 *   selected  shut, the next number on the slate
 *   unselect  the stick lifts open again (the hover pose); the number rolls
 *             back
 *   leave     the stick lies back down
 *   must not look like: a calendar, a folder, a crocodile's mouth
 *
 * One value opens the stick (`open`, degrees about its hinge); the clap
 * is aimed past shut and caught there, so it arrives moving, and that
 * catch is what knocks the slate and rolls the number.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  clap: [0, 110], // ms: hand on `open`, aimed past shut (PRESS-length, a hard swing)
  shut: 110, // ms: caught at shut: the slate's knock, the stick's bounce (knock), the number rolls (OPEN, a little bounce)
}

/* the drawing (24 grid) */
const SLATE = { x: 2.6, y: 8.6, w: 17.6, h: 13, r: 2.8 } // the glass slate
const BAR = { x: 2.6, y: 7.4, w: 17.6, h: 4.4, r: 1.6 } // the board's fixed striped bar, behind the glass's top edge: seen blurred through it
const STICK = { x: 2.6, y: 3.4, w: 17.6, h: 3.8, r: 1.4 } // the dark clapper stick, shut on the bar
const HINGE = { x: STICK.x + 1.3, y: STICK.y + STICK.h } // its hinge, at the left
const STRIPES = 4 // light stripes cut through the stick, slanted
const STRIPE = { w: 1.8, slant: 1.6, from: 5.6, step: 3.8 }
const LINES = [{ y: 13.4, len: 6.4 }, { y: 16.6, len: 4.6 }] // the slate's written lines (scene, take)
const LINE_X = 5.2
const DIGIT = { cx: 15.2, cy: 15.6, h: 4.8, w: 1.35 } // the scene number
const OPENED = -30 // hover: degrees open
const HELD = -36 // press
const PAST = 4 // the clap is aimed past shut, so it arrives moving
const BOUNCE = -5 // the stick's bounce off the slate
const ROLL = 4.2 // how far a digit travels as it rolls over
const GRIP = { stick: 0.15, tug: 0.2, over: 0.05, vary: 0.12 }
const SWING = { stick: 0.02, tug: 0.05, over: 0, vary: 0.08 } // the clap: no hesitation

const f = (n: number) => n.toFixed(3)
/** the stick, its stripes cut through it as holes (wound the other way) */
const stripedPath = ({ x, y, w, h, r }: typeof STICK, shift = 0) => {
  let d = box(x, y, w, h, r)
  for (let i = 0; i < STRIPES; i++) {
    const a = x + STRIPE.from + shift + i * STRIPE.step
    d += `M${f(a)} ${f(y + 0.7)}L${f(a - STRIPE.slant)} ${f(y + h - 0.7)}L${f(a - STRIPE.slant + STRIPE.w)} ${f(y + h - 0.7)}L${f(a + STRIPE.w)} ${f(y + 0.7)}Z`
  }
  return d
}
/** a digit (1 or 2) drawn as a stroke, its middle moved down by dy */
const digit = (n: 1 | 2, dy: number) => {
  const { cx, cy, h } = DIGIT, top = cy - h / 2 + dy, bot = cy + h / 2 + dy
  return n === 1
    ? `M${f(cx - 1)} ${f(top + 1)}L${f(cx + 0.3)} ${f(top)}V${f(bot)}`
    : `M${f(cx - 1.5)} ${f(top + 1.2)}Q${f(cx - 1.2)} ${f(top)} ${f(cx)} ${f(top)}Q${f(cx + 1.6)} ${f(top)} ${f(cx + 1.5)} ${f(top + 1.6)}Q${f(cx + 1.4)} ${f(top + 2.6)} ${f(cx - 1.6)} ${f(bot)}H${f(cx + 1.7)}`
}

function moments(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { open: M(), roll: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, clapping: false }
    const stick = partsOf(root, '.fr-b-stick')
    const d1 = [...root.querySelectorAll<SVGPathElement>('.fr-m-d1')], d2g = root.querySelector<SVGGElement>('.fr-m-d2'), d2 = d2g?.querySelector('path')
    const glass = glassOf(root)
    const paint = () => {
      for (const el of stick) el.style.transform = `translate(${HINGE.x}px,${HINGE.y}px) rotate(${f(v.open.get())}deg) translate(${-HINGE.x}px,${-HINGE.y}px)`
      // the number rolls over: the old one up and away, the new one up into its place
      const k = v.roll.get()
      for (const e of d1) { e.setAttribute('d', digit(1, -ROLL * k)); e.setAttribute('opacity', f(Math.max(0, 1 - Math.abs(k) * 1.6))) }
      d2?.setAttribute('d', digit(2, ROLL * (1 - k)))
      d2g?.setAttribute('opacity', f(Math.max(0, Math.min(1, k * 1.6 - 0.4))))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // shut, still moving: the slate takes the knock, the stick bounces, the number rolls over
    v.open.on('change', (a) => {
      if (!st.clapping || a < 0) return
      st.clapping = false
      v.open.jump(0)
      knock(v.open, BOUNCE, 0, PRESS, 0.3, opts)
      knock(v.depth, -0.12, 0, PRESS, 0.4, opts)
      go(v.roll, 1, OPEN, 0.3, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    st.clapping = false
    go(v.open, 0, HOME, 0, o) // the stick lies back down
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; go(v.roll, 0, OPEN, 0.2, o) } // unselect: the number rolls back as the stick lifts again
    if (st.clapping) return
    hand(v.open, OPENED, PRESS, o, GRIP) // lifted open, held up
    return
  }
  if (to === 'press') { if (!st.on) hand(v.open, HELD, PRESS, o, GRIP); return }
  if (to === 'on') {
    if (st.on) return // the release of a press on the shut slate
    st.on = true
    if (o.now) { v.open.jump(0); v.roll.jump(1); return }
    st.clapping = true
    hand(v.open, PAST, PRESS, o, SWING)
  }
}

const MOMENTS: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: moments,
}

// a clapperboard: a glass slate with its lines and number, the dark striped stick along its top
export const icon: Icon = {
  drawing: {
    back: [stripedPath(BAR, STRIPE.step / 2), { d: stripedPath(STICK), cls: 'stick' }],
    glass: box(SLATE.x, SLATE.y, SLATE.w, SLATE.h, SLATE.r),
    marks: [
      ...LINES.map((l) => ({ d: `M${LINE_X} ${l.y}H${LINE_X + l.len}`, w: 1.3 })),
      { d: digit(1, 0), w: DIGIT.w, cls: 'd1' },
      { d: digit(2, ROLL), w: DIGIT.w, cls: 'd2', hidden: true },
    ],
  },
  act: MOMENTS,
}

void TIMING
