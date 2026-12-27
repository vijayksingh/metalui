import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * WORKSHOP · click = switch the lamp on, and it leans in to work
 *
 *   object   a desk lamp: a glass shade on a dark jointed arm and base,
 *            over a dark drawing board
 *   driver   the switch, only. Being lit is what makes the lamp lean in
 *            over the board; leaning in is what puts the pool of light on
 *            the sheet. Without the lean it would be a light bulb going on
 *            (the look-alike to avoid: an idea icon)
 *
 * rest     the lamp off, its shade turned away to the side, its unlit bulb
 *          dark behind the glass
 * hover    the shade turns toward the board, curious
 * press    the switch is pressed: the glass sharpens
 *
 * click
 *    0ms   the lamp lights: the dark bulb in the shade turns pale
 *  then    lit, it leans in over the board, the arm bending at its elbow,
 *          and a pool of light opens on the sheet under it
 *
 * selected  the lamp lit and leaning in, the pool on the board
 * press on selected  the bulb flickers once
 * unselect (lands on hover)  the light goes out, the lamp straightens back
 *          to looking at the board
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  look: OPEN, // the shade turning, on hover or back
  light: PRESS, // the bulb coming on: a switch is quick
  lean: OPEN, // the lamp leaning in (with a little bounce: it is sprung)
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const BASE = box(2.4, 18.4, 8, 2.6, 1.2) // the lamp's foot
const FOOT: P = [6.4, 18.6] // where the arm meets the foot
const ELBOW: P = [7.6, 10.4] // the arm's elbow
const JOINT: P = [12, 4.8] // where the shade hangs, straight
const ARM = 1.6 // the arm's thickness
const SHADE = { len: 8, neck: 1.8, mouth: 5.8, cap: 1.6, bulge: 1.4 } // the glass shade: from its joint along its axis to its open mouth
const AIM = { rest: 40, look: 58, on: 80 } // the shade's axis, degrees from pointing right: turned away, looking, at the sheet
const BEND = 12 // lit: how far the upper arm leans in about the elbow
const BOARD = box(10, 15, 12, 6.4, 1) // the dark drawing board under it
const BULB = { r: 2.4, in: 2.2, neck: 1.6 } // the bulb in the shade: dark behind the glass while off, pale once lit
const POOL = { cx: 14.8, cy: 17.6, rx: 4.6, ry: 1.3 } // the pool of light on the sheet
const FLICKER = 0.45 // a press on the lit lamp: the light dips to here and comes back
const PRESS_DEPTH = -0.1

/** the joint, the upper arm leant in by k (0 straight, 1 leant) */
const jointAt = (k: number): P => {
  const t = (BEND * k * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), dx = JOINT[0] - ELBOW[0], dy = JOINT[1] - ELBOW[1]
  return [f(ELBOW[0] + dx * c - dy * s), f(ELBOW[1] + dx * s + dy * c)]
}
/** a bar from a to b */
const bar = ([ax, ay]: P, [bx, by]: P, w: number) => {
  const l = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / l) * (w / 2), ny = ((bx - ax) / l) * (w / 2)
  return `M${f(ax + nx)} ${f(ay + ny)}L${f(bx + nx)} ${f(by + ny)}L${f(bx - nx)} ${f(by - ny)}L${f(ax - nx)} ${f(ay - ny)}Z`
}
const armD = (k: number) => BASE + bar(FOOT, ELBOW, ARM) + bar(ELBOW, jointAt(k), ARM) + circle(...ELBOW, ARM * 0.7)
/** the shade from joint j along aim (degrees) */
const shadeD = (j: P, aim: number) => {
  const t = (aim * Math.PI) / 180, a: P = [Math.cos(t), Math.sin(t)], n: P = [-a[1], a[0]]
  const p = (along: number, side: number) => `${f(j[0] + a[0] * along + n[0] * side)} ${f(j[1] + a[1] * along + n[1] * side)}`
  const { len, neck, mouth, cap, bulge } = SHADE
  return `M${p(0, neck)}L${p(len, mouth)}Q${p(len + bulge, 0)} ${p(len, -mouth)}L${p(0, -neck)}Q${p(-cap, 0)} ${p(0, neck)}Z`
}
const bulbAt = (j: P, aim: number): P => {
  const t = (aim * Math.PI) / 180
  return [f(j[0] + Math.cos(t) * (SHADE.len - BULB.in)), f(j[1] + Math.sin(t) * (SHADE.len - BULB.in))]
}
/** the bulb and its socket, dark, inside the shade */
const socketD = (j: P, aim: number) => bar(j, bulbAt(j, aim), BULB.neck) + circle(...bulbAt(j, aim), BULB.r)
const poolD = `M${POOL.cx - POOL.rx} ${POOL.cy}a${POOL.rx} ${POOL.ry} 0 1 1 ${POOL.rx * 2} 0a${POOL.rx} ${POOL.ry} 0 1 1 ${-POOL.rx * 2} 0z`

function workshop(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { aim: M(AIM.rest), lean: M(), light: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false }
    const outline = outlineOf(root, shadeD(JOINT, AIM.rest))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const bulb = paths('bulb')
    const bulbG = root.querySelector<SVGGElement>('.fr-m-bulb'), poolG = root.querySelector<SVGGElement>('.fr-m-pool')
    const arm = root.querySelectorAll<SVGPathElement>('.fr-b-arm'), socket = root.querySelectorAll<SVGPathElement>('.fr-b-socket')
    const glass = glassOf(root)
    const paint = () => {
      const k = v.lean.get(), j = jointAt(k), aim = v.aim.get(), l = Math.max(0, Math.min(1, v.light.get()))
      outline(shadeD(j, aim))
      for (const p of arm) p.setAttribute('d', armD(k))
      for (const p of socket) p.setAttribute('d', socketD(j, aim))
      for (const p of bulb) p.setAttribute('d', circle(...bulbAt(j, aim), BULB.r))
      if (bulbG) bulbG.setAttribute('opacity', String(f(l)))
      if (poolG) poolG.setAttribute('opacity', String(f(l * Math.max(0, Math.min(1, (k - 0.3) / 0.6))))) // the pool opens as it leans over the sheet
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // lit, it leans in
    v.light.on('change', (l) => {
      if (!st.on || l < 0.6 || v.lean.get() > 0) return
      go(v.lean, 1, TIMING.lean, 0.35, opts)
      go(v.aim, AIM.on, TIMING.lean, 0.35, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  if (home(to)) {
    st.on = false
    go(v.aim, AIM.rest, HOME, 0, opts)
    for (const x of [v.lean, v.light, v.depth]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the light goes out, the lamp straightens back to looking at the board
      st.on = false
      go(v.light, 0, TIMING.light, 0, opts)
      go(v.lean, 0, TIMING.look, 0.3, opts); go(v.aim, AIM.look, TIMING.look, 0.3, opts)
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    go(v.aim, AIM.look, TIMING.look, 0.4, opts)
  }
  if (to === 'press') {
    if (st.on) { knock(v.light, FLICKER, 1, PRESS, 0.6, opts); return } // the bulb flickers
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.light.jump(1); v.lean.jump(1); v.aim.jump(AIM.on); return }
    go(v.light, 1, TIMING.light, 0, opts) // the switch: the bulb lights
  }
}

const WORKSHOP: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: workshop,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: armD(0), cls: 'arm' }, { d: socketD(JOINT, AIM.rest), cls: 'socket' }, BOARD],
    glass: shadeD(JOINT, AIM.rest),
    marks: [
      { d: circle(...bulbAt(JOINT, AIM.rest), BULB.r), cls: 'bulb', light: true, hidden: true },
      { d: poolD, cls: 'pool', light: true, free: true, hidden: true },
    ],
  },
  act: WORKSHOP,
}
