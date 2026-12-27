import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, STAGGER, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SCRIPT · click = the page rolls up into a megaphone
 *
 *   object   a glass script page with lines of words in ink, the next page
 *            dark behind it, a dark hand-grip behind its lower-right corner
 *   driver   the page rolling, only. Rolling into a cone is what squeezes
 *            the written lines away; being a megaphone is what sends the
 *            words out as sound. Without the arcs it would be a page folding
 *            (the look-alike to avoid: Audio's speaker)
 *
 * rest     the page, its lines, the grip behind its corner
 * hover    the page starts to curl toward a cone
 * press    the glass sharpens
 *
 * click
 *    0ms   the page rolls itself into a cone: its left edge pinches to a
 *          narrow mouthpiece, its right edge opens wide; the lines squeeze
 *          into it and fade; the grip swings under it as the handle
 *  out     sound arcs come out of the wide mouth, one after another, and
 *          fade as they travel
 *
 * selected  the megaphone, a last arc held at its mouth
 * press on selected  another arc goes out
 * unselect (lands on hover)  it unrolls back into the page; the words come
 *          back
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  roll: OPEN, // the page rolling into the cone, or back (with a bounce)
  arc: TURN, // each arc travelling out and fading
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const PAGE: P[] = [[3, 3], [16.4, 3], [16.4, 19.4], [3, 19.4]] // the page: top-left, top-right, bottom-right, bottom-left
const CONE: P[] = [[2.6, 9.4], [15.6, 3.4], [15.6, 19.6], [2.6, 13.6]] // and rolled into a cone: the mouthpiece left, the mouth right
const CURL = 0.12 // hover: how far toward the cone it curls
const LINES = [[0.18, 0.24, 0.82], [0.18, 0.4, 0.82], [0.18, 0.56, 0.82], [0.18, 0.72, 0.6]] // the lines of words: start, row, end, as shares of the page
const GRIP = { from: [13.4, 14.6] as P, to: [6.8, 14.2] as P, w: 4, h: 7, r: 1.2 } // the dark grip: behind the page's corner, then under the cone as its handle
const ARC = { at: [15.6, 11.5] as P, r: 2.4, travel: 4.2, spread: 46, w: 0.8, held: 0.18 } // the sound arcs from the mouth: their first radius, how far they travel, their half-angle; where the last one is held
const ARCS = 3 // pale: they travel over the dark next page, where ink vanished
const NEXT = box(8.2, 1.6, 13.6, 16.2, 1.4) // the script's next page, dark, behind and up to the right
const PRESS_DEPTH = -0.1

const lerp = (a: P, b: P, k: number): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
const quad = (k: number) => PAGE.map((p, i) => lerp(p, CONE[i], k))
const glassD = (k: number) => `M${quad(k).map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`
/** a point of the page at (u, v), carried into the rolled shape */
const onPage = (q: P[], u: number, v: number): P => lerp(lerp(q[0], q[1], u), lerp(q[3], q[2], u), v)
const linesD = (k: number) => {
  const q = quad(k)
  return LINES.map(([a, v, b]) => { const s = onPage(q, a, v), e = onPage(q, b, v); return `M${f(s[0])} ${f(s[1])}L${f(e[0])} ${f(e[1])}` }).join('')
}
const gripD = (k: number) => { const [x, y] = lerp(GRIP.from, GRIP.to, k); return box(f(x), f(y), GRIP.w, GRIP.h, GRIP.r) }
/** an arc d of the way out */
const arcD = (d: number) => {
  const r = ARC.r + ARC.travel * d, a = (ARC.spread * Math.PI) / 180, [cx, cy] = ARC.at
  return `M${f(cx + r * Math.cos(-a))} ${f(cy + r * Math.sin(-a))}A${f(r)} ${f(r)} 0 0 1 ${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`
}

function script(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { roll: M(), arcs: Array.from({ length: ARCS }, () => M()), held: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timers: [] as number[], next: 0 }
    const outline = outlineOf(root, glassD(0))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const lines = paths('lines'), arcs = v.arcs.map((_, i) => paths(`arc${i}`)), held = paths('held')
    const linesG = root.querySelector<SVGGElement>('.fr-m-lines'), heldG = root.querySelector<SVGGElement>('.fr-m-held')
    const arcG = v.arcs.map((_, i) => root.querySelector<SVGGElement>(`.fr-m-arc${i}`))
    const grip = root.querySelectorAll<SVGPathElement>('.fr-b-grip')
    const glass = glassOf(root)
    const paint = () => {
      const k = v.roll.get()
      outline(glassD(k))
      for (const p of lines) p.setAttribute('d', linesD(k))
      if (linesG) linesG.style.opacity = String(f(Math.max(0, 1 - Math.max(0, k - 0.3) / 0.4)))
      for (const p of grip) p.setAttribute('d', gripD(k))
      v.arcs.forEach((x, i) => {
        const d = x.get()
        for (const p of arcs[i]) p.setAttribute('d', arcD(d))
        arcG[i]?.setAttribute('opacity', d > 0.001 && d < 0.999 ? String(f(1 - d)) : '0')
      })
      for (const p of held) p.setAttribute('d', arcD(ARC.held))
      heldG?.setAttribute('opacity', String(f(v.held.get())))
      glass(v.depth.get())
    }
    for (const x of [v.roll, v.held, v.depth, ...v.arcs]) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const later = (ms: number, fn: () => void) => st.timers.push(window.setTimeout(fn, ms * opts.slow))
  const stop = () => { st.timers.forEach(clearTimeout); st.timers = [] }
  /** one arc goes out of the mouth */
  const shout = () => { const x = v.arcs[st.next++ % ARCS]; x.jump(0.001); go(x, 0.999, TIMING.arc, 0, opts) }
  if (home(to)) {
    stop(); st.on = false
    for (const x of [v.roll, v.held, v.depth, ...v.arcs]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { stop(); st.on = false; go(v.held, 0, PRESS, 0, opts); go(v.roll, CURL, TIMING.roll, 0.2, opts); return } // unselect: it unrolls into the page
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    go(v.roll, CURL, TIMING.roll, 0.4, opts)
  }
  if (to === 'press') {
    if (st.on) { shout(); return } // another arc goes out
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.roll.jump(1); v.held.jump(1); return }
    go(v.roll, 1, TIMING.roll, 0.3, opts) // it rolls into a megaphone
    const rolled = v.roll.on('change', (k) => {
      if (k < 0.9) return
      rolled()
      for (let i = 0; i < ARCS; i++) later(i * STAGGER * 2, () => { if (st.on) shout() }) // and the words go out as sound
      later(ARCS * STAGGER * 2, () => { if (st.on) knock(v.held, 1, 1, OPEN, 0, opts) })
    })
  }
}

const SCRIPT: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: script,
}

export const icon: Icon = {
  drawing: {
    back: [NEXT, { d: gripD(0), cls: 'grip' }],
    glass: glassD(0),
    marks: [
      { d: linesD(0), w: 0.7, cls: 'lines' },
      ...Array.from({ length: ARCS }, (_, i) => ({ d: arcD(0.001), w: ARC.w, cls: `arc${i}`, light: true, free: true, hidden: true })),
      { d: arcD(ARC.held), w: ARC.w, cls: 'held', light: true, free: true, hidden: true },
    ],
  },
  act: SCRIPT,
}
