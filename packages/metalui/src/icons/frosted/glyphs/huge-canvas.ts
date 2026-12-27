import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * HUGE CANVAS · click = travel across a picture far bigger than the view
 *
 *   rest     a glass viewport onto a canvas: a few of the canvas's shapes
 *            in view, cut off at its edges; in its corner a minimap (the
 *            whole canvas, and the small box of what is in view); behind,
 *            the canvas as a wide dark strip, out past both sides of the view
 *   hover    the invitation: the canvas is gripped and nudged a hair;
 *            the minimap's box nudges with it
 *   press    held
 *
 *   click
 *    0–380ms  the canvas travels under the viewport, new shapes coming in
 *             from its edge as the old leave; the minimap's box travels
 *             across the whole canvas with it; settles with a little give
 *
 *   selected  further along the canvas: other shapes in view, the box at
 *             the minimap's far side
 *   unselect  it travels back
 *   leave     one quick slide home
 *   must not look like: a carousel, a slider, Search's lens
 *
 * One value is where the view is (`at`, 0 → 1 along the canvas); the
 * canvas's shapes slide by it (cut to the glass) and the minimap's box
 * moves by it, so the small box and the big view are the same move.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  travel: [0, 380], // ms: go on `at` (OPEN, a little bounce)
}

/* the drawing (24 grid) */
const f = (n: number) => n.toFixed(3)
const CARD = { x: 2.8, y: 6.4, w: 15, h: 14.6, r: 3.2 } // the glass viewport
const STRIP = { x: 0.6, y: 7.4, w: 22.8, h: 9.6, r: 2.6 } // the dark is the canvas itself: a wide strip running out past both sides of the view
const TRAVEL = 13 // how far the canvas moves under the view
// the canvas's shapes, three of them, spread over a span far wider than the view: a hill, a sun, a house
const SHAPES: { d: (dx: number) => string }[] = [
  { d: (dx) => `M${f(2 + dx)} 17.4Q${f(6.4 + dx)} 11 ${f(10.8 + dx)} 17.4Z` },
  { d: (dx) => circle(+f(13.6 + dx), 10.6, 1.6) },
  { d: (dx) => `M${f(19.6 + dx)} 13.4L${f(22.6 + dx)} 10.6L${f(25.6 + dx)} 13.4V17.4H${f(19.6 + dx)}Z` },
]
const GROUND = { y: 17.6, w: 0.9 } // the canvas's ground line, as long as the canvas
const MAP = { x: 12.2, y: 17.6, w: 3.8, h: 1.9, r: 0.5, line: 0.45 } // the minimap in the viewport's corner
const VIEW = { w: 1.5 } // the box of what is in view, inside the minimap
const NUDGE = 0.08 // hover: the canvas nudged this share of the way
const GRIP = { stick: 0.1, tug: 0.15, over: 0, vary: 0.1 }

const viewBox = (at: number) => box(+f(MAP.x + 0.35 + (MAP.w - 0.7 - VIEW.w) * at), MAP.y + 0.35, VIEW.w, MAP.h - 0.7, 0.3)

function hugeCanvas(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { at: M(), depth: M() }
    const st = { on: false }
    const shapes = SHAPES.map((_, i) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-s${i}`)])
    const view = [...root.querySelectorAll<SVGPathElement>('.fr-m-view')]
    const glass = glassOf(root)
    const paint = () => {
      const a = v.at.get(), dx = -TRAVEL * a
      SHAPES.forEach((s, i) => { for (const e of shapes[i]) e.setAttribute('d', s.d(dx)) })
      for (const e of view) e.setAttribute('d', viewBox(a))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st }
  })
  const { v, st } = r

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // stays where it travelled to
    go(v.at, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; go(v.at, NUDGE, OPEN, 0.25, o); return } // unselect: it travels back
    hand(v.at, NUDGE, PRESS, o, GRIP) // gripped and nudged
    return
  }
  if (to === 'press') { go(v.depth, -0.05, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) return // the release of a press further along
    st.on = true
    if (o.now) { v.at.jump(1); return }
    go(v.at, 1, OPEN, 0.25, o) // the canvas travels under the view
  }
}

const HUGE_CANVAS: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: hugeCanvas,
}

// a glass viewport onto a canvas (its shapes cut to the glass), a minimap in its corner, a dark card behind
export const icon: Icon = {
  drawing: {
    back: [box(STRIP.x, STRIP.y, STRIP.w, STRIP.h, STRIP.r)],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      { d: `M0 ${GROUND.y}H24`, w: GROUND.w, cls: 'ground', clip: true },
      ...SHAPES.map((s, i) => ({ d: s.d(0), cls: `s${i}`, clip: true })),
      { d: box(MAP.x, MAP.y, MAP.w, MAP.h, MAP.r), light: true },
      { d: box(MAP.x, MAP.y, MAP.w, MAP.h, MAP.r), w: MAP.line },
      { d: viewBox(0), cls: 'view' },
    ],
  },
  act: HUGE_CANVAS,
}

void TIMING
