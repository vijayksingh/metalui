import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, knock, partsOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * AUDIO · click = the sound comes on: a speaker's cone
 *
 *   rest     a speaker: a dark magnet, a glass cone flaring out of it,
 *            still and silent
 *   hover    the invitation: the cone draws back, as if before a beat
 *   press    drawn back further, held
 *
 *   click
 *      0ms   the cone is let go: it pushes out past its rest, and the
 *            magnet behind it recoils
 *     0ms+   a sound arc leaves the cone's mouth and travels out
 *    +60ms   a second arc follows it, further
 *            the cone settles back to rest
 *
 *   selected  on: two arcs out in front of the cone
 *   press while selected  the cone draws back a little
 *   unselect  off: the arcs fall back into the cone, the furthest first,
 *             and the cone sinks back, drawn (the hover pose)
 *   leave     one quick slide home (on stays on)
 *   must not look like: Wi-Fi, a radio signal, the Sound kind's ball and
 *            waveform
 *
 * The cone's push is what sends the arcs: each arc is one value (0 in
 * the cone's mouth, 1 out at its place), its size and its ink both
 * from that. The magnet's recoil is the cone's push, mirrored.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  push: 0, // ms: the cone (knock, PRESS: out past rest and back) and the magnet's recoil (knock, PRESS)
  arc1: 0, // ms: the first arc out (OPEN, a little bounce)
  arc2: 60, // ms: the second (STAGGER later)
}

/* the drawing (24 grid) */
const MAGNET = { x: 2.2, y: 8.4, w: 5.6, h: 7.2, r: 1.5 } // the dark magnet at the back
const CONE = { x0: 5.8, x1: 13, h0: 6.6, h1: 15.6, r: 1.4 } // the glass cone: from its throat at the magnet to its mouth
const MID = 12
const ARC = { cx: CONE.x1 - 3.2, spread: 46, w: 1.5, r: [5.2, 9], from: 3.4 } // the arcs: about a point in the cone, their rest radii, and where they start from (the mouth)
const DRAW = -0.8 // hover: the cone drawn back
const HELD = -1.15 // press: further
const PUSH = 1 // the click: out past rest
const RECOIL = -0.35 // the magnet, pushed back by the cone

const f = (n: number) => n.toFixed(3)

/** the cone: a trapezoid with rounded corners, throat to mouth */
const cone = () => {
  const { x0, x1, h0, h1, r } = CONE
  const t0 = MID - h0 / 2, b0 = MID + h0 / 2, t1 = MID - h1 / 2, b1 = MID + h1 / 2
  // straight edges, each corner cut by a quadratic through the corner
  const lerp = (a: [number, number], b: [number, number], d: number): [number, number] => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [a[0] + ((b[0] - a[0]) * d) / len, a[1] + ((b[1] - a[1]) * d) / len]
  }
  const P: [number, number][] = [[x0, t0], [x1, t1], [x1, b1], [x0, b0]]
  let d = ''
  P.forEach((c, i) => {
    const prev = P[(i + 3) % 4], next = P[(i + 1) % 4]
    const a = lerp(c, prev, r), b = lerp(c, next, r)
    d += `${i ? 'L' : 'M'}${f(a[0])} ${f(a[1])}Q${f(c[0])} ${f(c[1])} ${f(b[0])} ${f(b[1])}`
  })
  return d + 'Z'
}

/** an arc of radius r about the arcs' centre */
const arc = (r: number) => {
  const a = (ARC.spread * Math.PI) / 180
  const x = ARC.cx + r * Math.cos(a), y = r * Math.sin(a)
  return `M${f(x)} ${f(MID - y)}A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(MID + y)}`
}

function audio(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { push: M(), recoil: M(), a1: M(), a2: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timer: 0 as ReturnType<typeof setTimeout> | 0 }
    const coneParts = partsOf(root, '.fr-glass')
    const magnet = partsOf(root, '.fr-back')
    const arcs = [1, 2].map((i) => [...root.querySelectorAll<SVGGElement>(`.fr-m-arc${i}`)]) // hidden marks: the class is on a wrapper, the shape inside it
    const glass = glassOf(root)
    const paint = () => {
      for (const el of coneParts) el.style.transform = `translate(${f(v.push.get())}px,0px)`
      for (const el of magnet) el.style.transform = `translate(${f(v.recoil.get())}px,0px)`
      ;[v.a1, v.a2].forEach((a, i) => {
        const k = a.get()
        const rr = ARC.from + (ARC.r[i] - ARC.from) * k + v.push.get() // the arcs ride the cone's push
        for (const g of arcs[i]) { g.querySelector('path')?.setAttribute('d', arc(Math.max(0.5, rr))); g.setAttribute('opacity', f(Math.min(1, Math.max(0, k * 1.6)))) }
      })
      glass(v.depth.get() + 0.06 * v.push.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now
  const later = (ms: number, fn: () => void) => { clearTimeout(st.timer); st.timer = setTimeout(fn, ms * o.slow) }

  if (home(to)) {
    clearTimeout(st.timer)
    go(v.push, 0, HOME, 0, o); go(v.depth, 0, HOME, 0, o)
    if (st.on) return // on stays on
    go(v.a1, 0, HOME, 0, o); go(v.a2, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // off: the arcs fall back into the cone, the furthest first; the cone sinks back, drawn
      st.on = false
      if (o.now) { v.a1.jump(0); v.a2.jump(0); v.push.jump(DRAW); return }
      go(v.a2, 0, PRESS, 0, o)
      later(STAGGER * 0.8, () => go(v.a1, 0, PRESS, 0, opts))
      go(v.push, DRAW, OPEN, 0.3, o)
      return
    }
    go(v.push, DRAW, OPEN, 0.3, o) // drawn back, before a beat
    return
  }
  if (to === 'press') { go(v.push, st.on ? DRAW * 0.6 : HELD, PRESS, 0, o); go(v.depth, -0.06, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.depth, 0, OPEN, 0.3, o)
    if (st.on) { go(v.push, 0, PRESS, 0.4, o); return } // the release of a press while on
    st.on = true
    if (o.now) { v.a1.jump(1); v.a2.jump(1); v.push.jump(0); return }
    // let go: the cone pushes out past rest (the magnet recoils), and its push sends the arcs
    knock(v.push, PUSH, 0, PRESS, 0.4, o)
    knock(v.recoil, RECOIL, 0, PRESS, 0.4, o)
    go(v.a1, 1, OPEN, 0.25, o)
    later(STAGGER, () => go(v.a2, 1, OPEN, 0.25, opts))
  }
}

const AUDIO: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: audio,
}

// a speaker: a dark magnet, a glass cone, two arcs (hidden until it plays)
export const icon: Icon = {
  drawing: {
    back: [box(MAGNET.x, MAGNET.y, MAGNET.w, MAGNET.h, MAGNET.r)],
    glass: cone(),
    marks: [
      { d: arc(ARC.r[0]), w: ARC.w, cls: 'arc1', free: true, hidden: true },
      { d: arc(ARC.r[1]), w: ARC.w, cls: 'arc2', free: true, hidden: true },
    ],
  },
  act: AUDIO,
}

void TIMING
