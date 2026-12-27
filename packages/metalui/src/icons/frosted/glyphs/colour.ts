import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { circle } from '../shapes'
import { tweenOf } from '../time'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * COLOUR AND LIGHT · click = a drop of colour, and the water takes it
 *
 *   object   a glass beaker of clear water, a dark dropper dipped in at an
 *            angle, its bulb over the rim
 *   driver   the bulb, squeezed. Letting go is what frees the drop; the drop
 *            landing is what ripples the water and blooms the colour through
 *            it. Without the bloom it would be a dot falling (the look-alike
 *            to avoid: Sound's ball)
 *
 * rest     the beaker, its water line, a little wisp of colour settled at the
 *          bottom, the dropper dipped in
 * hover    the bulb is pinched a little; a bead swells at the tip
 * press    the bulb is squeezed; the bead hangs heavy
 *
 * click
 *    0ms   the bulb lets go and springs round; the drop falls, gathering
 *          speed
 *  land    it meets the water: the water line ripples
 *  then    the colour blooms out through the water, slowly, filling it
 *
 * selected  the water tinted, the dropper still dipped in
 * press on selected  the water line ripples once
 * unselect (lands on hover)  the colour fades back to its wisp; the bulb is
 *          pinched again
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  pinch: OPEN, // hover: the bulb pinched, the bead swelling
  squeeze: PRESS, // press: squeezed
  fall: PRESS, // the drop's fall: a tween that eases in, as a fall gathers speed
  bloom: TURN, // the colour spreading through the water: ink takes its time
  fade: TURN, // and fading out of it
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const BEAKER: P[] = [[3.4, 9.6], [18.6, 9.6], [17.6, 21.8], [4.4, 21.8]] // the glass beaker: low enough that the dropper's tube is seen crossing its rim
const WATER = { y: 12.8, from: 4, to: 18, w: 0.5, ripple: 0.7 } // its water line, in ink
const BULB = { cx: 14.6, cy: 4.4, rx: 2.4, ry: 2.9, pinch: 0.22, squeeze: 0.4 } // the dropper's dark rubber bulb, upright above the rim; how much a pinch and a squeeze narrow it
const TUBE = { from: [14.4, 6.8] as P, tip: [12.2, 15] as P, wide: 1.9, narrow: 0.8 } // its tube, dark, over the rim and down into the water, tapering to the tip
const DROP = { bead: 0.7, heavy: 1.05, fall: 3.2 } // the drop: swelling at the tip, hanging heavy, and how far it falls
const BLOOM = { cx: 11, cy: 17.8, rx: 6.2, ry: 3.8, seed: 0.15, rest: 0.3 } // the colour, blooming through the water from where the drop lands; at rest a little wisp of it settled at the bottom, a quiet hint of what a drop does
const PRESS_DEPTH = -0.1

const beakerD = `M${BEAKER.map((p) => p.join(' ')).join('L')}Z`
/** the bulb, narrowed by k, and the tube down into the water */
const dropperD = (k: number) => {
  const rx = f(BULB.rx * (1 - k)), [ax, ay] = TUBE.from, [bx, by] = TUBE.tip
  const l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l
  const w = TUBE.wide / 2, n = TUBE.narrow / 2
  const tube = `M${f(ax + nx * w)} ${f(ay + ny * w)}L${f(bx + nx * n)} ${f(by + ny * n)}L${f(bx - nx * n)} ${f(by - ny * n)}L${f(ax - nx * w)} ${f(ay - ny * w)}Z`
  return `M${f(BULB.cx - rx)} ${BULB.cy}a${rx} ${BULB.ry} 0 1 1 ${f(rx * 2)} 0a${rx} ${BULB.ry} 0 1 1 ${f(-rx * 2)} 0z` + tube
}
const dropD = (r: number, fall: number) => (r < 0.05 ? '' : circle(TUBE.tip[0], f(TUBE.tip[1] + r * 0.6 + DROP.fall * fall), f(r)))
const bloomD = (k: number) => {
  const s = BLOOM.seed + (1 - BLOOM.seed) * k
  return k < 0.01 ? '' : `M${f(BLOOM.cx - BLOOM.rx * s)} ${BLOOM.cy}a${f(BLOOM.rx * s)} ${f(BLOOM.ry * s)} 0 1 1 ${f(BLOOM.rx * s * 2)} 0a${f(BLOOM.rx * s)} ${f(BLOOM.ry * s)} 0 1 1 ${f(-BLOOM.rx * s * 2)} 0z`
}
const waterD = (w: number) => `M${WATER.from} ${WATER.y}Q${f((WATER.from + WATER.to) / 2 - 3)} ${f(WATER.y - w)} ${f((WATER.from + WATER.to) / 2)} ${WATER.y}T${WATER.to} ${WATER.y}`

function colour(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { pinch: M(), bead: M(), fall: M(), bloom: M(BLOOM.rest), ripple: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false }
    outlineOf(root, beakerD)
    const dropper = root.querySelectorAll<SVGPathElement>('.fr-b-dropper'), drop = root.querySelectorAll<SVGPathElement>('.fr-b-drop'), bloom = root.querySelectorAll<SVGPathElement>('.fr-b-bloom')
    const water = [...root.querySelectorAll<SVGPathElement>('.fr-m-water path, path.fr-m-water')]
    const glass = glassOf(root)
    const paint = () => {
      for (const p of dropper) p.setAttribute('d', dropperD(v.pinch.get()))
      for (const p of drop) p.setAttribute('d', dropD(v.bead.get(), v.fall.get()))
      for (const p of bloom) p.setAttribute('d', bloomD(v.bloom.get()))
      for (const p of water) p.setAttribute('d', waterD(v.ripple.get()))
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
    for (const x of [v.pinch, v.bead, v.fall, v.ripple, v.depth]) go(x, 0, HOME, 0, opts)
    go(v.bloom, BLOOM.rest, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the colour fades out of the water; the bulb is pinched again
      st.on = false
      go(v.bloom, BLOOM.rest, TIMING.fade, 0, opts)
      go(v.pinch, BULB.pinch, TIMING.pinch, 0.3, opts); v.fall.jump(0); go(v.bead, DROP.bead, TIMING.pinch, 0, opts)
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold it squeezed
    go(v.pinch, BULB.pinch, TIMING.pinch, 0.3, opts); go(v.bead, DROP.bead, TIMING.pinch, 0, opts)
  }
  if (to === 'press') {
    if (st.on) { knock(v.ripple, WATER.ripple, 0, OPEN, 0.6, opts); return } // the water ripples
    go(v.pinch, BULB.squeeze, TIMING.squeeze, 0, opts); go(v.bead, DROP.heavy, TIMING.squeeze, 0, opts); go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.pinch.jump(0); v.bead.jump(0); v.fall.jump(0); v.bloom.jump(1); return }
    if (v.bead.get() < DROP.bead) v.bead.jump(DROP.heavy)
    go(v.pinch, 0, OPEN, 0.5, opts) // the bulb springs round
    const { duration } = tweenOf(TIMING.fall, 'easeIn')
    animate(v.fall, 1, { duration: duration * opts.slow, ease: 'easeIn' }).then(() => { // the drop lands
      if (!st.on) return
      v.bead.jump(0); v.fall.jump(0)
      knock(v.ripple, WATER.ripple, 0, OPEN, 0.6, opts) // the water ripples
      go(v.bloom, 1, TIMING.bloom, 0, opts) // and the colour blooms through it
    })
  }
}

const COLOUR: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: colour,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: bloomD(BLOOM.rest), cls: 'bloom' }, { d: dropperD(0), cls: 'dropper' }, { d: '', cls: 'drop' }],
    glass: beakerD,
    marks: [{ d: waterD(0), w: WATER.w, cls: 'water' }],
  },
  act: COLOUR,
}
