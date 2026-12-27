import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, STAGGER, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * TOOLBOX · click = take the wrench out
 *
 *   object   a glass toolbox with a carrying handle, a dark wrench and a
 *            dark screwdriver peeking over its rim behind
 *   driver   the clasps, then the wrench. The clasps opening is what frees
 *            the wrench; the wrench coming down from its turn is what jolts
 *            the box. Without the clasps it would be a shape rising out of a
 *            box (the look-alike to avoid: Folder's page)
 *
 * rest     the closed box, its two clasps down, the tools peeking behind
 * hover    the clasps flip up, and the wrench nudges up, loose
 * press    the box gives
 *
 * click
 *    0ms   the wrench rises out of the box
 *  top     it turns once in the air
 *  down    it drops back to stand out of the box: the clank jolts the box
 *
 * selected  the wrench standing out of the open box
 * press on selected  the box gives; nothing else changes
 * unselect (lands on hover)  the wrench sinks back in and the clasps close
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  clasp: OPEN, // the clasps flipping up, or down
  rise: OPEN, // the wrench rising out
  turn: TURN, // its one turn in the air
  drop: PRESS, // its fall back into the box: quick, it lands with a clank
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const BODY = { x: 2.4, y: 10.4, w: 19.2, h: 11.2, r: 2 } // the box
const HANDLE = { x: 7.6, y: 6.4, w: 8.8, h: 4.2, r: 2, bar: 1.6 } // the carrying handle over the lid: a band, its hole down to the lid
const CLASPS = [4.8, 19.2] // the clasps' middles, along the lid's front edge
const CLASP = { w: 1.8, h: 2.8, r: 0.6 } // a clasp, hanging from its hinge at the lid's edge
const WRENCH = { x: 15.8, y: 11.8, shaft: 9.4, w: 1.8, head: 2.4, hole: 1, tilt: 8 } // the wrench behind the box and the handle's right post, standing on its shaft's middle
const DRIVER = box(6.8, 5.4, 2.8, 7.4, 1.4) + box(7.7, 12.2, 1, 7.4, 0.5) // the screwdriver, behind the carrying handle's left post: its handle over the rim, its shaft down inside the box, seen blurred through it
const NUDGE = 1 // hover: the wrench, loose, rises this far
const RISE = 7 // click: how high it rises before it turns: its middle clears the handle's top, so it turns in the air, not across the box (a long wrench swept the handle and left the tile)
const STAND = 3 // selected: how far it stands out of the box
const SEAM = { y: 14.6, inset: 1.6, w: 0.6 } // the lid's seam across the front, below the clasps (clasps on the seam read as a slider)
const JOLT = 0.5 // the box's jump when the wrench lands
const PRESS_DEPTH = -0.1

/** a rounded box wound the other way: a hole when cut from a shape box() draws */
const hole = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}a${r} ${r} 0 0 0 ${-r} ${r}v${h - 2 * r}a${r} ${r} 0 0 0 ${r} ${r}h${w - 2 * r}a${r} ${r} 0 0 0 ${r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 0 ${-r} ${-r}z`
/** the glass: the box and its handle, the handle's hole open down to the lid; dropped by dy */
const glassD = (dy = 0) => {
  const { x, y, w, h, r } = BODY, H = HANDLE, b = H.bar
  return box(x, y + dy, w, h, r) + box(H.x, H.y + dy, H.w, H.h + 0.6, H.r) + hole(H.x + b, H.y + b + dy, H.w - 2 * b, BODY.y - H.y - b, 0.8)
}
/** a clasp hinged at the lid's edge, swung up by deg (0 hanging down over the front, 180 standing up) */
const claspD = (cx: number, deg: number, dy = 0) => {
  const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), hy = BODY.y + 0.6 + dy
  const q = ([x, y]: P) => `${f(cx + x * c - y * s)} ${f(hy + x * s + y * c)}`
  const { w, h } = CLASP
  return `M${q([-w / 2, 0])}L${q([w / 2, 0])}L${q([w / 2, h])}L${q([-w / 2, h])}Z`
}
/** the wrench: a shaft, a ring head with its hole; raised by up and turned by deg about the shaft's middle */
const wrenchD = (up: number, deg: number) => {
  const { x, shaft, w, head, hole: hr, tilt } = WRENCH, y = WRENCH.y - up
  const t = ((deg + tilt) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t)
  const q = ([px, py]: P): P => [f(x + px * c - py * s), f(y + px * s + py * c)]
  const pts = ([[-w / 2, -shaft / 2 + 1], [w / 2, -shaft / 2 + 1], [w / 2, shaft / 2], [-w / 2, shaft / 2]] as P[]).map(q)
  const [hx, hy] = q([0, -shaft / 2])
  const cw = (cx: number, cy: number, rr: number) => `M${f(cx - rr)} ${cy}a${rr} ${rr} 0 1 1 ${rr * 2} 0a${rr} ${rr} 0 1 1 ${-rr * 2} 0z` // clockwise, as the shaft is
  const ccw = (cx: number, cy: number, rr: number) => `M${f(cx - rr)} ${cy}a${rr} ${rr} 0 1 0 ${rr * 2} 0a${rr} ${rr} 0 1 0 ${-rr * 2} 0z` // the other way: the hole
  return `M${pts.map((p) => p.join(' ')).join('L')}Z` + cw(hx, hy, head) + ccw(hx, hy, hr)
}

const seamD = (dy = 0) => `M${BODY.x + SEAM.inset} ${f(SEAM.y + dy)}H${BODY.x + BODY.w - SEAM.inset}`

function tools(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { clasp: M(), up: M(), spin: M(), jolt: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timers: [] as number[] }
    const outline = outlineOf(root, glassD())
    const clasps = CLASPS.map((_, i) => [...root.querySelectorAll<SVGPathElement>(`path.fr-m-clasp${i}`)])
    const wrench = [...root.querySelectorAll<SVGPathElement>('.fr-b-wrench')]
    const seam = [...root.querySelectorAll<SVGPathElement>('path.fr-m-seam')]
    const glass = glassOf(root)
    const paint = () => {
      const j = -v.jolt.get()
      outline(glassD(j))
      clasps.forEach((els, i) => { for (const x of els) x.setAttribute('d', claspD(CLASPS[i], v.clasp.get(), j)) })
      for (const x of wrench) x.setAttribute('d', wrenchD(v.up.get(), v.spin.get()))
      for (const x of seam) x.setAttribute('d', seamD(j))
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
    for (const x of Object.values(v)) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the wrench sinks back in, then the clasps close
      stop(); st.on = false
      go(v.up, 0, OPEN, 0, opts); go(v.spin, 0, OPEN, 0, opts)
      later(STAGGER * 2, () => go(v.clasp, 0, TIMING.clasp, 0.3, opts))
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    go(v.clasp, 180, TIMING.clasp, 0.35, opts); go(v.up, NUDGE, OPEN, 0.5, opts)
  }
  if (to === 'press') {
    if (st.on) { knock(v.depth, PRESS_DEPTH, 0, PRESS, 0.5, opts); return } // open, it only gives
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.clasp.jump(180); v.up.jump(STAND); v.spin.jump(0); return }
    go(v.clasp, 180, TIMING.clasp, 0.35, opts)
    go(v.up, RISE, TIMING.rise, 0, opts) // it rises out
    const turn = v.up.on('change', (u) => { // near the top, it turns once
      if (u < RISE * 0.7) return
      turn()
      v.spin.jump(0)
      go(v.spin, 360, TIMING.turn, 0, opts)
      const done = v.spin.on('animationComplete', () => {
        done()
        if (!st.on) return
        v.spin.jump(0)
        go(v.up, STAND, TIMING.drop, 0, opts) // and drops back to stand in the box
        const landed = v.up.on('animationComplete', () => { landed(); if (st.on) knock(v.jolt, JOLT, 0, OPEN, 0.5, opts) }) // the clank: the box jumps
      })
    })
  }
}

const TOOLS: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: tools,
}

export const icon: Icon = {
  drawing: {
    back: [DRIVER, { d: wrenchD(0, 0), cls: 'wrench' }],
    glass: glassD(),
    marks: [{ d: seamD(), w: SEAM.w, cls: 'seam' }, ...CLASPS.map((x, i) => ({ d: claspD(x, 0), cls: `clasp${i}`, free: true }))],
  },
  act: TOOLS,
}
