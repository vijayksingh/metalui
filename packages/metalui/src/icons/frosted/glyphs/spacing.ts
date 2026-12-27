import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SPACING AND RHYTHM · click = one breath, and the folds come out even
 *
 *   object   a glass accordion's bellows, its folds bunched unevenly, against
 *            its dark keyboard end with its pale buttons
 *   driver   the bellows' end, only, squeezed and pulled by the player. The
 *            breath is what lets the folds settle evenly; the folds evening
 *            out is what lets the note out. Without the folds evening it
 *            would be a box stretching (the look-alike to avoid: Layout's
 *            row making room)
 *
 * rest     the bellows, folds bunched unevenly, against the dark end
 * hover    the bellows breathe in a little
 * press    squeezed further: the folds crowd together
 *
 * click
 *    0ms   it is pulled open, a little past, and settles
 *  open    as it opens the folds spread out to even spacing
 *  then    a note puffs out above and floats up
 *
 * selected  even folds, the note above
 * press on selected  the bellows breathe once
 * unselect (lands on hover)  the note fades, the folds bunch up again
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  breathe: OPEN, // hover: breathing in, and back
  squeeze: PRESS, // press: squeezed
  open: OPEN, // the pull open (with a bounce: bellows are springy)
  even: OPEN, // the folds evening out, as it opens
  note: TURN, // the note floating up
}

const f = (n: number) => +n.toFixed(3)
const END = { x: 12, y: 4.4, w: 10, h: 15.6, r: 1.4 } // the dark keyboard end, its body running back behind the bellows
const BUTTONS = [[18.2, 8.2], [20.2, 8.2], [18.2, 11.2], [20.2, 11.2], [18.2, 14.2], [20.2, 14.2]] // its pale buttons
const BELLOWS = { right: 17, top: 6.4, peak: 5.2, bottom: 18, foot: 19.2 } // the bellows: their right end tucked under the dark end; their zigzag edges
const LEFT = { rest: 2.6, breathe: 3.8, squeeze: 5.4 } // the bellows' left end
const UNEVEN = [0.11, 0.21, 0.5, 0.59, 0.86] // the folds, as shares of the bellows' length: bunched
const EVEN = [1, 2, 3, 4, 5].map((i) => i / 6) // and evened out
const FOLD = { w: 0.6, inset: 0.8 } // the fold lines, in ink
const NOTE = { x: 7.4, y: 4.2, rise: 1.6, r: 1, stem: 2.6 } // the note: where it sits once out, and how far it rises out of the bellows
const PRESS_DEPTH = -0.1

const foldsAt = (left: number, k: number) => UNEVEN.map((u, i) => f(left + (BELLOWS.right - left) * (u + (EVEN[i] - u) * k)))
/** the bellows: zigzag edges peaking at each fold */
const bellowsD = (left: number, k: number) => {
  const xs = foldsAt(left, k), { right, top, peak, bottom, foot } = BELLOWS
  const stops = [left, ...xs, right]
  const upper: string[] = [`${f(left)} ${top}`], lower: string[] = []
  for (let i = 1; i < stops.length - 1; i++) {
    upper.push(`${f((stops[i - 1] + stops[i]) / 2)} ${top}`, `${stops[i]} ${peak}`)
  }
  upper.push(`${f((stops[stops.length - 2] + right) / 2)} ${top}`, `${right} ${top}`)
  lower.push(`${right} ${bottom}`, `${f((stops[stops.length - 2] + right) / 2)} ${bottom}`)
  for (let i = stops.length - 2; i >= 1; i--) lower.push(`${stops[i]} ${foot}`, `${f((stops[i - 1] + stops[i]) / 2)} ${bottom}`)
  lower.push(`${f(left)} ${bottom}`)
  return `M${[...upper, ...lower].join('L')}Z`
}
const foldLinesD = (left: number, k: number) => foldsAt(left, k).map((x) => `M${x} ${BELLOWS.top + FOLD.inset}V${BELLOWS.bottom - FOLD.inset}`).join('')
const noteD = (rise: number) => {
  const y = NOTE.y + NOTE.rise * (1 - rise), x = NOTE.x
  return circle(x, f(y), NOTE.r) + `M${f(x + NOTE.r - 0.25)} ${f(y)}V${f(y - NOTE.stem)}Q${f(x + NOTE.r + 1)} ${f(y - NOTE.stem + 0.6)} ${f(x + NOTE.r + 1.2)} ${f(y - NOTE.stem + 1.6)}`
}

function spacing(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { left: M(LEFT.rest), even: M(), note: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false }
    const outline = outlineOf(root, bellowsD(LEFT.rest, 0))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const folds = paths('folds'), note = paths('note')
    const noteG = root.querySelector<SVGGElement>('.fr-m-note')
    const glass = glassOf(root)
    const paint = () => {
      const l = v.left.get(), k = v.even.get()
      outline(bellowsD(l, k))
      for (const p of folds) p.setAttribute('d', foldLinesD(l, k))
      const n = v.note.get()
      for (const p of note) p.setAttribute('d', noteD(n))
      if (noteG) noteG.setAttribute('opacity', String(f(Math.max(0, Math.min(1, n * 1.5)))))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the folds even out: the note puffs out
    v.even.on('change', (k) => { if (st.on && k > 0.85 && v.note.get() === 0) go(v.note, 1, TIMING.note, 0.2, opts) })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  if (home(to)) {
    st.on = false
    go(v.left, LEFT.rest, HOME, 0, opts)
    for (const x of [v.even, v.note, v.depth]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the note fades, the folds bunch up again
      st.on = false
      go(v.note, 0, PRESS, 0, opts)
      go(v.even, 0, TIMING.even, 0, opts)
      go(v.left, LEFT.breathe, TIMING.breathe, 0.3, opts)
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold it squeezed
    go(v.left, LEFT.breathe, TIMING.breathe, 0.4, opts)
  }
  if (to === 'press') {
    if (st.on) { knock(v.left, LEFT.breathe, LEFT.rest, OPEN, 0.5, opts); return } // it breathes once
    go(v.left, LEFT.squeeze, TIMING.squeeze, 0, opts); go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.left.jump(LEFT.rest); v.even.jump(1); v.note.jump(1); return }
    go(v.left, LEFT.rest, TIMING.open, 0.5, opts) // pulled open, past, and settling
    go(v.even, 1, TIMING.even, 0, opts) // the folds spread even
  }
}

const SPACING: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: spacing,
}

export const icon: Icon = {
  drawing: {
    back: [box(END.x, END.y, END.w, END.h, END.r)],
    glass: bellowsD(LEFT.rest, 0),
    marks: [
      { d: foldLinesD(LEFT.rest, 0), w: FOLD.w, cls: 'folds' },
      { d: BUTTONS.map(([x, y]) => circle(x, y, 0.7)).join(''), light: true, free: true },
      { d: noteD(1), w: 0.6, cls: 'note', free: true, hidden: true },
    ],
  },
  act: SPACING,
}
