import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, STAGGER, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import { tweenOf } from '../time'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SCALES · click = the evidence drops, and the scales turn
 *
 *   object   a dark balance on its stand, a big glass block (the claim)
 *            sitting in its left pan, weighing it down; the right pan high
 *            and empty
 *   driver   the evidence, only, dropped piece by piece. Each landing is a
 *            knock on its pan; the third outweighs the claim, and that is
 *            what swings the beam over: the turn. Without the swing it
 *            would be balls dropping into a dish (the look-alike to avoid:
 *            Sound's ball)
 *
 * rest     the beam tipped down on the left under the claim
 * hover    a first piece of evidence hovers over the empty pan
 * press    the glass sharpens
 *
 * click
 *    0ms   three pieces of evidence drop onto the right pan, one after
 *          another, each landing with a knock
 *  turn    as the third lands, the beam swings over: the claim goes up,
 *          the evidence down, past level and settling
 *
 * selected  the beam tipped toward the evidence
 * press on selected  the beam rocks once
 * unselect (lands on hover)  the evidence lifts off and the beam swings
 *          back; the first piece hovers again
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  hover: OPEN, // the first piece coming to hover, or leaving
  drop: PRESS, // each piece's fall: a tween that eases in, gathering speed
  swing: TURN, // the beam swinging over (a balance: it overshoots and settles)
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const PIVOT: P = [12, 5.2] // the beam turns on the top of the post
const BEAM = { half: 7, w: 1.2 } // the beam, either side of the pivot
const STAND = box(11.2, 5.2, 1.6, 14.4, 0.6) + box(6.6, 19.4, 10.8, 2.4, 1.2) + circle(...PIVOT, 1.2) // the post, its foot and the pivot's knob
const TIP = { claim: -12, evidence: 10 } // the beam's angle: down on the left under the claim, then down on the right under the evidence
const PAN = { drop: 5.4, half: 3.6, deep: 2.4 } // a pan hangs this far below the beam's end on its strings: its rim's half-width and its depth
const CLAIM = { w: 7.2, h: 9, r: 1, sink: 1.6 } // the glass claim, tall enough to stand up past the beam (smaller, it hid in its pan), sitting this far down into its pan
const WEIGHT = { r: 1, spots: [[-1.2, 0], [1.2, 0], [0, -1.7]] as P[], fall: 7 } // the evidence: three small weights, where they sit on the pan's rim, and how far they fall
const HOVER_AT = 0.45 // hover: the first piece hangs this share of its fall above the pan
const ROCK = 3 // a press on the turned scales: the beam rocks this many degrees
const PRESS_DEPTH = -0.1

const ends = (deg: number): [P, P] => {
  const t = (deg * Math.PI) / 180, c = Math.cos(t) * BEAM.half, s = Math.sin(t) * BEAM.half
  return [[f(PIVOT[0] - c), f(PIVOT[1] - s)], [f(PIVOT[0] + c), f(PIVOT[1] + s)]]
}
const beamD = (deg: number) => {
  const [a, b] = ends(deg), l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * (BEAM.w / 2), ny = ((b[0] - a[0]) / l) * (BEAM.w / 2)
  return `M${f(a[0] + nx)} ${f(a[1] + ny)}L${f(b[0] + nx)} ${f(b[1] + ny)}L${f(b[0] - nx)} ${f(b[1] - ny)}L${f(a[0] - nx)} ${f(a[1] - ny)}Z`
}
const rim = ([x, y]: P): P => [x, f(y + PAN.drop)]
const panD = (e: P) => { const [x, y] = rim(e); return `M${f(x - PAN.half)} ${y}H${f(x + PAN.half)}A${PAN.half} ${PAN.deep} 0 0 1 ${f(x - PAN.half)} ${y}Z` }
const stringsD = (e: P) => { const [x, y] = rim(e); return `M${e[0]} ${e[1]}L${f(x - PAN.half)} ${y}M${e[0]} ${e[1]}L${f(x + PAN.half)} ${y}` }
const claimD = (deg: number) => { const [x, y] = rim(ends(deg)[0]); return box(f(x - CLAIM.w / 2), f(y + CLAIM.sink - CLAIM.h), CLAIM.w, CLAIM.h, CLAIM.r) }
/** the evidence: each piece k of the way down to its spot (0 not there) */
const weightsD = (deg: number, ks: number[]) => {
  const [x, y] = rim(ends(deg)[1])
  return ks.map((k, i) => (k <= 0 ? '' : circle(f(x + WEIGHT.spots[i][0]), f(y - WEIGHT.r + WEIGHT.spots[i][1] - WEIGHT.fall * (1 - k)), WEIGHT.r))).join('')
}

function argument(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { deg: M(TIP.claim), w: WEIGHT.spots.map(() => M()), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timers: [] as number[] }
    const outline = outlineOf(root, claimD(TIP.claim))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const strings = paths('strings')
    const beam = root.querySelectorAll<SVGPathElement>('.fr-b-beam'), pans = root.querySelectorAll<SVGPathElement>('.fr-b-pans'), weights = root.querySelectorAll<SVGPathElement>('.fr-b-weights')
    const glass = glassOf(root)
    const paint = () => {
      const d = v.deg.get(), [a, b] = ends(d)
      outline(claimD(d))
      for (const p of beam) p.setAttribute('d', beamD(d))
      for (const p of pans) p.setAttribute('d', panD(a) + panD(b))
      for (const p of strings) p.setAttribute('d', stringsD(a) + stringsD(b))
      for (const p of weights) p.setAttribute('d', weightsD(d, v.w.map((x) => x.get())))
      glass(v.depth.get())
    }
    for (const x of [v.deg, v.depth, ...v.w]) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const later = (ms: number, fn: () => void) => st.timers.push(window.setTimeout(fn, ms * opts.slow))
  const stop = () => { st.timers.forEach(clearTimeout); st.timers = [] }
  const { duration } = tweenOf(TIMING.drop, 'easeIn')
  /** a piece falls the rest of the way and lands with a knock on the beam */
  const drop = (i: number, last: boolean) => animate(v.w[i], 1, { duration: duration * opts.slow * (1 - v.w[i].get()), ease: 'easeIn' }).then(() => {
    if (!st.on) return
    if (last) go(v.deg, TIP.evidence, TIMING.swing, 0.45, opts) // it outweighs the claim: the turn
    else knock(v.deg, v.deg.get() + 1.2, TIP.claim, OPEN, 0.5, opts) // a landing jolts the beam
  })
  if (home(to)) {
    stop(); st.on = false
    go(v.deg, TIP.claim, HOME, 0, opts)
    for (const x of [v.depth, ...v.w]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the evidence lifts off and the beam swings back; the first piece hovers again
      stop(); st.on = false
      v.w.forEach((x, i) => go(x, i === 0 ? HOVER_AT : 0, TIMING.hover, 0, opts))
      go(v.deg, TIP.claim, TIMING.swing, 0.4, opts)
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    go(v.w[0], HOVER_AT, TIMING.hover, 0.3, opts)
  }
  if (to === 'press') {
    if (st.on) { knock(v.deg, TIP.evidence + ROCK, TIP.evidence, OPEN, 0.5, opts); return } // the beam rocks once
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.w.forEach((x) => x.jump(1)); v.deg.jump(TIP.evidence); return }
    v.w.forEach((x, i) => later(i * STAGGER * 2, () => { if (x.get() <= 0) x.jump(0.01); drop(i, i === v.w.length - 1) })) // the evidence drops, piece by piece
  }
}

const ARGUMENT: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: argument,
}

const [a0, b0] = ends(TIP.claim)
export const icon: Icon = {
  drawing: {
    back: [STAND, { d: beamD(TIP.claim), cls: 'beam' }, { d: panD(a0) + panD(b0), cls: 'pans' }, { d: '', cls: 'weights' }],
    glass: claimD(TIP.claim),
    marks: [{ d: stringsD(a0) + stringsD(b0), w: 0.4, cls: 'strings', free: true }],
  },
  act: ARGUMENT,
}
