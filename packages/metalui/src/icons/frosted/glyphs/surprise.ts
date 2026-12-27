import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SURPRISE · click = wind it to the end, and the jack pops
 *
 *   object   a glass jack-in-the-box, its two lid flaps ajar over the dark
 *            jack's head; a crank on its side, in ink
 *   driver   the crank, only. Its last turn is what throws the flaps open;
 *            the flaps opening is what lets the jack pop; the pop is too
 *            far, so it settles, and its jump is what jolts the box. Without
 *            the overshoot and the settle it would be a lid opening (the
 *            look-alike to avoid: Close's cabinet doors)
 *
 * rest     the box, its flaps pushed ajar by the jack's head, its eyes
 *          peeking out over them
 * hover    the crank turns a quarter; the flaps rattle
 * press    the crank is held: the flaps press shut, the head ducks
 *
 * click
 *    0ms   the crank turns its last full turn
 *  pop     the flaps fly open and the jack springs up out of the box,
 *          stretched as it goes, too far
 *  settle  it comes back, squashes and settles nodding on its spring;
 *          the box jolts as it jumps
 *
 * selected  the jack up on its spring, the flaps open
 * press on selected  the jack bobs once
 * unselect (lands on hover)  the jack sinks back in, the flaps fall ajar
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  crank: OPEN, // a turn of the crank: the hover's quarter, or the last whole turn
  flaps: PRESS, // the flaps flying open, thrown
  pop: OPEN, // the jack's spring: bounce 0.6, so it goes too far and settles
  sink: OPEN, // unselect: the jack sinking back in
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const BODY = { x: 3.6, y: 8.6, w: 15.2, h: 10.6, r: 1.6 } // the box
const FLAP = { len: 7.2, thick: 2.2, left: [2.8, 8.8] as P, right: [19.6, 8.8] as P } // the lid's two flaps, hinged at the box's top corners
const AJAR = 14 // rest: degrees the flaps are pushed up by the jack peeking between them
const RATTLE = 18 // hover: the flaps knocked up this far, and back
const OPENED = 95 // the flaps thrown open, standing just past upright
const JACK = { cx: 11.2, cy: 7.4, r: 2.9, up: 3, body: 4.8, floor: 1.4 } // the jack's head: curled in under the flaps, and how far it pops up; under it its body, down to the box's floor, seen blurred through the glass
const DUCK = -0.25 // press: the head ducks under the shut flaps
const BOB = 0.82 // a press on the popped jack: it dips to here and springs back
const STRETCH = 0.03 // how much its speed stretches it, per unit a second
const EYES = { dx: 1.15, dy: -0.7, r: 0.5 } // its eyes, pale: peeking over the flaps at rest, hidden when it ducks
const SPRING = { coils: 4, half: 1.3, w: 0.6 } // the spring on its body, between the head and the box, pale on the dark
const CRANK = { at: [19.8, 14] as P, arm: 2.2, knob: 0.7, w: 1, rest: 90 } // the crank: an axle out of the box's side, an arm, a knob; resting pointing down
const JOLT = 0.5 // the box's jump as the jack pops
const PRESS_DEPTH = -0.1

/** a flap at deg: a bar from its hinge, swung up toward the middle */
const flapD = (side: 'left' | 'right', deg: number, dy = 0) => {
  const a = (deg * Math.PI) / 180, [hx, hy0] = FLAP[side], hy = hy0 + dy
  const t = side === 'left' ? -a : Math.PI + a
  const d: P = [Math.cos(t), Math.sin(t)], n: P = side === 'left' ? [Math.sin(t), -Math.cos(t)] : [-Math.sin(t), Math.cos(t)]
  const p = (s: number, k: number) => `${f(hx + d[0] * s + n[0] * k)} ${f(hy + d[1] * s + n[1] * k)}`
  const pts = [p(0, 0), p(FLAP.len, 0), p(FLAP.len, FLAP.thick), p(0, FLAP.thick)]
  if (side === 'left') pts.reverse() // wound clockwise, as box() is, so where they touch the two join instead of cutting
  return `M${pts.join('L')}Z`
}
/** the glass: the box and its two flaps, dropped by dy */
const glassD = (deg: number, dy = 0) => {
  const { x, y, w, h, r } = BODY
  return box(x, y + dy, w, h, r) + flapD('left', deg, dy) + flapD('right', deg, dy)
}
/** the jack's head at up (0 in, 1 out), stretched by s */
const headD = (up: number, s: number) => {
  const cy = JACK.cy - JACK.up * up, ry = JACK.r * (1 + s), rx = JACK.r * (1 - s * 0.5)
  return `M${f(JACK.cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 1 ${f(rx * 2)} 0a${f(rx)} ${f(ry)} 0 1 1 ${f(-rx * 2)} 0z`
}
/** the jack: its head and its body, the body stretching down to the box's floor as it rises */
const jackD = (up: number, s: number) => {
  const top = JACK.cy - JACK.up * up + JACK.r * (1 + s) - 0.8, floor = BODY.y + BODY.h - JACK.floor
  return headD(up, s) + (floor - top > 1 ? box(JACK.cx - JACK.body / 2, f(top), JACK.body, f(floor - top), 1) : '')
}
const springD = (up: number, s: number) => {
  const top = JACK.cy - JACK.up * up + JACK.r * (1 + s) - 0.4, foot = BODY.y + 0.4
  if (foot - top < 0.6) return ''
  const n = SPRING.coils * 2, pts = Array.from({ length: n + 1 }, (_, i) => `${f(JACK.cx + (i === 0 || i === n ? 0 : i % 2 ? SPRING.half : -SPRING.half))} ${f(foot - ((foot - top) * i) / n)}`)
  return `M${pts.join('L')}`
}
const eyesD = (up: number) => {
  const cy = JACK.cy - JACK.up * up + EYES.dy
  return circle(f(JACK.cx - EYES.dx), f(cy), EYES.r) + circle(f(JACK.cx + EYES.dx), f(cy), EYES.r)
}
const crankD = (deg: number, dy = 0) => {
  const a = (deg * Math.PI) / 180, [x, y0] = CRANK.at, y = y0 + dy
  const ex = f(x + Math.cos(a) * CRANK.arm), ey = f(y + Math.sin(a) * CRANK.arm)
  return `M${BODY.x + BODY.w} ${y}H${x}L${ex} ${ey}`
}
const knobD = (deg: number, dy = 0) => {
  const a = (deg * Math.PI) / 180, [x, y0] = CRANK.at
  return circle(f(x + Math.cos(a) * CRANK.arm), f(y0 + dy + Math.sin(a) * CRANK.arm), CRANK.knob)
}

function moves(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { flaps: M(AJAR), up: M(), crank: M(CRANK.rest), jolt: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false }
    const outline = outlineOf(root, glassD(AJAR))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const spring = paths('spring'), eyes = paths('eyes'), crank = paths('crank'), knob = paths('knob')
    const eyesG = root.querySelector<SVGGElement>('.fr-m-eyes')
    const jack = root.querySelectorAll<SVGPathElement>('.fr-b-jack')
    const glass = glassOf(root)
    const paint = () => {
      const up = v.up.get(), j = -v.jolt.get()
      const s = Math.max(-0.25, Math.min(0.3, v.up.getVelocity() * opts.slow * STRETCH))
      outline(glassD(v.flaps.get(), j))
      for (const p of jack) p.setAttribute('d', jackD(up, s))
      for (const p of spring) p.setAttribute('d', springD(up, s))
      for (const p of eyes) p.setAttribute('d', eyesD(up))
      if (eyesG) eyesG.setAttribute('opacity', String(Math.max(0, Math.min(1, 1 + up * 6))))
      for (const p of crank) p.setAttribute('d', crankD(v.crank.get(), j))
      for (const p of knob) p.setAttribute('d', knobD(v.crank.get(), j))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  if (home(to)) {
    st.on = false
    go(v.flaps, AJAR, HOME, 0, opts); go(v.crank, CRANK.rest, HOME, 0, opts)
    for (const x of [v.up, v.jolt, v.depth]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the jack sinks back in, the flaps fall ajar over it
      st.on = false
      go(v.up, 0, TIMING.sink, 0, opts)
      go(v.flaps, AJAR, TIMING.sink, 0.3, opts)
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: the crank is held
    go(v.crank, CRANK.rest + 90, TIMING.crank, 0.3, opts) // a quarter turn
    knock(v.flaps, RATTLE, AJAR, OPEN, 0.5, opts) // and the flaps rattle
  }
  if (to === 'press') {
    if (st.on) { knock(v.up, BOB, 1, OPEN, 0.6, opts); return } // the jack bobs once
    go(v.flaps, 0, PRESS, 0, opts); go(v.up, DUCK, PRESS, 0, opts); go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.flaps.jump(OPENED); v.up.jump(1); v.crank.jump(CRANK.rest); return }
    const from = v.crank.get()
    go(v.crank, from + 360 - ((from - CRANK.rest) % 360), TIMING.crank, 0, opts) // the last turn, round to where it rests
    const done = v.crank.on('animationComplete', () => {
      done()
      if (!st.on) return
      v.crank.jump(CRANK.rest)
      go(v.flaps, OPENED, TIMING.flaps, 0.3, opts) // the flaps fly open
      go(v.up, 1, TIMING.pop, 0.6, opts) // the jack pops, too far, and settles
      knock(v.jolt, JOLT, 0, OPEN, 0.5, opts) // the box jolts
    })
  }
}

const MOVES: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: moves,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: jackD(0, 0), cls: 'jack' }],
    glass: glassD(AJAR),
    marks: [
      { d: springD(0, 0), w: SPRING.w, cls: 'spring', light: true, free: true },
      { d: eyesD(0), cls: 'eyes', light: true, free: true },
      { d: crankD(CRANK.rest), w: CRANK.w, cls: 'crank', free: true },
      { d: knobD(CRANK.rest), cls: 'knob', free: true },
    ],
  },
  act: MOVES,
}
