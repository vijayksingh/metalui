import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import { tweenOf } from '../time'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * WORLD TILE · click = drop the tile in, and the world grows across it
 *
 *   object   a dark board of square cells with a pale river that stops at
 *            the empty end; a glass tile hanging above it
 *   driver   the tile's drop, only. Landing is what jolts the board; being
 *            in, its edges meet the board's, so the river runs on across it;
 *            the water reaching the bank is what sprouts the tree. Without
 *            the river running on it would be a card dropped on a slab (the
 *            look-alike to avoid: Build-up's card on its plan)
 *
 * rest     the board, the river stopping at the empty cells, the tile
 *          hanging tilted above them
 * hover    the tile lowers and turns toward square over its cells
 * press    it dips a hair lower
 *
 * click
 *    0ms   it drops in square, gathering speed, and lands with a knock
 *  land    the board jolts; the river runs on across the tile, left edge
 *          to right, drawn in ink as it flows
 *  then    where the water has reached, a pine pops up on the bank
 *
 * selected  the tile in place, the river across it, the tree
 * press on selected  the tile gives; nothing else changes
 * unselect (lands on hover)  the tree shrinks, the river drains back, the
 *          tile lifts and tilts back to hover over its cells
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  hang: OPEN, // hover: lowering and turning over the cells, or lifting back
  drop: PRESS, // the fall in: short, a tween that eases in, as a fall gathers speed
  flow: OPEN, // the river running across the tile
  tree: OPEN, // the pine popping up (with a bounce)
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const BOARD = { x: 2.2, y: 11.4, w: 19.6, h: 10.4, r: 1.6, seam: 0.5 } // the board of land, four cells by two
const COLS = [7.1, 11.8, 16.5] // the seams between columns
const ROW = 16.4 // the seam between the rows
const TILE = { w: 10, h: 10.4, r: 1.4 } // the glass tile: the size of the empty end, two cells by two
const HUNG = { cx: 15.6, cy: 9.6, tilt: -12 } // rest: hanging above, tilted
const IN = { cx: 16.8, cy: 16.6 } // dropped into the empty end of the board
const LOWER = 0.3 // hover: this share of the way down, and turned as much
const DIP = 0.38 // press: a hair lower
const JOLT = 0.45 // the board's jump when the tile lands
const RIVER = { w: 1.2, on: 'M11.8 16.8Q15 15.4 17 17Q19 18.4 21.8 17.6', to: 'M2.4 17.6Q6 15 9 16.6Q10.6 17.4 11.8 16.8' } // the pale river up to the empty end, and its run across the tile, in ink
const PINE = { x: 17.2, y: 15, s: 1 } // the tree on the bank, at its foot
const PRESS_DEPTH = -0.1

/** a rounded box wound the other way: a hole when cut from a shape box() draws */
const hole = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}a${r} ${r} 0 0 0 ${-r} ${r}v${f(h - 2 * r)}a${r} ${r} 0 0 0 ${r} ${r}h${f(w - 2 * r)}a${r} ${r} 0 0 0 ${r} ${-r}v${f(-(h - 2 * r))}a${r} ${r} 0 0 0 ${-r} ${-r}z`
/** the board, its cells' seams cut through it */
const boardD = () => {
  const { x, y, w, h, r, seam } = BOARD
  return box(x, y, w, h, r) + hole(x + 0.4, ROW, w - 0.8, seam, 0.2) + COLS.map((c) => hole(c, y + 0.4, seam, h - 0.8, 0.2)).join('')
}
/** the tile at p (0 hung, 1 in): moved and turned toward square together */
const tileD = (p: number) => {
  const cx = HUNG.cx + (IN.cx - HUNG.cx) * p, cy = HUNG.cy + (IN.cy - HUNG.cy) * p, deg = HUNG.tilt * (1 - p)
  const { w, h, r } = TILE, x = cx - w / 2, y = cy - h / 2
  const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t)
  const q = ([px, py]: P) => `${f(cx + (px - cx) * c - (py - cy) * s)} ${f(cy + (px - cx) * s + (py - cy) * c)}`
  const a = (pt: P) => `A${r} ${r} 0 0 1 ${q(pt)}`
  return `M${q([x + r, y])}L${q([x + w - r, y])}${a([x + w, y + r])}L${q([x + w, y + h - r])}${a([x + w - r, y + h])}L${q([x + r, y + h])}${a([x, y + h - r])}L${q([x, y + r])}${a([x + r, y])}Z`
}
/** a pine: two tiers and a trunk, standing on (x, y) */
const pineD = (x: number, y: number, k: number) => {
  const p = (dx: number, dy: number) => `${f(x + dx * k)} ${f(y + dy * k)}`
  return `M${p(0, -5)}L${p(2, -2.4)}L${p(1.2, -2.4)}L${p(2.6, -0.8)}L${p(0.35, -0.8)}L${p(0.35, 0)}L${p(-0.35, 0)}L${p(-0.35, -0.8)}L${p(-2.6, -0.8)}L${p(-1.2, -2.4)}L${p(-2, -2.4)}Z`
}

function tileKit(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { p: M(), jolt: M(), flow: M(), tree: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timers: [] as number[] }
    const outline = outlineOf(root, tileD(0))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const river = paths('river'), run = paths('run'), pine = paths('pine')
    const runG = root.querySelector<SVGGElement>('.fr-m-run'), pineG = root.querySelector<SVGGElement>('.fr-m-pine')
    for (const p of run) p.setAttribute('pathLength', '1')
    const board = root.querySelectorAll<SVGPathElement>('.fr-b-board')
    const glass = glassOf(root)
    const paint = () => {
      outline(tileD(v.p.get()))
      const j = `translate(0 ${f(v.jolt.get())})`
      for (const b of board) b.setAttribute('transform', j)
      for (const p of river) p.setAttribute('transform', j)
      const k = v.flow.get()
      if (runG) runG.setAttribute('opacity', k > 0.01 ? '1' : '0')
      for (const p of run) p.style.strokeDasharray = `${f(k)} 1`
      const t = v.tree.get()
      if (pineG) pineG.setAttribute('opacity', t > 0.02 ? '1' : '0')
      for (const p of pine) p.setAttribute('d', pineD(PINE.x, PINE.y, Math.max(0.02, t)))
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
    if (st.on) { // unselect: the tree shrinks, the river drains back, then the tile lifts to hover
      stop(); st.on = false
      go(v.tree, 0, PRESS, 0, opts)
      go(v.flow, 0, PRESS, 0, opts)
      later(STAGGER * 2, () => go(v.p, LOWER, TIMING.hang, 0.3, opts))
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold it dipped
    go(v.p, LOWER, TIMING.hang, 0.35, opts)
  }
  if (to === 'press') {
    if (st.on) { knock(v.depth, PRESS_DEPTH, 0, PRESS, 0.5, opts); return } // in place, the tile only gives
    go(v.p, DIP, PRESS, 0, opts); go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.p.jump(1); v.flow.jump(1); v.tree.jump(1); return }
    const { duration } = tweenOf(TIMING.drop, 'easeIn')
    animate(v.p, 1, { duration: duration * opts.slow, ease: 'easeIn' }).then(() => { // it lands
      if (!st.on) return
      knock(v.jolt, JOLT, 0, OPEN, 0.5, opts) // the board jolts
      go(v.flow, 1, TIMING.flow, 0, opts) // the river runs on across it
      const grown = v.flow.on('change', (k) => { // the water reaches the bank: the tree pops up
        if (k < 0.55) return
        grown()
        if (st.on) go(v.tree, 1, TIMING.tree, 0.5, opts)
      })
    })
  }
}

const TILE_KIT: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: tileKit,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: boardD(), cls: 'board' }],
    glass: tileD(0),
    marks: [
      { d: RIVER.to, w: RIVER.w, cls: 'river', light: true, free: true },
      { d: RIVER.on, w: RIVER.w, cls: 'run', hidden: true },
      { d: pineD(PINE.x, PINE.y, PINE.s), cls: 'pine', hidden: true },
    ],
  },
  act: TILE_KIT,
}
