import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * LAYOUT AND PLATFORM · click = open the phone, and the text reflows
 *
 *   object   a glass folding phone, closed, its other half dark behind it;
 *            one column of ink lines on its screen
 *   driver   the hinge, only. The screen widening is what lets the column
 *            reflow into two; the reflow is the layout fitting its platform.
 *            Without the reflow it would be a card stretching (the
 *            look-alike to avoid: Open larger)
 *
 * rest     the closed phone, one column of text, the dark half behind
 * hover    the fold opens a crack: the screen widens a little
 * press    the glass sharpens
 *
 * click
 *    0ms   it opens out on its hinge: the screen widens to full, the dark
 *          half sliding out behind the right
 *  half    as it passes its old width, the column reflows: lines move
 *          across, one after another, into two columns
 *  end     it lands open with a little bounce; a pale hinge line shows
 *          down the middle
 *
 * selected  open, two columns
 * press on selected  the glass gives
 * unselect (lands on hover)  the text goes back to one column, then it
 *          folds shut
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  fold: OPEN, // the phone opening or folding (with a bounce)
  reflow: OPEN, // the lines moving to their new places
}

const f = (n: number) => +n.toFixed(3)
const SHUT = { x: 5, w: 10.4 } // the closed screen
const OPENED = { x: 2.4, w: 19.2 } // and open
const SCREEN = { y: 3.6, h: 18, r: 2 }
const HALF = { from: 9.6, to: 12, y: 2.4, w: 10.4, h: 19.2, r: 2 } // the dark other half, behind; it slides out to the right as the phone opens
const CRACK = 0.12 // hover: how far it opens
const REFLOW_AT = 0.5 // the screen this far open, the text starts to reflow
const LINES = 6 // lines of text
const ONE = { x: 7, y: 7, w: 6.4, step: 2.2 } // one column, on the closed screen
const TWO = { x: [4.4, 13.2], y: 8, w: 6.6, step: 2.6 } // two columns, open: the first three lines on the left, the rest on the right
const SPREAD = 0.4 // the lines reflow one after another: each starts this share of the way behind the last, in all
const HINGE = { x: 12, from: 4.8, to: 20.4, w: 0.4 } // the pale hinge line down the open screen
const CAMERA = { y: 4.6, w: 2.4, h: 0.9 } // the front camera's pill at the top of the screen, in ink: it says phone (without it the closed screen read as a document)
const PRESS_DEPTH = -0.1

const screenD = (p: number) => box(f(SHUT.x + (OPENED.x - SHUT.x) * p), SCREEN.y, f(SHUT.w + (OPENED.w - SHUT.w) * p), SCREEN.h, SCREEN.r)
/** the camera pill, centred on the screen's half nearest the hinge's other side: the outer screen's middle when shut, the right half's when open */
const cameraD = (p: number) => {
  const x = SHUT.x + SHUT.w / 2 + (HINGE.x + (OPENED.x + OPENED.w - HINGE.x) / 2 - SHUT.x - SHUT.w / 2) * p
  return box(f(x - CAMERA.w / 2), CAMERA.y, CAMERA.w, CAMERA.h, CAMERA.h / 2)
}
const halfD = (p: number) => box(f(HALF.from + (HALF.to - HALF.from) * p), HALF.y, HALF.w, HALF.h, HALF.r)
/** the lines, each k of the way from one column to two */
const linesD = (k: number) => Array.from({ length: LINES }, (_, i) => {
  const t = Math.max(0, Math.min(1, (k - (i / LINES) * SPREAD) / (1 - SPREAD)))
  const col = i < LINES / 2 ? 0 : 1, row = i % (LINES / 2)
  const short = i % 3 === 2 ? 0.6 : 1 // the last line of a paragraph runs short
  const x = ONE.x + (TWO.x[col] - ONE.x) * t, y = ONE.y + i * ONE.step + (TWO.y + row * TWO.step - ONE.y - i * ONE.step) * t
  const w = (ONE.w + (TWO.w - ONE.w) * t) * short
  return `M${f(x)} ${f(y)}H${f(x + w)}`
}).join('')

function layout(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { open: M(), flow: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false }
    const outline = outlineOf(root, screenD(0))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const lines = paths('lines'), camera = paths('camera')
    const hingeG = root.querySelector<SVGGElement>('.fr-m-hinge')
    const half = root.querySelectorAll<SVGPathElement>('.fr-b-half')
    const glass = glassOf(root)
    const paint = () => {
      const p = v.open.get()
      outline(screenD(p))
      for (const x of half) x.setAttribute('d', halfD(p))
      for (const x of lines) x.setAttribute('d', linesD(v.flow.get()))
      for (const x of camera) x.setAttribute('d', cameraD(p))
      if (hingeG) hingeG.setAttribute('opacity', String(f(Math.max(0, Math.min(1, (p - 0.7) / 0.3)))))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // wide enough: the text reflows into two columns
    v.open.on('change', (p) => { if (st.on && p > REFLOW_AT && v.flow.get() === 0) go(v.flow, 1, TIMING.reflow, 0, opts) })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  if (home(to)) {
    st.on = false
    for (const x of Object.values(v)) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: one column again, then it folds shut to the crack
      st.on = false
      go(v.flow, 0, TIMING.reflow, 0, opts)
      const back = v.flow.on('animationComplete', () => { back(); if (!st.on) go(v.open, CRACK, TIMING.fold, 0.2, opts) })
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    go(v.open, CRACK, TIMING.fold, 0.4, opts)
  }
  if (to === 'press') {
    if (st.on) { knock(v.depth, PRESS_DEPTH, 0, PRESS, 0.5, opts); return } // open, the glass only gives
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.open.jump(1); v.flow.jump(1); return }
    go(v.open, 1, TIMING.fold, 0.3, opts) // it opens on its hinge
  }
}

const LAYOUT: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: layout,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: halfD(0), cls: 'half' }],
    glass: screenD(0),
    marks: [
      { d: linesD(0), w: 0.7, cls: 'lines' },
      { d: cameraD(0), cls: 'camera' },
      { d: `M${HINGE.x} ${HINGE.from}V${HINGE.to}`, w: HINGE.w, cls: 'hinge', light: true, free: true, hidden: true },
    ],
  },
  act: LAYOUT,
}
