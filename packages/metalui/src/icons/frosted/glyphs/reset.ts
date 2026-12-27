import { animate } from 'motion'
import { type IconState, type Act, type Opts, PRESS, HOME, glassOf, go, hand, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'
import type { Timing } from '../time'

/* ─────────────────────────────────────────────────────────
 * RESET · click = back to a clean start: wipe the slate
 *
 *   rest     a glass slate (the hero) with a scribble on it; a dark slate
 *            peeking out behind its top right
 *   hover    the invitation: a squeegee's bright edge comes in and
 *            settles on the slate's left side, pressed to the glass
 *   press    pressed harder: the glass gives
 *
 *   click
 *    0–430ms  the edge sweeps across in one stroke (a hand's pull); the
 *             scribble is wiped away exactly where the edge has passed
 *   ~430ms    clean glass; the edge fades as it comes off the right side
 *
 *   selected  a clean slate
 *   unselect  the scribble draws itself back from its start; the edge
 *             comes back to the left, ready (the hover pose)
 *   leave     one quick slide home (the edge goes)
 *   must not look like: an eraser rubbing, a TV switching off, a refresh
 *            arrow
 *
 * One value is where the edge is (`edge`, an x on the slate); the
 * scribble is cut to the part of the slate the edge has not reached, so
 * the edge is what wipes it. The family's look holds: the glass slate is
 * the hero, the dark one only peeks out behind it.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  sweep: [0, 430], // ms: hand on `edge` (STROKE_T): a pull across, the scribble cut behind it
  lift: 430, // ms: the sweep's end (caught): the edge lifts off (PRESS), the glass comes back up
}

/* the drawing (24 grid) */
const SLATE = { x: 2.4, y: 6, w: 15.8, h: 15.4, r: 3.2 } // the glass slate
const BEHIND = { x: 7.2, y: 2.4, w: 14.6, h: 13.6, r: 3 } // the dark slate behind it
const SCRIBBLE = 'M5 17.4C5.6 12.4 7.6 9.6 9.2 10.6S8.8 16.6 11 16.4 13 9.8 14.6 10.2 15 15.8 16 15' // a loose line someone drew
const STROKE = 1.35
const EDGE = { top: SLATE.y + 1.4, bottom: SLATE.y + SLATE.h - 1.4, w: 1.5 } // the squeegee's bright edge, upright
const IN = SLATE.x + 1.6 // hover: where the edge settles
const OFF = SLATE.x - 1.2 // and where it comes in from (out of sight past the edge)
const OUT = SLATE.x + SLATE.w + 1.4 // the sweep's end: past the slate's right side
const DRAW_MS = 360 // unselect: the scribble drawn back
const STROKE_T: Timing = { ui: 'popover', phase: 'in' } // 8 frames, which the hand stretches to ~430 ms: one brisk stroke
const LEAVE = 2.4 // the edge fades over this last stretch, as it comes off the slate
const PULL = { stick: 0.12, tug: 0.12, over: 0, vary: 0.1 } // a hand's pull: a moment's grip on the glass, then across

const f = (n: number) => n.toFixed(3)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))

function reset(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { edge: M(OFF), shown: M(), draw: M(1), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, wiping: false }
    // the scribble is cut to the slate the edge has not reached: a clip whose left side is the edge
    const NS = 'http://www.w3.org/2000/svg'
    const clipId = `fr-wipe-${Math.random().toString(36).slice(2, 8)}`
    const clip = document.createElementNS(NS, 'clipPath'); clip.id = clipId
    const keep = document.createElementNS(NS, 'rect'); keep.setAttribute('y', '0'); keep.setAttribute('height', '24')
    clip.appendChild(keep); root.appendChild(clip)
    const scribble = root.querySelector<SVGPathElement>('.fr-m-scribble')
    scribble?.setAttribute('clip-path', `url(#${clipId})`)
    scribble?.setAttribute('pathLength', '1')
    if (scribble) scribble.style.strokeDasharray = '1'
    const edgeG = root.querySelector<SVGGElement>('.fr-m-edge')
    const edgePath = edgeG?.querySelector('path')
    const glass = glassOf(root)
    const paint = () => {
      const x = v.edge.get()
      const from = st.wiping || st.on ? x : 0 // only a sweep wipes; the edge coming in to rest does not
      keep.setAttribute('x', f(from)); keep.setAttribute('width', f(Math.max(0, 24 - from)))
      if (scribble) scribble.style.strokeDashoffset = f(1 - v.draw.get())
      edgeG?.setAttribute('opacity', f(clamp(v.shown.get()) * clamp((OUT - x) / LEAVE))) // gone as it comes off the far side
      edgePath?.setAttribute('d', `M${f(x)} ${EDGE.top}V${EDGE.bottom}`)
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the stroke reaches the far side: the edge lifts off, the glass comes back up
    v.edge.on('change', (x) => {
      if (!st.wiping || x < OUT - 0.05) return
      st.wiping = false
      go(v.shown, 0, PRESS, 0, opts)
      go(v.depth, 0, PRESS, 0.3, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o); go(v.shown, 0, HOME, 0, o)
    if (st.on) return // the slate stays clean
    st.wiping = false
    go(v.edge, OFF, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the scribble draws itself back from its start; the edge comes back to the left, ready
      st.on = false; st.wiping = false
      v.edge.jump(OFF); v.draw.jump(0)
      if (o.now) { v.draw.jump(1); v.edge.jump(IN); v.shown.jump(1); return }
      animate(v.draw, 1, { duration: (DRAW_MS / 1000) * o.slow, ease: 'easeInOut' })
      go(v.shown, 1, PRESS, 0, o); hand(v.edge, IN, PRESS, o, PULL)
      return
    }
    if (st.wiping) return
    go(v.shown, 1, PRESS, 0, o)
    hand(v.edge, IN, PRESS, o, PULL) // the edge settles on the slate's left side
    return
  }
  if (to === 'press') { go(v.depth, -0.1, PRESS, 0, o); return }
  if (to === 'on') {
    if (st.on) return // the release of a press on a clean slate
    st.on = true
    if (o.now) { v.edge.jump(OUT); v.shown.jump(0); return }
    st.wiping = true
    go(v.shown, 1, PRESS, 0, o)
    go(v.depth, -0.06, PRESS, 0, o) // pressed to the glass through the stroke
    hand(v.edge, OUT, STROKE_T, o, PULL)
  }
}

const RESET: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: reset,
}

// a glass slate with a scribble, a dark slate behind it, a squeegee edge (hidden until the hover)
export const icon: Icon = {
  drawing: {
    back: [box(BEHIND.x, BEHIND.y, BEHIND.w, BEHIND.h, BEHIND.r)],
    glass: box(SLATE.x, SLATE.y, SLATE.w, SLATE.h, SLATE.r),
    marks: [
      { d: SCRIBBLE, w: STROKE, cls: 'scribble' },
      { d: `M${IN} ${EDGE.top}V${EDGE.bottom}`, w: EDGE.w, cls: 'edge', free: true, light: true, hidden: true },
    ],
  },
  act: RESET,
}

void TIMING
