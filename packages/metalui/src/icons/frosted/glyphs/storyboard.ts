import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, hand, knock, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * STORYBOARD · click = the figure walks the panels, shot by shot
 *
 *   object   a glass storyboard strip of three panels with ink dividers, a
 *            little ink figure standing in the first; the script's pages dark
 *            behind it, above and below
 *   driver   the figure, only. Its hop over each divider is what leaves a
 *            pale copy of it in the panel it left: the shot it was in.
 *            Without the copies it would be a figure walking (the look-alike
 *            to avoid: Gestures' finger dragging)
 *
 * rest     the strip, the figure in its first panel
 * hover    the figure lifts a foot toward the next panel
 * press    the glass sharpens
 *
 * click
 *    0ms   the figure hops across the divider into the second panel
 *  beat    then into the third
 *  each    as it leaves a panel, a pale copy of it stays there
 *
 * selected  three figures, one in each panel: the scene in shots
 * press on selected  the last figure waves
 * unselect (lands on hover)  the copies fade back, the figure walks home
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  hop: PRESS, // each hop over a divider, as the figure does it (hand() runs it 1.6 times longer): quick, a small figure's hop (at OPEN the walk outlasted the click)
  ghost: OPEN, // a copy appearing, or fading
  lift: OPEN, // a foot or an arm lifting
}
const STRIDE = { stick: 0.15, tug: 0.1, over: 0.05 } // a small figure's hop: a crouch, a spring, a little past

const f = (n: number) => +n.toFixed(3)
const STRIP = box(2, 6.4, 20, 9.2, 1.2) // the glass storyboard strip
const PAGES = box(4, 2.4, 16, 6, 1.2) + box(5, 14.4, 14, 7, 1.2) // the script's pages, dark, above and below
const DIVIDERS = 'M8.6 7.2V14.8M15.4 7.2V14.8'
const PANEL = [5.3, 12, 18.7] // the middle of each panel
const FEET = 13.8 // where the figure stands
const HOP = 1.6 // how high it hops over a divider
const GHOST = 0.4 // a copy's strength: pale
const LIFT = { foot: 0.7, arm: 1 } // hover: the foot lifted; press on selected: the arm raised
const PRESS_DEPTH = -0.1

/** the figure at x, raised by up, its front foot lifted by foot and its arm by arm */
const figureD = (x: number, up: number, foot: number, arm: number) => {
  const y = FEET - up, hip = y - 1.3, neck = y - 3.4
  return {
    head: circle(f(x), f(y - 4.3), 0.85),
    body: `M${f(x)} ${f(neck)}V${f(hip)}M${f(x)} ${f(hip)}L${f(x - 1)} ${f(y)}M${f(x)} ${f(hip)}L${f(x + 1 + foot * 0.4)} ${f(y - foot)}M${f(x - 1)} ${f(neck + 0.5)}L${f(x)} ${f(neck + 0.2)}L${f(x + 1)} ${f(neck + 0.7 - arm * 2)}`,
  }
}
/** where the figure is at pos (0 first panel, 2 last): across, and up as it hops */
const at = (pos: number) => {
  const i = Math.min(1, Math.floor(pos)), k = pos - i
  return { x: PANEL[i] + (PANEL[i + 1] - PANEL[i]) * k, up: HOP * Math.sin(Math.PI * Math.min(1, Math.max(0, k))) }
}

function board(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { pos: M(), foot: M(), arm: M(), ghost: [M(), M()], depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timers: [] as number[] }
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const head = paths('head'), body = paths('body')
    const ghostG = [0, 1].map((i) => root.querySelector<SVGGElement>(`.fr-m-ghost${i}`))
    const glass = glassOf(root)
    const paint = () => {
      const { x, up } = at(v.pos.get()), d = figureD(x, up, v.foot.get(), v.arm.get())
      for (const p of head) p.setAttribute('d', d.head)
      for (const p of body) p.setAttribute('d', d.body)
      ghostG.forEach((g, i) => g?.setAttribute('opacity', String(f(v.ghost[i].get()))))
      glass(v.depth.get())
    }
    for (const x of [v.pos, v.foot, v.arm, v.depth, ...v.ghost]) x.on('change', paint)
    // it leaves a panel: a pale copy of it stays there
    v.pos.on('change', (p) => {
      if (!st.on) return
      ;[0, 1].forEach((i) => { if (p > i + 0.3 && v.ghost[i].get() === 0) go(v.ghost[i], GHOST, TIMING.ghost, 0, opts) })
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const later = (ms: number, fn: () => void) => st.timers.push(window.setTimeout(fn, ms * opts.slow))
  const stop = () => { st.timers.forEach(clearTimeout); st.timers = [] }
  if (home(to)) {
    stop(); st.on = false
    for (const x of [v.pos, v.foot, v.arm, v.depth, ...v.ghost]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the copies fade, the figure walks home
      stop(); st.on = false
      v.ghost.forEach((x) => go(x, 0, TIMING.ghost, 0, opts))
      go(v.arm, 0, TIMING.lift, 0, opts); go(v.pos, 0, OPEN, 0, opts)
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    go(v.foot, LIFT.foot, TIMING.lift, 0.4, opts)
  }
  if (to === 'press') {
    if (st.on) { knock(v.arm, LIFT.arm, 0, OPEN, 0.5, opts); return } // the last figure waves
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.pos.jump(2); v.foot.jump(0); v.ghost.forEach((x) => x.jump(GHOST)); return }
    go(v.foot, 0, TIMING.lift, 0, opts)
    hand(v.pos, 1, TIMING.hop, opts, STRIDE).then(() => later(STAGGER * 2, () => { if (st.on) hand(v.pos, 2, TIMING.hop, opts, STRIDE) })) // a hop, a beat, a hop
  }
}

const BOARD: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: board,
}

const still = figureD(PANEL[0], 0, 0, 0)
const ghosts = [0, 1].map((i) => figureD(PANEL[i], 0, 0, 0))
export const icon: Icon = {
  drawing: {
    back: [PAGES],
    glass: STRIP,
    marks: [
      { d: DIVIDERS, w: 0.5 },
      ...ghosts.flatMap((g, i) => [{ d: g.head + g.body, w: 0.55, cls: `ghost${i}`, hidden: true }]),
      { d: still.body, w: 0.55, cls: 'body' },
      { d: still.head, cls: 'head' },
    ],
  },
  act: BOARD,
}
