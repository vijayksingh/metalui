import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, STAGGER, glassOf, go, hand, knock, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * TRACE · click = trace the frame, then the next
 *
 *   object   a glass tracing sheet over a dark film strip; the frame under
 *            it shows through blurred, half traced in ink; a pale pen
 *   driver   the pen, only. Its line closing on the hill is what draws the
 *            tick; the tick is what steps the strip on to the next shot.
 *            Without the strip stepping it would be a pen drawing (the
 *            look-alike to avoid: Try it's pen)
 *
 * rest     the sheet over the strip, the trace stopping halfway, the pen
 *          resting at the break
 * hover    the pen lifts off the break, ready
 * press    the pen comes down; the sheet is pressed flat and sharpens
 *
 * click
 *    0ms   the pen runs the rest of the line over the blur, as a hand does
 *  end     the line closes on the hill: a tick draws in the sheet's corner
 *  then    the pen lifts away; the strip steps one frame left, the next
 *          frame's hill sliding in blurred under the copy
 *
 * selected  the whole trace, the tick, the next frame under the sheet
 * press on selected  the sheet gives; nothing else changes
 * unselect (lands on hover)  the strip steps back, the tick and the second
 *          half of the trace wipe off, the pen comes back over the break
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  pen: OPEN, // the pen lifting, coming down, or going away
  trace: OPEN, // the rest of the line, as a hand draws it (hand() runs it 1.6 times longer)
  tick: OPEN, // the tick drawing itself
  step: TURN, // the strip stepping on one frame: a gesture's room, so the next shot is seen arriving
}
const GRIP = { stick: 0.15, tug: 0.1, over: 0.01 } // a pen on paper: a short catch, then a steady line, barely past

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const STRIP = { x: 1, y: 5, w: 22, h: 14, r: 1 } // the film strip, across the frame behind the sheet
const WINDOW = { x: 6.4, y: 7.4, h: 9.2, w: 10.4, r: 0.6, lo: 1.6, hi: 22.4 } // a frame's picture window, cut through the strip; lo and hi keep the cuts inside it
const PITCH = 11 // from one frame to the next: the window and the thin frame line between
const HOLE = { w: 1.6, h: 1.4, r: 0.4, pitch: PITCH / 3, from: 1.6, top: 0.7, bottom: 2.1 } // the sprocket holes, three a frame so a step lands on the same pattern
const SHEET = { cx: 11.6, cy: 12, w: 13, h: 18.4, r: 1.4, tilt: -4 } // the tracing sheet, a little crooked, as it lies on a desk
const HALF = 0.46 // rest: how much of the line is traced (to the first peak's far side)
const SAMPLES = 32 // points along a hill
const PEN = { tipLen: 1.4, len: 6.2, half: 0.75, dir: [0.62, -0.78] as P } // the pen: a slim pale body leaning up and right, its point on the line
const LIFT: P = [0.9, -1.6] // hover: how far the pen lifts off the paper
const AWAY: P = [4.4, -5.2] // where it goes once the copy is done
const TICK = { x: 14.2, y: 5.4, s: 2.8, w: 0.8 } // the tick, in the sheet's top-right corner
const PRESS_DEPTH = -0.1

/** a frame's hill: its height above the window's foot at u (0 to 1 across the window); frames alternate two shots */
const bump = (u: number, at: number, w: number, h: number) => h * Math.exp(-(((u - at) / w) ** 2))
const SHOTS = [
  (u: number) => bump(u, 0.3, 0.22, 6.4) + bump(u, 0.72, 0.2, 4.8), // this shot: the high peak first
  (u: number) => bump(u, 0.34, 0.24, 4) + bump(u, 0.72, 0.17, 6.6), // the next: a low rise, then a steep peak
]
const FOOT = WINDOW.y + WINDOW.h // the windows' foot
const profile = (k: number, u: number): P => [f(WINDOW.x + u * WINDOW.w), f(FOOT - SHOTS[((k % 2) + 2) % 2](u))]

/** a rounded box wound the other way: a hole when cut from a shape box() draws */
const hole = (x: number, y: number, w: number, h: number, r: number) => {
  const rr = Math.min(r, w / 2, h / 2)
  return `M${f(x + rr)} ${y}a${rr} ${rr} 0 0 0 ${-rr} ${rr}v${f(h - 2 * rr)}a${rr} ${rr} 0 0 0 ${rr} ${rr}h${f(w - 2 * rr)}a${rr} ${rr} 0 0 0 ${rr} ${-rr}v${f(-(h - 2 * rr))}a${rr} ${rr} 0 0 0 ${-rr} ${-rr}z`
}
/** a cut from x0 to x1, kept between lo and hi; nothing if too little is left */
const cut = (x0: number, x1: number, lo: number, hi: number, y: number, h: number, r: number) => {
  const a = Math.max(x0, lo), b = Math.min(x1, hi)
  return b - a < 0.3 ? '' : hole(f(a), y, f(b - a), h, r)
}
/** the strip moved by dx: its windows and sprocket holes cut through it */
const stripD = (dx: number) => {
  const { x, y, w, h, r } = STRIP
  let d = box(x, y, w, h, r)
  for (let k = -2; k <= 2; k++) d += cut(WINDOW.x + k * PITCH + dx, WINDOW.x + k * PITCH + dx + WINDOW.w, WINDOW.lo, WINDOW.hi, WINDOW.y, WINDOW.h, WINDOW.r)
  const off = ((dx % HOLE.pitch) + HOLE.pitch) % HOLE.pitch
  for (let hx = HOLE.from + off - HOLE.pitch; hx < WINDOW.hi; hx += HOLE.pitch)
    for (const hy of [y + HOLE.top, y + h - HOLE.bottom]) d += cut(hx, hx + HOLE.w, WINDOW.lo, WINDOW.hi - 0.6, hy, HOLE.h, HOLE.r)
  return d
}
/** the hills standing dark in the windows, moved with the strip */
const hillsD = (dx: number) => {
  let d = ''
  for (let k = -2; k <= 2; k++) {
    const pts: P[] = []
    for (let i = 0; i <= SAMPLES; i++) {
      const u = i / SAMPLES, [px, py] = profile(k, u), xx = px + k * PITCH + dx
      if (xx < WINDOW.lo || xx > WINDOW.hi) continue
      pts.push([f(xx), py])
    }
    if (pts.length < 2) continue
    d += `M${pts[0][0]} ${FOOT}L${pts.map((p) => p.join(' ')).join('L')}L${pts[pts.length - 1][0]} ${FOOT}Z`
  }
  return d
}
/** the trace on the sheet: this shot's hill, drawn up to t */
const traceD = (t: number) => {
  const n = Math.max(1, Math.round(SAMPLES * t))
  return `M${Array.from({ length: n + 1 }, (_, i) => profile(0, (i / n) * t).join(' ')).join('L')}`
}
/** the pen, its point at tip */
const penD = ([tx, ty]: P) => {
  const [ax, ay] = PEN.dir, nx = -ay * PEN.half, ny = ax * PEN.half
  const at = (s: number, side: number): string => `${f(tx + ax * s + nx * side)} ${f(ty + ay * s + ny * side)}`
  return `M${tx} ${ty}L${at(PEN.tipLen, 1)}L${at(PEN.len, 1)}A${PEN.half} ${PEN.half} 0 0 0 ${at(PEN.len, -1)}L${at(PEN.tipLen, -1)}Z`
}
const tickD = `M${TICK.x} ${TICK.y + TICK.s * 0.5}L${f(TICK.x + TICK.s * 0.36)} ${f(TICK.y + TICK.s * 0.86)}L${f(TICK.x + TICK.s)} ${TICK.y}`
/** the sheet: a rounded box turned a little */
const sheetD = () => {
  const { cx, cy, w, h, r, tilt } = SHEET, x = cx - w / 2, y = cy - h / 2
  const t = (tilt * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t)
  const p = ([px, py]: P) => `${f(cx + (px - cx) * c - (py - cy) * s)} ${f(cy + (px - cx) * s + (py - cy) * c)}`
  const a = (q: P) => `A${r} ${r} 0 0 1 ${p(q)}`
  return `M${p([x + r, y])}L${p([x + w - r, y])}${a([x + w, y + r])}L${p([x + w, y + h - r])}${a([x + w - r, y + h])}L${p([x + r, y + h])}${a([x, y + h - r])}L${p([x, y + r])}${a([x + r, y])}Z`
}

function copyFilm(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { t: M(HALF), lift: M(), away: M(), tick: M(), step: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timers: [] as number[] }
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const trace = paths('trace'), pen = paths('pen'), tick = paths('tick')
    const tickG = root.querySelector<SVGGElement>('.fr-m-tick')
    for (const p of tick) p.setAttribute('pathLength', '1')
    const strip = root.querySelectorAll<SVGPathElement>('.fr-b-strip'), hills = root.querySelectorAll<SVGPathElement>('.fr-b-hills')
    const glass = glassOf(root)
    const paint = () => {
      const t = v.t.get(), l = v.lift.get(), a = v.away.get(), dx = -PITCH * v.step.get()
      for (const p of trace) p.setAttribute('d', traceD(t))
      const [tx, ty] = profile(0, t)
      for (const p of pen) {
        p.setAttribute('d', penD([f(tx + LIFT[0] * l + AWAY[0] * a), f(ty + LIFT[1] * l + AWAY[1] * a)]))
        p.style.opacity = String(Math.max(0, 1 - a * 1.4))
      }
      const k = v.tick.get()
      if (tickG) tickG.setAttribute('opacity', k > 0.01 ? '1' : '0')
      for (const p of tick) p.style.strokeDasharray = `${f(k)} 1`
      for (const p of strip) p.setAttribute('d', stripD(dx))
      for (const p of hills) p.setAttribute('d', hillsD(dx))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const later = (ms: number, fn: () => void) => st.timers.push(window.setTimeout(fn, ms * opts.slow))
  const stop = () => { st.timers.forEach(clearTimeout); st.timers = [] }
  if (home(to)) {
    stop(); st.on = false
    go(v.t, HALF, HOME, 0, opts)
    for (const x of [v.lift, v.away, v.tick, v.step, v.depth]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the strip steps back, the copy's second half and the tick wipe off, the pen comes back
      stop(); st.on = false
      go(v.step, 0, TIMING.step, 0, opts)
      go(v.tick, 0, PRESS, 0, opts)
      go(v.t, HALF, TIMING.pen, 0, opts)
      go(v.away, 0, TIMING.pen, 0, opts); go(v.lift, 1, TIMING.pen, 0, opts)
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: the pen stays down
    go(v.lift, 1, TIMING.pen, 0.3, opts)
  }
  if (to === 'press') {
    if (st.on) { knock(v.depth, PRESS_DEPTH, 0, PRESS, 0.5, opts); return } // copied, the sheet only gives
    go(v.lift, 0, PRESS, 0, opts); go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.t.jump(1); v.lift.jump(0); v.away.jump(1); v.tick.jump(1); v.step.jump(1); return }
    go(v.lift, 0, PRESS, 0, opts)
    hand(v.t, 1, TIMING.trace, opts, GRIP).then(() => { // the line closes on the hill
      if (!st.on) return
      go(v.tick, 1, TIMING.tick, 0, opts) // so the copy is ticked
      go(v.away, 1, TIMING.pen, 0, opts) // the pen goes
      later(STAGGER * 3, () => go(v.step, 1, TIMING.step, 0.2, opts)) // and the strip steps on to the next shot
    })
  }
}

const COPY_FILM: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: copyFilm,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: stripD(0), cls: 'strip' }, { d: hillsD(0), cls: 'hills' }],
    glass: sheetD(),
    marks: [
      { d: traceD(HALF), w: 0.8, cls: 'trace' },
      { d: tickD, w: TICK.w, cls: 'tick', hidden: true },
      { d: penD(profile(0, HALF)), cls: 'pen', light: true, free: true },
    ],
  },
  act: COPY_FILM,
}
