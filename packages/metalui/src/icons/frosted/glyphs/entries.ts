import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, knock, partsOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * ENTRIES · click = a line of the register comes out as its entry, and plays
 *
 *   rest     a glass page of the register on its dark cover, a line for
 *            each entry (a bar and its page dot)
 *   hover    the invitation: one line starts to slide out, its dot glinting
 *   press    it slides a little further
 *
 *   click
 *    0ms      the line slides out of the page and opens into a card
 *    caught   the card is out: its move plays on it: a ball pops up along
 *             its arc (the arc drawn behind it) and lands, squashing
 *
 *   selected  the entry's card out of the page, its arc and its landed ball
 *   unselect  the card slides back into the page and is a line again
 *   leave     one quick slide home
 *   must not look like: Lists' card file, Formatting's bars, a document
 *
 * The card opening (`out`, caught at its end) is what plays the
 * move (`pop`, 0 → 1 along the arc); the landing knocks the ball.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  out: 'click: `out` 0 → 1 (OPEN, a little bounce): the line slides out and opens into a card',
  pop: 'caught when the card is out: `pop` 0 → 1 (OPEN, no bounce: a ball in flight); landing knocks `squash` (PRESS)',
}

/* the drawing (24 grid) */
const PAGE = { x: 4, y: 3, w: 12.6, h: 18, r: 1.6 } // the glass page
const COVER = { x: 8, y: 1.6, w: 12.6, h: 18, r: 1.6 } // its dark cover, behind and to the right
const LINE = (i: number) => ({ x: 6.2, y: 6.4 + i * 3.6, w: 6.2, h: 1.1, dot: { x: 14.2, y: 6.95 + i * 3.6 } })
const THE = 2 // the line that comes out
const lineD = (i: number) => { const l = LINE(i); return box(l.x, l.y, l.w, l.h, l.h / 2) + circle(l.dot.x, l.dot.y, 0.6) }
const CARD = { x: 11.4, y: 11.6, w: 10.4, h: 7.4, r: 1.2 } // the entry's card, out of the page
const ARC = { a: { x: 13.6, y: 16.6 }, c: { x: 16.1, y: 9.6 }, b: { x: 18.8, y: 16.6 } } // the ball's flight
const BALL = 1.25
const PEEK = 0.12 // hover: the line this far out
const NUDGE = 0.22 // press

const f = (n: number) => +n.toFixed(3)
const at = (t: number) => {
  const u = 1 - t
  return { x: u * u * ARC.a.x + 2 * u * t * ARC.c.x + t * t * ARC.b.x, y: u * u * ARC.a.y + 2 * u * t * ARC.c.y + t * t * ARC.b.y }
}
/** the arc from its start to t (the first part of the curve, by de Casteljau) */
const arcTo = (t: number) => {
  const c = { x: ARC.a.x + (ARC.c.x - ARC.a.x) * t, y: ARC.a.y + (ARC.c.y - ARC.a.y) * t }, e = at(t)
  return `M${ARC.a.x} ${ARC.a.y}Q${f(c.x)} ${f(c.y)} ${f(e.x)} ${f(e.y)}`
}
const L = LINE(THE)

function entries(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { out: M(), pop: M(), squash: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, opening: false, popping: false }
    const line = partsOf(root, '.fr-m-line')
    const cardG = root.querySelector<SVGGElement>('.fr-m-card'), card = cardG ? partsOf(cardG, 'path') : []
    const arcG = root.querySelector<SVGGElement>('.fr-m-arc'), arc = arcG?.querySelector('path')
    const ballG = root.querySelector<SVGGElement>('.fr-m-ball'), ball = ballG ? partsOf(ballG, 'path') : []
    const glass = glassOf(root)
    const paint = () => {
      const k = Math.max(0, v.out.get()), kk = Math.min(1, k)
      // the line slides out to the right and becomes the card
      for (const el of line) { el.style.transform = `translate(${f(5.4 * k)}px,0px)`; el.style.opacity = String(f(1 - Math.min(1, Math.max(0, (k - 0.3) / 0.4)))) }
      cardG?.setAttribute('opacity', String(f(Math.min(1, Math.max(0, (k - 0.25) / 0.35)))))
      // the card opens from the line: from its height to the card's, from its place to the card's
      const sx = 0.6 + 0.4 * kk, sy = L.h / CARD.h + (1 - L.h / CARD.h) * kk
      const ox = L.x + 5.4 * k - CARD.x * sx, oy = L.y + (CARD.y - L.y) * kk - CARD.y * sy
      for (const el of card) el.style.transform = `translate(${f(ox)}px,${f(oy)}px) scale(${f(sx)},${f(sy)})`
      // its move: the ball along its arc, the arc drawn behind it; landing squashes it
      const t = Math.min(1, Math.max(0, v.pop.get())), p = at(t), sq = 0.3 * v.squash.get()
      const shown = t > 0.001 ? 1 : 0
      arcG?.setAttribute('opacity', String(shown)); arc?.setAttribute('d', arcTo(Math.max(0.001, t)))
      ballG?.setAttribute('opacity', String(shown))
      for (const el of ball) el.style.transform = `translate(${f(p.x)}px,${f(p.y + BALL * sq)}px) scale(${f(1 + sq)},${f(1 - sq)}) translate(${-ARC.b.x}px,${-ARC.b.y}px)`
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    v.out.on('animationComplete', () => {
      if (!st.opening || !st.on) return
      st.opening = false; st.popping = true
      go(v.pop, 1, OPEN, 0, opts) // out: its move plays
    })
    v.pop.on('animationComplete', () => {
      if (!st.popping || !st.on) return
      st.popping = false
      knock(v.squash, 1, 0, PRESS, 0.4, opts) // and lands
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // the entry stays out
    if (!st.opening) go(v.out, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the card slides back into the page and is a line again
      st.on = false; st.opening = false; st.popping = false
      v.pop.jump(0)
      go(v.out, PEEK, OPEN, 0.2, o)
      return
    }
    if (st.opening) return
    go(v.out, PEEK, OPEN, 0.3, o) // one line starts to slide out
    return
  }
  if (to === 'press') { if (!st.on) go(v.out, NUDGE, PRESS, 0, o); return }
  if (to === 'on') {
    if (st.on) return // the release of a press on the open entry
    st.on = true
    if (o.now) { v.out.jump(1); v.pop.jump(1); return }
    st.opening = true
    go(v.out, 1, OPEN, 0.25, o) // the line slides out and opens into its card
  }
}

const ENTRIES: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: entries,
}

export const icon: Icon = {
  drawing: {
    back: [box(COVER.x, COVER.y, COVER.w, COVER.h, COVER.r)],
    glass: box(PAGE.x, PAGE.y, PAGE.w, PAGE.h, PAGE.r),
    marks: [
      { d: [0, 1, 2, 3].filter((i) => i !== THE).map(lineD).join('') },
      { d: lineD(THE), cls: 'line' },
      { d: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r), cls: 'card', free: true, light: true, hidden: true },
      { d: arcTo(1), w: 0.6, dash: 0.6, cls: 'arc', free: true, hidden: true },
      { d: circle(ARC.b.x, ARC.b.y, BALL), cls: 'ball', free: true, solid: true, w: 0.4, hidden: true },
    ],
  },
  act: ENTRIES,
}

void TIMING
