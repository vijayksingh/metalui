import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * TRY IT · click = your own go, then crafted: a pen on your line
 *
 *   rest     a glass sheet over a dark one; a pen holds its nib just over
 *            the start of a blank ruled line
 *   hover    the invitation: the nib touches down, and a bead of ink
 *            gathers at its tip
 *
 *   click
 *    0–420ms  the pen writes: a hand's line, a little shaky, rising
 *             across the sheet; just behind the nib the shaky line
 *             smooths itself into a clean ease curve
 *   ~520ms    the last of it smooths; the pen lifts off at the end
 *
 *   selected  a clean ease curve on the sheet, the pen lifted at its end
 *   unselect  the line is rubbed back as the pen returns to the start
 *   leave     one quick slide home
 *   must not look like: a signature, a chart drawing itself, Compare's
 *            line bending
 *
 * One value is how far the pen has written (`ink`, 0 → 1, a hand's
 * pace). Every point of the line is a mix of the shaky line and the
 * clean one, and how clean it is follows from how long ago the pen
 * passed it: the pen is what makes it, the smoothing follows the pen.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  write: [0, 420], // ms: hand on `ink` (OPEN); each point smooths SETTLE of the line after the nib passes
  lift: 420, // ms: the end (caught): the pen lifts (PRESS); the trailing smoothing runs out (to ~520)
}

/* the drawing (24 grid) */
const SHEET = { x: 2.4, y: 5.4, w: 16.4, h: 15.4, r: 3 } // the glass sheet
const BEHIND = { x: 6.4, y: 2.4, w: 15.4, h: 14.6, r: 3 } // the dark sheet behind it
const RULE = { y: 16.6, x0: 4.4, x1: 17, w: 0.5 } // the ruled line
const START = { x: 5.6, y: 16.6 } // the line begins on the rule
const END = { x: 16.2, y: 9 } // and rises to here
const N = 48 // points along the line
const SHAKE = 0.55 // how far a hand's line wanders off the clean one
const SETTLE = 0.22 // a point is clean once the nib is this far past it
const STROKE = 1.25
const PEN = { len: 8.4, w: 2, nib: 2.4, lean: -78 } // the pen: its length, its width, its nib's length, its lean (degrees from the line's direction)
const HOVER_ABOVE = 1.5 // at rest the nib is held this far above the start
const BEAD = 0.7 // the bead of ink at the tip, on the hover
const GRIP = { stick: 0.1, tug: 0.12, over: 0, vary: 0.12 }

const f = (n: number) => n.toFixed(3)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ease = (t: number) => t * t * (3 - 2 * t)

/** the clean line at t: an ease curve from START to END */
const clean = (t: number) => ({ x: START.x + (END.x - START.x) * t, y: START.y + (END.y - START.y) * ease(t) })
/** the hand's line at t: the clean one, wandering (the same wander every time, a person's own) */
const shaky = (t: number) => {
  const c = clean(t), k = Math.sin(Math.PI * t) // still at the ends
  return { x: c.x + SHAKE * 0.4 * k * Math.sin(t * 23), y: c.y + SHAKE * k * (Math.sin(t * 17 + 0.6) + 0.5 * Math.sin(t * 41)) }
}

/** the line written so far (ink), each point as clean as its age allows, and at least `s` clean (the last stretch settling after the pen stops) */
const lineAt = (ink: number, s = 0) => {
  if (ink <= 0.002) return ''
  const pts: string[] = []
  const n = Math.max(2, Math.ceil(N * ink))
  for (let i = 0; i <= n; i++) {
    const t = (ink * i) / n
    const age = Math.max(clamp((ink - t) / SETTLE), s)
    const a = shaky(t), b = clean(t)
    pts.push(`${f(a.x + (b.x - a.x) * age)} ${f(a.y + (b.y - a.y) * age)}`)
  }
  return 'M' + pts.join('L')
}

/** the pen with its tip at (x, y) */
const penAt = (x: number, y: number) => {
  const a = (PEN.lean * Math.PI) / 180
  const ux = Math.cos(a), uy = Math.sin(a), wx = -uy, wy = ux // along the pen (tip to cap), across it
  const p = (u: number, w: number) => `${f(x + ux * u + wx * w)} ${f(y + uy * u + wy * w)}`
  const h = PEN.w / 2
  return `M${p(0, 0)}L${p(PEN.nib, h)}L${p(PEN.len - h, h)}Q${p(PEN.len, h)} ${p(PEN.len, 0)}Q${p(PEN.len, -h)} ${p(PEN.len - h, -h)}L${p(PEN.nib, -h)}Z`
}

function tryIt(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { ink: M(), smooth: M(), down: M(), bead: M(), lift: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, writing: false }
    const line = [...root.querySelectorAll<SVGPathElement>('.fr-m-line')]
    const pen = [...root.querySelectorAll<SVGPathElement>('.fr-m-pen')]
    const beadG = root.querySelector<SVGGElement>('.fr-m-bead')
    const glass = glassOf(root)
    const paint = () => {
      const ink = v.ink.get()
      const d = lineAt(ink, v.smooth.get())
      for (const e of line) e.setAttribute('d', d)
      const tip = shaky(clamp(ink))
      const up = (1 - v.down.get()) * HOVER_ABOVE + v.lift.get() * HOVER_ABOVE * 1.4
      for (const e of pen) e.setAttribute('d', penAt(tip.x, tip.y - up))
      const b = v.bead.get()
      beadG?.setAttribute('opacity', f(clamp(b)))
      beadG?.querySelector('path')?.setAttribute('d', `M${f(tip.x)} ${f(tip.y - up + 0.2)}m${-BEAD * b} 0a${BEAD * b} ${BEAD * b} 0 1 0 ${2 * BEAD * b} 0a${BEAD * b} ${BEAD * b} 0 1 0 ${-2 * BEAD * b} 0`)
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the writing reaches its end: the pen lifts; the last of the line smooths after it
    v.ink.on('change', (k) => {
      if (!st.writing || k < 1 - 1e-3) return
      st.writing = false
      go(v.lift, 1, PRESS, 0.3, opts)
      go(v.smooth, 1, OPEN, 0, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // the curve stays on the sheet
    st.writing = false
    go(v.down, 0, HOME, 0, o); go(v.bead, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the line is rubbed back as the pen returns to the start
      st.on = false; st.writing = false
      go(v.lift, 0, PRESS, 0, o); go(v.smooth, 0, PRESS, 0, o)
      hand(v.ink, 0, OPEN, o, GRIP)
      go(v.down, 1, PRESS, 0.3, o)
      return
    }
    if (st.writing) return
    hand(v.down, 1, PRESS, o, GRIP) // the nib touches down
    go(v.bead, 1, OPEN, 0.3, o) // a bead of ink gathers
    return
  }
  if (to === 'press') { go(v.depth, -0.06, PRESS, 0, o); return }
  if (to === 'on') {
    if (st.on) return // the release of a press on the finished sheet
    st.on = true
    if (o.now) { v.ink.jump(1); v.smooth.jump(1); v.lift.jump(1); v.down.jump(1); v.bead.jump(0); return }
    st.writing = true
    v.down.jump(1)
    go(v.bead, 0, PRESS, 0, o) // the bead goes into the first of the line
    hand(v.ink, 1, OPEN, o, GRIP)
  }
}

const TRY_IT: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: tryIt,
}

// a glass sheet with a ruled line, a pen held over its start
export const icon: Icon = {
  drawing: {
    back: [box(BEHIND.x, BEHIND.y, BEHIND.w, BEHIND.h, BEHIND.r)],
    glass: box(SHEET.x, SHEET.y, SHEET.w, SHEET.h, SHEET.r),
    marks: [
      { d: `M${RULE.x0} ${RULE.y}H${RULE.x1}`, w: RULE.w },
      { d: '', w: STROKE, cls: 'line' },
      { d: penAt(START.x, START.y - HOVER_ABOVE), cls: 'pen', free: true },
      { d: '', cls: 'bead', free: true, hidden: true },
    ],
  },
  act: TRY_IT,
}

void TIMING
