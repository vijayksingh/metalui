import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, STAGGER, glassOf, go, hand, knock, outlineOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * BOOKSHELF · click = shelve the how-to book
 *
 *   object   a glass how-to book leaning at the end of a shelf of dark books
 *   driver   the book, only, pushed by a hand. Its arrival is what bumps the
 *            row; the bump is what makes each dark book rock in turn; being
 *            shelved is what lights its spine and shows its ribbon. Without
 *            the row answering it would be a card standing up (the
 *            look-alike to avoid: Lists' card file)
 *
 * rest     the glass book leaning on the row, its bottom corner lifted
 * hover    it tips toward upright
 * press    it is lifted a hair off the shelf
 *
 * click
 *    0ms   a hand stands it up and pushes it into its place in the row
 *  arrive  the row is bumped: the dark books rock one after another, a
 *          beat apart, and settle; a spark lights the top of its spine
 *  then    a pale bookmark ribbon slips out of its foot over the shelf's edge
 *
 * selected  upright in the row, its ribbon hanging over the shelf
 * press on selected  the glass gives; nothing else changes
 * unselect (lands on hover)  the ribbon tucks in and it tips back out to lean
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  tip: OPEN, // hover: toward upright, and back out on unselect
  shelve: OPEN, // the push, as a hand does it (hand() runs it 1.6 times longer)
  rock: TURN, // each dark book rocking and settling
  ribbon: OPEN, // the ribbon slipping out
}
const GRIP = { stick: 0.2, tug: 0.1, over: 0.03 } // a book is light: a short strain, a push, a hair too far

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const SHELF = { y: 19, box: box(2, 19, 20, 2.4, 1) } // the shelf the books stand on
const BOOK = { w: 7.4, h: 14.6, r: 1.1 } // the glass book: the hero, so wider than the dark ones
const LEAN = { at: 10.8, deg: 14 } // rest: it leans right on the row, standing on its bottom-right corner here
const HOME_AT = 14.2 // shelved: its bottom-right corner here, upright, in front of the first dark book
const TIP = 0.3 // hover: this share of the way upright
const LIFT = 0.5 // press: how far it is lifted off the shelf
const ROW = [ // the dark books: left, top, width
  { x: 11.4, top: 5.2, w: 2.8 },
  { x: 14.8, top: 7.2, w: 2.6 },
  { x: 17.8, top: 6, w: 2.4 },
]
const ROCK = 5 // degrees each dark book rocks when bumped
const SPARK = { r: 1.8, above: 1.6 } // the spark at the top of its spine
const RIBBON = { x: 1.2, len: 2.4, w: 1.1 } // the bookmark ribbon: right of the spine's middle, hanging out of its foot over the shelf's edge (out of the top it read as an antenna)
const PRESS_DEPTH = -0.1
const HOVER_DEPTH = 0.06

/** the book's pose at p (0 leaning, 1 shelved), lifted by lift: a point in the book's own frame (from its bottom-right corner) to the icon */
const pose = (p: number, lift: number) => {
  const at = LEAN.at + (HOME_AT - LEAN.at) * p, deg = LEAN.deg * (1 - p)
  const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t)
  return ([x, y]: P): string => `${f(at + x * c - y * s)} ${f(SHELF.y - lift + x * s + y * c)}`
}
const bookD = (p: number, lift = 0) => {
  const q = pose(p, lift), { w, h, r } = BOOK
  const a = (pt: P) => `A${r} ${r} 0 0 1 ${q(pt)}`
  return `M${q([-w + r, -h])}L${q([-r, -h])}${a([0, -h + r])}L${q([0, -r])}${a([-r, 0])}L${q([-w + r, 0])}${a([-w, -r])}L${q([-w, -h + r])}${a([-w + r, -h])}Z`
}
/** the spine's bands, near its top and its foot */
const bandsD = (p: number, lift = 0) => {
  const q = pose(p, lift), band = (y: number) => `M${q([-BOOK.w + 1.2, y])}L${q([-1.2, y])}`
  return band(-BOOK.h + 2.6) + band(-BOOK.h + 4) + band(-2.4)
}
const ribbonD = (p: number, lift: number, out: number) => {
  const q = pose(p, lift), x = -BOOK.w / 2 + RIBBON.x, half = RIBBON.w / 2, end = -0.6 + (RIBBON.len + 0.6) * Math.max(0.01, out)
  return `M${q([x - half, -0.6])}L${q([x + half, -0.6])}L${q([x + half, end])}L${q([x, end - 0.5])}L${q([x - half, end])}Z` // a strip with a notched end
}
/** a dark book of the row, rocked by deg about its bottom-right corner */
const rowD = (i: number, deg: number) => {
  const b = ROW[i], cx = b.x + b.w, t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t)
  const q = ([x, y]: P) => `${f(cx + (x - cx) * c - (y - SHELF.y) * s)} ${f(SHELF.y + (x - cx) * s + (y - SHELF.y) * c)}`
  return `M${q([b.x, b.top])}L${q([cx, b.top])}L${q([cx, SHELF.y])}L${q([b.x, SHELF.y])}Z`
}
const sparkD = (k: number) => {
  const cx = HOME_AT - BOOK.w / 2, cy = SHELF.y - BOOK.h - SPARK.above, r = SPARK.r * k
  return k < 0.02 ? '' : `M${cx} ${f(cy - r)}Q${cx} ${cy} ${f(cx + r)} ${cy}Q${cx} ${cy} ${cx} ${f(cy + r)}Q${cx} ${cy} ${f(cx - r)} ${cy}Q${cx} ${cy} ${cx} ${f(cy - r)}Z`
}

function skills(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { p: M(), lift: M(), ribbon: M(), spark: M(), depth: M(), rock: ROW.map(() => M()) }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, pushing: false, timers: [] as number[] }
    const outline = outlineOf(root, bookD(0))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const bands = paths('bands'), ribbon = paths('ribbon'), spark = paths('spark')
    const ribbonG = root.querySelector<SVGGElement>('.fr-m-ribbon')
    const row = ROW.map((_, i) => [...root.querySelectorAll<SVGPathElement>(`.fr-b-row${i}`)])
    const glass = glassOf(root)
    const paint = () => {
      const p = v.p.get(), l = v.lift.get(), out = v.ribbon.get()
      outline(bookD(p, l))
      for (const x of bands) x.setAttribute('d', bandsD(p, l))
      for (const x of ribbon) x.setAttribute('d', ribbonD(p, l, out))
      if (ribbonG) ribbonG.setAttribute('opacity', String(Math.min(1, out * 3)))
      for (const x of spark) x.setAttribute('d', sparkD(v.spark.get()))
      row.forEach((els, i) => { for (const x of els) x.setAttribute('d', rowD(i, v.rock[i].get())) })
      glass(v.depth.get())
    }
    for (const x of [v.p, v.lift, v.ribbon, v.spark, v.depth, ...v.rock]) x.on('change', paint)
    // it arrives in its place: the row is bumped, each book rocking a beat after the last; the spine lights; the ribbon slips out
    v.p.on('change', (p) => {
      if (!st.pushing || p < 0.98) return
      st.pushing = false
      v.rock.forEach((x, i) => st.timers.push(window.setTimeout(() => knock(x, ROCK, 0, TIMING.rock, 0.55, opts), i * STAGGER * opts.slow)))
      knock(v.spark, 1, 0, TURN, 0, opts)
      go(v.lift, 0, PRESS, 0, opts)
      st.timers.push(window.setTimeout(() => go(v.ribbon, 1, TIMING.ribbon, 0.4, opts), STAGGER * 2 * opts.slow))
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const stop = () => { st.pushing = false; st.timers.forEach(clearTimeout); st.timers = [] }
  if (home(to)) {
    stop(); st.on = false
    for (const x of [v.p, v.lift, v.ribbon, v.spark, v.depth, ...v.rock]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the ribbon tucks in, and it tips back out to lean
      stop(); st.on = false
      go(v.ribbon, 0, PRESS, 0, opts)
      go(v.p, TIP, TIMING.tip, 0.3, opts); go(v.depth, HOVER_DEPTH, OPEN, 0, opts)
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold it lifted
    go(v.p, TIP, TIMING.tip, 0.3, opts); go(v.depth, HOVER_DEPTH, OPEN, 0.3, opts)
  }
  if (to === 'press') {
    if (st.on) { knock(v.depth, PRESS_DEPTH, 0, PRESS, 0.5, opts); return } // shelved, it only gives
    go(v.lift, LIFT, PRESS, 0, opts); go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    if (o.now) { v.p.jump(1); v.lift.jump(0); v.ribbon.jump(1); v.depth.jump(0); return }
    st.pushing = true
    go(v.depth, 0, OPEN, 0.3, opts)
    hand(v.p, 1, TIMING.shelve, opts, GRIP)
  }
}

const SKILLS: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: skills,
}

export const icon: Icon = {
  drawing: {
    back: [...ROW.map((_, i) => ({ d: rowD(i, 0), cls: `row${i}` })), SHELF.box],
    glass: bookD(0),
    marks: [
      { d: bandsD(0), w: 0.7, cls: 'bands' },
      { d: ribbonD(0, 0, 0), cls: 'ribbon', light: true, free: true, hidden: true },
      { d: '', cls: 'spark', light: true, free: true },
    ],
  },
  act: SKILLS,
}
