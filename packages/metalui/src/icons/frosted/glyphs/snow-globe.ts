import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, STAGGER, glassOf, go, knock, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import { tweenOf } from '../time'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SNOW GLOBE · click = shake the snow globe
 *
 *   object   a glass snow globe on a dark base, a little ink house and pine
 *            inside on a dark hill, a few pale flakes settled at the bottom
 *   driver   the shake, only. Shaking is what throws the snow up; the snow
 *            drifting down round the house is the world being its own place.
 *            Without the snow it would be a ball on a stand (the look-alike
 *            to avoid: a crystal ball)
 *
 * rest     the globe, the little world inside, flakes settled at its foot
 * hover    the globe rocks once; two flakes lift
 * press    the globe sharpens
 *
 * click
 *    0ms   it is shaken: left, right, back
 *  swirl   the flakes fly up and round the house
 *  settle  they drift down slowly, each at its own pace, swaying, and come
 *          to rest at the bottom
 *
 * selected  the world calm, the snow fallen
 * press on selected  a small rock; a couple of flakes lift and fall
 * unselect (lands on hover)  any flake still falling settles
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  shake: OPEN, // each shake's knock
  toss: OPEN, // the flakes thrown up
  fall: TURN, // the drift down: three turns' time and more, as snow is slow (a tween that eases out as it lands)
}
const FALL_TURNS = 3 // snow falls slowly: this many turns' time, give or take

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const GLOBE = { cx: 12, cy: 10.4, r: 8.2 } // the glass globe
const BASE = 'M4.6 16.8L19.4 16.8L21 21.8L3 21.8Z' // its dark base
const WORLD = 'M7.8 15.8V11.2L10.6 8.2L13.4 11.2V15.8Z' + box(11.9, 8.4, 1, 2.2, 0.2) + 'M14.4 15.8L15.4 13.4H14.8L16.2 10.2L17.6 13.4H17L18 15.8Z' // the house (walls as wide as the roof, a chimney: a roof wider than the walls read as an upload arrow) and the pine, in ink on the glass (dark behind it they blurred away)
const DOOR = box(10, 12.8, 1.4, 3, 0.3) // its pale door
const MOUND = 'M4.4 16.6Q12 12.6 19.6 16.6L19.4 17.2H4.6Z' // the snowy hill they stand on, dark behind the glass
const FLAKE = 0.45
const SETTLED: P[] = [[6.2, 15.8], [7.8, 16.4], [9.6, 16.6], [11.4, 16.6], [13.2, 16.6], [14.8, 16.4], [16.6, 16.2], [18, 15.4]] // where the flakes lie at rest, along the globe's floor
const PEAK: P[] = [[6.4, 6.4], [9, 4.2], [13.2, 5.4], [16.6, 7.4], [7.6, 9.4], [15.4, 3.8], [11.4, 7.4], [18, 10.6]] // where each is thrown to
const SWAY = 1.2 // how far a flake sways side to side as it falls
const SHAKES = [-0.8, 0.7, -0.4] // the shake: left, right, back
const LIFT = 0.25 // hover: how high the two lifted flakes go, as a share of the throw
const PRESS_DEPTH = -0.1

/** a flake u of the way up (1 at its peak), swaying as it falls */
const flakeAt = (i: number, u: number): P => {
  const [sx, sy] = SETTLED[i], [px, py] = PEAK[i]
  return [f(sx + (px - sx) * u + Math.sin(u * Math.PI * 2 + i) * SWAY * u), f(sy + (py - sy) * u)]
}
const flakesD = (us: number[]) => us.map((u, i) => circle(...flakeAt(i, u), FLAKE)).join('')

function visual(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { x: M(), depth: M(), u: SETTLED.map(() => M()) }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timers: [] as number[] }
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const flakes = paths('flakes')
    const moving = [...root.querySelectorAll<SVGElement>('.fr-glass, .fr-back, .fr-m-flakes')]
    const glass = glassOf(root)
    const paint = () => {
      for (const p of flakes) p.setAttribute('d', flakesD(v.u.map((x) => x.get())))
      for (const el of moving) el.style.transform = `translate(${f(v.x.get())}px, 0)`
      glass(v.depth.get())
    }
    for (const x of [v.x, v.depth, ...v.u]) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const later = (ms: number, fn: () => void) => st.timers.push(window.setTimeout(fn, ms * opts.slow))
  const stop = () => { st.timers.forEach(clearTimeout); st.timers = [] }
  const { duration } = tweenOf(TIMING.fall, 'easeOut')
  /** a flake thrown up to h, then drifting down at its own pace */
  const toss = (i: number, h: number) => {
    go(v.u[i], h, TIMING.toss, 0, opts)
    const up = v.u[i].on('animationComplete', () => {
      up()
      animate(v.u[i], 0, { duration: duration * FALL_TURNS * h * (0.7 + Math.random() * 0.6) * opts.slow, ease: 'easeOut' })
    })
  }
  const shake = (amounts: number[]) => amounts.forEach((a, i) => later(i * STAGGER * 2, () => knock(v.x, a, 0, TIMING.shake, 0.4, opts)))
  if (home(to)) {
    stop(); st.on = false
    for (const x of [v.x, v.depth, ...v.u]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { st.on = false; return } // unselect: whatever is still falling settles on its own
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    shake([SHAKES[2]]); toss(1, LIFT); toss(5, LIFT)
  }
  if (to === 'press') {
    if (st.on) { shake([SHAKES[2]]); toss(2, LIFT); toss(6, LIFT); return } // a small rock, a couple of flakes
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.u.forEach((x) => x.jump(0)); return }
    shake(SHAKES) // shaken
    v.u.forEach((_, i) => later(STAGGER + i * (STAGGER / 3), () => toss(i, 1))) // the snow flies up and drifts down
  }
}

const VISUAL: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: visual,
}

export const icon: Icon = {
  drawing: {
    back: [BASE + MOUND],
    glass: circle(GLOBE.cx, GLOBE.cy, GLOBE.r),
    marks: [{ d: WORLD }, { d: DOOR, light: true }, { d: flakesD(SETTLED.map(() => 0)), cls: 'flakes', light: true, free: true }],
  },
  act: VISUAL,
}
