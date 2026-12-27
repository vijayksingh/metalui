import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * ALARM · click = the alarm goes off
 *
 *   object   a glass alarm clock face with ink hands over its dark case,
 *            two dark bells on top, a dark hammer between them, dark feet
 *   driver   the hammer, only. Each strike is what knocks its bell and
 *            rings; the ringing is what shakes the clock and hops it on its
 *            feet; when it stops, the hands have jumped to the hour. Without
 *            the ringing it would be a clock (the look-alike to avoid:
 *            Loading's hourglass, Slow's stopwatch)
 *
 * rest     the clock standing still, its hammer upright between the bells
 * hover    the hammer leans toward a bell, ready
 * press    the glass sharpens
 *
 * click
 *    0ms   the hammer rattles bell to bell, quick
 *  ring    each strike knocks its bell: the clock shakes side to side and
 *          hops on its feet, pale ring marks popping out by the bell
 *  stop    it lands; the hands jump to the hour
 *
 * selected  still, the hands on the new time
 * press on selected  one strike, a small hop
 * unselect (lands on hover)  the hands go back; the hammer leans again
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  lean: OPEN, // hover: the hammer leaning toward a bell, or back
  strike: PRESS, // each strike: quick
  hop: OPEN, // the clock's hop and shake settling after each strike
  hands: OPEN, // the hands jumping to the hour
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const FACE = { cx: 12, cy: 13.6, r: 7.6 } // the glass face
const BELLS: P[] = [[6.6, 5.4], [17.4, 5.4]] // the dark bells on top: where each dome's rim sits
const BELL = 3.1 // a dome's radius; tilted outward, on a short stem to the case (round bells read as a cartoon mouse's ears)
const TILT = 34
const HAMMER = { pivot: [12, 6.4] as P, len: 3.4, w: 1, head: 1.1, lean: 14, swing: 26 } // the hammer between the bells: upright at rest, leaning on hover, swinging to each bell
const CASE = { cx: 13.2, cy: 12.6, r: 7.8 } // the clock's dark case behind the face, offset up and right, its rim peeking out
const FEET = box(5.6, 19.4, 2.6, 3, 0.8) + box(15.8, 19.4, 2.6, 3, 0.8) // its two feet
const HANDS = { minute: 5, hour: 3.4, w: 1, rest: { minute: 300, hour: 100 }, rung: { minute: 0, hour: 120 } } // the hands, degrees from twelve: ten to four, then four o'clock once it has rung (hands in a V read as a tick)
const STRIKES = 6 // strikes in the ring
const SHAKE = 0.55 // each strike's knock sideways
const HOP = 0.7 // and up
const RING = { gap: 1.2, r: 1.6, w: 0.6 } // the pale ring marks that pop out by a struck bell
const PRESS_DEPTH = -0.1

/** a bell: a dome tilted outward, its rim at (x, y), and its stem down to the case */
const domeD = ([x, y]: P, s: number) => {
  const t = (TILT * s * Math.PI) / 180, c = Math.cos(t), sn = Math.sin(t)
  const q = (dx: number, dy: number) => `${f(x + dx * c - dy * sn)} ${f(y + dx * sn + dy * c)}`
  const stem = `M${q(-0.5, 0)}L${q(0.5, 0)}L${q(0.5, 2.6)}L${q(-0.5, 2.6)}Z`
  return `M${q(-BELL, 0)}A${BELL} ${BELL} 0 0 1 ${q(BELL, 0)}Z` + stem
}
const bellsD = domeD(BELLS[0], -1) + domeD(BELLS[1], 1) + circle(CASE.cx, CASE.cy, CASE.r)
const hammerD = (deg: number) => {
  const t = (deg * Math.PI) / 180, [px, py] = HAMMER.pivot, tip: P = [f(px + Math.sin(t) * HAMMER.len), f(py - Math.cos(t) * HAMMER.len)]
  const nx = Math.cos(t) * (HAMMER.w / 2), ny = Math.sin(t) * (HAMMER.w / 2)
  return `M${f(px - nx)} ${f(py - ny)}L${f(tip[0] - nx)} ${f(tip[1] - ny)}L${f(tip[0] + nx)} ${f(tip[1] + ny)}L${f(px + nx)} ${f(py + ny)}Z` + circle(...tip, HAMMER.head)
}
const handsD = (minute: number, hour: number) => {
  const end = (deg: number, l: number) => { const t = (deg * Math.PI) / 180; return `${f(FACE.cx + Math.sin(t) * l)} ${f(FACE.cy - Math.cos(t) * l)}` }
  return `M${FACE.cx} ${FACE.cy}L${end(minute, HANDS.minute)}M${FACE.cx} ${FACE.cy}L${end(hour, HANDS.hour)}`
}
/** a ring mark by bell i: two short arcs on its outer side */
const ringD = (i: number) => {
  const [x, y] = BELLS[i], s = i === 0 ? -1 : 1, cx = x + s * (BELL + RING.gap)
  return `M${f(cx)} ${f(y - RING.r)}Q${f(cx + s * RING.r * 0.7)} ${y} ${f(cx)} ${f(y + RING.r)}M${f(cx + s * 1.2)} ${f(y - RING.r * 1.4)}Q${f(cx + s * (1.2 + RING.r))} ${y} ${f(cx + s * 1.2)} ${f(y + RING.r * 1.4)}`
}

function hook(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { x: M(), y: M(), hammer: M(), ringL: M(), ringR: M(), minute: M(HANDS.rest.minute), hour: M(HANDS.rest.hour), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timers: [] as number[] }
    const outline = outlineOf(root, circle(FACE.cx, FACE.cy, FACE.r))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const hands = paths('hands'), ringL = root.querySelector<SVGGElement>('.fr-m-ringL'), ringR = root.querySelector<SVGGElement>('.fr-m-ringR')
    const back = root.querySelectorAll<SVGPathElement>('.fr-b-bells, .fr-b-feet'), hammer = root.querySelectorAll<SVGPathElement>('.fr-b-hammer')
    const glass = glassOf(root)
    const paint = () => {
      const dx = v.x.get(), dy = -v.y.get(), move = `translate(${f(dx)} ${f(dy)})`
      outline(circle(f(FACE.cx + dx), f(FACE.cy + dy), FACE.r))
      for (const p of back) p.setAttribute('transform', move)
      for (const p of hammer) { p.setAttribute('d', hammerD(v.hammer.get())); p.setAttribute('transform', move) }
      for (const p of hands) { p.setAttribute('d', handsD(v.minute.get(), v.hour.get())); p.setAttribute('transform', move) }
      if (ringL) { ringL.setAttribute('opacity', String(f(v.ringL.get()))); ringL.setAttribute('transform', move) }
      if (ringR) { ringR.setAttribute('opacity', String(f(v.ringR.get()))); ringR.setAttribute('transform', move) }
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
  /** one strike on side s (-1 left, 1 right): the hammer hits, the bell rings, the clock jumps */
  const strike = (s: number) => {
    go(v.hammer, HAMMER.swing * s, TIMING.strike, 0, opts)
    knock(s < 0 ? v.ringL : v.ringR, 1, 0, TIMING.hop, 0, opts)
    knock(v.x, -SHAKE * s, 0, TIMING.hop, 0.5, opts)
    knock(v.y, HOP, 0, TIMING.hop, 0.4, opts)
  }
  if (home(to)) {
    stop(); st.on = false
    go(v.minute, HANDS.rest.minute, HOME, 0, opts); go(v.hour, HANDS.rest.hour, HOME, 0, opts)
    for (const x of [v.x, v.y, v.hammer, v.ringL, v.ringR, v.depth]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the hands go back, the hammer leans again
      stop(); st.on = false
      go(v.minute, HANDS.rest.minute, TIMING.hands, 0.2, opts); go(v.hour, HANDS.rest.hour, TIMING.hands, 0.2, opts)
      go(v.hammer, HAMMER.lean, TIMING.lean, 0.3, opts)
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    go(v.hammer, HAMMER.lean, TIMING.lean, 0.4, opts)
  }
  if (to === 'press') {
    if (st.on) { strike(1); later(STAGGER * 2, () => go(v.hammer, 0, TIMING.strike, 0, opts)); return } // one strike, a small hop
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.minute.jump(HANDS.rung.minute); v.hour.jump(HANDS.rung.hour); v.hammer.jump(0); return }
    for (let i = 0; i < STRIKES; i++) later(i * STAGGER * 2, () => strike(i % 2 ? -1 : 1)) // the hammer rattles bell to bell
    later(STRIKES * STAGGER * 2, () => { // it stops: the hands jump to the hour
      go(v.hammer, 0, TIMING.strike, 0.3, opts)
      go(v.minute, HANDS.rung.minute, TIMING.hands, 0.4, opts); go(v.hour, HANDS.rung.hour, TIMING.hands, 0.4, opts)
    })
  }
}

const HOOK: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: hook,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: bellsD, cls: 'bells' }, { d: hammerD(0), cls: 'hammer' }, { d: FEET, cls: 'feet' }],
    glass: circle(FACE.cx, FACE.cy, FACE.r),
    marks: [
      { d: handsD(HANDS.rest.minute, HANDS.rest.hour), w: HANDS.w, cls: 'hands' },
      { d: ringD(0), w: RING.w, cls: 'ringL', free: true, hidden: true },
      { d: ringD(1), w: RING.w, cls: 'ringR', free: true, hidden: true },
    ],
  },
  act: HOOK,
}
