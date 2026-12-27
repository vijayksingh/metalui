import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, outlineOf, partsOf, rigOf, M, home } from '../kit'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SWITCH · click = a switch turns on
 *
 *   rest     a toggle: the glass knob at the left of an empty paper
 *            track; the colour sits under the knob only, seen blurred
 *            through it. Reads as a switch, off, at 24 px
 *   hover    the invitation: the finger touches and the knob swells under
 *            it; the colour under it gathers at its leading edge and seeps
 *            out into the empty track, like water about to spill. The
 *            click is what lets it go
 *   press    the knob stretches toward the right under the finger
 *
 *   click
 *      0ms   the stretched knob sets off, its leading edge first
 *   0–150ms  the colour floods the track behind it: the knob drags it
 *            along, the leading edge carrying it (it never fades on)
 *    150ms   the leading edge meets the end still moving and stops
 *            there; the trailing edge, a beat behind, runs into it: the
 *            knob squashes against the end and settles
 *
 *   selected  on: the track full of colour, the knob at the right
 *   press while selected  the knob stretches back toward the left
 *   unselect  the knob goes back, its left edge leading, and the colour
 *             drains out behind it
 *   leave     one quick slide home (a switch that is on stays on)
 *   must not look like: a slider, a pill-shaped button
 *
 * The knob is two edges, left and right, each on its own spring; its
 * width is where they are, and its height follows its width (stretched
 * thin, squashed tall), so the stretch, the travel and the squash at the
 * wall are one rule, not three animations. The colour's edge is the
 * knob's right edge.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  set_off: 0, // ms: the leading edge goes (PRESS spring, aimed past the end)
  flood: [0, 150], // ms: the colour follows the leading edge
  wall: 150, // ms: the leading edge meets the end (caught there, not a timer); the tail runs into it (OPEN, bouncy)
}

/* the drawing (24 grid) */
const TRACK = { x: 1.8, y: 6.8, w: 20.4, h: 10.4 } // the paper track
const MID = TRACK.y + TRACK.h / 2
const INSET = 0.8 // the knob sits this far in from the track's edge
const KNOB = TRACK.h - INSET * 2 // its width and height at rest: round
const OFF = { l: TRACK.x + INSET, r: TRACK.x + INSET + KNOB }
const ON = { l: TRACK.x + TRACK.w - INSET - KNOB, r: TRACK.x + TRACK.w - INSET }
const SWELL = 0.9 // hover: the knob grows this much under the finger, wider and taller about its middle
const SEEP = 2.8 // hover: the colour seeps this far past the knob into the empty track
const SEEP_PRESS = 3.6 // press: and a little further, held at the brink
const SEEP_BOUNCE = 0.4 // a liquid's edge: it runs a little past, then draws back
const STRETCH = 2.6 // press: and stretches this far under the finger
const PAST = 1.6 // the leading edge is aimed this far past the end, so it arrives moving
const SQUASH = 0.35 // a knob squashed narrower grows this share of what it loses, upward and downward (never past the track)
const THIN = 0.2 // a knob stretched wider thins this share of what it gains
const FLOOD_PAD = 0.5 // the colour reaches this far past the knob's edges, so its rim shows through the glass

const f = (n: number) => n.toFixed(3)
/** a pill between l and r, h tall about the middle; narrower than it is tall it stands upright, never past its edges */
const pill = (l: number, r: number, h: number) => {
  const w = r - l, rad = Math.min(w, h) / 2, top = MID - h / 2, bot = MID + h / 2
  return `M${f(l + rad)} ${f(top)}H${f(r - rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(r)} ${f(top + rad)}V${f(bot - rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(r - rad)} ${f(bot)}H${f(l + rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(l)} ${f(bot - rad)}V${f(top + rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(l + rad)} ${f(top)}Z`
}
/** the knob between its two edges: as tall as its width allows */
const knob = (l: number, r: number, swell = 0) => {
  const w = r - l
  const h = (w < KNOB ? KNOB + (KNOB - w) * SQUASH : KNOB - (w - KNOB) * THIN) + swell
  return pill(l - swell / 2, r + swell / 2, Math.min(h, TRACK.h - 0.1))
}
const flood = (r: number, seep = 0) => pill(TRACK.x, Math.min(TRACK.x + TRACK.w, Math.max(r + FLOOD_PAD + seep, TRACK.x + TRACK.h)), TRACK.h) // the track's own height: the colour fills it

function patterns(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { l: M(OFF.l), r: M(OFF.r), swell: M(), seep: M(), depth: M() }
    const st = { on: false, wall: 0 as 0 | 1 | -1 } // the end the leading edge is aimed past: 1 the right, -1 the left
    const outlineTo = outlineOf(root, knob(OFF.l, OFF.r))
    const floods = partsOf(root, '.fr-b-flood')
    const glass = glassOf(root)
    const paint = () => {
      const l = v.l.get(), rr = v.r.get()
      outlineTo(knob(l, rr, Math.max(0, v.swell.get())))
      // the colour runs from the track's start to the knob's right edge (dragged on and drained off by it), and seeps past it on a hover
      const d = flood(rr, Math.max(0, v.seep.get()))
      for (const e of floods) e.setAttribute('d', d)
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // a leading edge aimed past an end stops there, still moving; the other edge runs into it
    v.r.on('change', (x) => { if (st.wall === 1 && x >= ON.r) { st.wall = 0; v.r.jump(ON.r) } })
    v.l.on('change', (x) => { if (st.wall === -1 && x <= OFF.l) { st.wall = 0; v.l.jump(OFF.l) } })
    return { v, st }
  })
  const { v, st } = r

  if (home(to)) {
    st.wall = 0
    go(v.depth, 0, HOME, 0, o); go(v.swell, 0, HOME, 0, o); go(v.seep, 0, HOME, 0, o)
    if (st.on) return // leaving a switch that is on leaves it on
    go(v.l, OFF.l, HOME, 0, o); go(v.r, OFF.r, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the left edge leads back, aimed past the start; the right edge follows and runs into it
      st.on = false
      if (o.now) { v.l.jump(OFF.l); v.r.jump(OFF.r); return }
      st.wall = -1
      go(v.l, OFF.l - PAST, PRESS, 0, o)
      go(v.r, OFF.r, OPEN, 0.4, o)
      // home again under the finger: it swells and the colour gathers to go again
      go(v.swell, SWELL, OPEN, 0.3, o); go(v.seep, SEEP, OPEN, SEEP_BOUNCE, o)
      return
    }
    if (st.wall) return // still on its way: the hover after the click's press leaves the travel alone
    go(v.l, OFF.l, PRESS, 0.3, o); go(v.r, OFF.r, PRESS, 0.3, o)
    go(v.swell, SWELL, PRESS, 0.4, o) // the finger touches: the knob swells
    go(v.seep, SEEP, OPEN, SEEP_BOUNCE, o) // and the colour gathers at its edge and seeps out
    return
  }
  if (to === 'press') {
    go(v.depth, -0.1, PRESS, 0, o)
    if (st.on) { go(v.l, ON.l - STRETCH, PRESS, 0, o); return } // on, it stretches back toward off
    go(v.r, OFF.r + STRETCH, PRESS, 0, o); go(v.seep, SEEP_PRESS, PRESS, 0.3, o)
    return
  }
  if (to === 'on') {
    go(v.depth, 0, OPEN, 0.3, o)
    if (st.on) { go(v.l, ON.l, PRESS, 0.3, o); return } // the release of a press on a switch that is on: it gathers back
    st.on = true
    go(v.swell, 0, OPEN, 0.3, o); go(v.seep, 0, OPEN, 0, o) // let go: the gathered colour runs out with the knob
    if (o.now) { v.l.jump(ON.l); v.r.jump(ON.r); return }
    // the leading edge goes first, aimed past the end; the tail follows on a slower spring and runs into it there
    st.wall = 1
    go(v.r, ON.r + PAST, PRESS, 0, o)
    go(v.l, ON.l, OPEN, 0.4, o)
  }
}

const PATTERNS: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: patterns,
}

// a toggle: a glass knob on an empty paper track, the colour under the knob
export const icon: Icon = {
  drawing: {
    back: [
      { d: pill(TRACK.x, TRACK.x + TRACK.w, TRACK.h), cls: 'track', paper: true },
      { d: flood(OFF.r), cls: 'flood' },
    ],
    glass: knob(OFF.l, OFF.r),
    marks: [],
  },
  act: PATTERNS,
}

void TIMING
