import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, knock, outlineOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * FORMATTING · click = turn it over: the same layout, set straight
 *
 *   rest     a glass card showing "before": three bars, set ragged (none
 *            of them lined up); a dark card behind
 *   hover    the invitation: the card's right edge lifts, as if about to
 *            be turned over
 *   press    lifted further
 *
 *   click
 *    0–170ms  the card turns over about its middle, narrowing to its edge
 *             (the dark card behind shows full for that moment)
 *     170ms   edge on, it shows its other side
 *   170–340   it opens out again showing "after": the same three bars,
 *             lined up; it lands with a small knock
 *
 *   selected  "after"
 *   unselect  turned back over to "before"
 *   leave     one quick slide home
 *   must not look like: Compare's divider, a flip clock, a refresh
 *
 * One value turns the card (`turn`, 0 → 1: half a turn); its width is
 * the cosine of the turn, its outline cut new every frame, and which
 * side shows follows from which half of the turn it is in.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  turn: [0, 340], // ms: go on `turn` to 1 (OPEN, a little bounce)
  land: 'the turn arrives (caught): the knock (PRESS)',
}

/* the drawing (24 grid) */
const CARD = { x: 2.8, y: 6.4, w: 15, h: 14.6, r: 3.2 } // the glass card
const BEHIND = { x: 7.2, y: 2.6, w: 14.6, h: 14.2, r: 3 } // the dark card behind
const CX = CARD.x + CARD.w / 2
const BARS = [{ y: 10.6, len: 7.2 }, { y: 13.8, len: 5.2 }, { y: 17, len: 6.2 }] // the layout's three bars, short enough to stay on the card even set ragged
const LEFT = CARD.x + 2.4 // where they line up, after
const RAGGED = [3.4, 0.4, 4.6] // before: each bar this far off the line: clearly a mess at 24 px, so the change reads
const BAR_W = 1.5
const LIFT = 0.12 // hover: the edge lifted, as a share of the turn
const LIFTED = 0.2 // press

const f = (n: number) => n.toFixed(3)
const barsAt = (side: 0 | 1, squeeze: number) =>
  BARS.map((b, i) => {
    const x0 = LEFT + (side === 0 ? RAGGED[i] : 0)
    const a = CX + (x0 - CX) * squeeze, c = CX + (x0 + b.len - CX) * squeeze
    return `M${f(a)} ${b.y}H${f(Math.max(a + 0.01, c))}`
  }).join('')

function formatting(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { turn: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, landing: false }
    const outlineTo = outlineOf(root, box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r))
    const before = [...root.querySelectorAll<SVGPathElement>('.fr-m-before')]
    const afterG = root.querySelector<SVGGElement>('.fr-m-after'), after = afterG?.querySelector('path')
    const glass = glassOf(root)
    const paint = () => {
      const t = v.turn.get()
      const squeeze = Math.abs(Math.cos(Math.PI * t)) // its width as it turns
      const w = Math.max(0.4, CARD.w * squeeze)
      outlineTo(box(+f(CX - w / 2), CARD.y, +f(w), CARD.h, +f(Math.min(CARD.r, w / 2))))
      const side = t < 0.5 ? 0 : 1
      for (const e of before) { e.setAttribute('d', barsAt(0, squeeze)); e.setAttribute('opacity', side === 0 ? '1' : '0') }
      afterG?.setAttribute('opacity', side === 1 ? '1' : '0'); after?.setAttribute('d', barsAt(1, squeeze))
      glass(v.depth.get() + 0.25 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)))) // turning, it lifts off the card behind
    }
    for (const x of Object.values(v)) x.on('change', paint)
    v.turn.on('animationComplete', () => {
      if (!st.landing) return
      st.landing = false
      knock(v.depth, -0.08, 0, PRESS, 0.4, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // after stays after
    go(v.turn, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; st.landing = true; go(v.turn, LIFT, OPEN, 0.25, o); return } // unselect: turned back to before (and lifted, hovered)
    hand(v.turn, LIFT, PRESS, o, { stick: 0.1, tug: 0.15, over: 0, vary: 0.12 }) // its edge lifts
    return
  }
  if (to === 'press') { if (!st.on) hand(v.turn, LIFTED, PRESS, o, { stick: 0.05, tug: 0.1, over: 0, vary: 0.1 }); return }
  if (to === 'on') {
    if (st.on) return // the release of a press on "after"
    st.on = true
    if (o.now) { v.turn.jump(1); return }
    st.landing = true
    go(v.turn, 1, OPEN, 0.25, o)
  }
}

const FORMATTING: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: formatting,
}

// a glass card showing three ragged bars ("before"); its other side (hidden) lines them up
export const icon: Icon = {
  drawing: {
    back: [box(BEHIND.x, BEHIND.y, BEHIND.w, BEHIND.h, BEHIND.r)],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      { d: barsAt(0, 1), w: BAR_W, cls: 'before' },
      { d: barsAt(1, 1), w: BAR_W, cls: 'after', hidden: true },
    ],
  },
  act: FORMATTING,
}

void TIMING
