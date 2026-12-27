import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, glassOf, go, hand, knock, outlineOf, rigOf, M, home } from '../kit'
import { animate } from 'motion'
import { box } from '../shapes'
import { tweenOf } from '../time'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * CRAFT · click = trim it true: the card's edge cut onto the grid
 *
 *   object   a cutting mat (dark, its pale grid and its 45° line), a glass
 *            card on it with a ragged right edge, a craft knife (paper,
 *            an ink collar) poised over the edge
 *   driver   the knife's cut, only. The cut reaching the bottom is what
 *            frees the offcut, a strip of the glass itself; its falling is what sets the edge
 *            on the grid. Without the fall it would be a pen drawing a
 *            line (the look-alike to avoid; also Calendar and a sheet)
 *
 * rest     the ragged card on the mat, the knife poised above its edge
 * hover    the knife comes down, its tip on the top of the grid line
 * press    the blade sinks in a hair; the glass presses down
 *
 * click
 *    0ms   the knife draws down the line as a hand does: strains, then
 *          pulls through; a pale scored line follows the blade
 *  end     as the blade clears the bottom, the card splits: the strip past
 *          the line is its own piece of glass, and it tips over its outer
 *          foot and falls off the mat, shrinking away to nothing
 *  that    the grid line flashes from the top of the mat down the new edge:
 *  frame   one line, the edge on the grid
 *
 * selected  the card trimmed, its edge on the line, the knife lifted aside
 * press on selected  the glass gives; nothing else changes
 * unselect (lands on hover)  the knife lifts; the offcut rises back
 *          into place, ragged again
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  reach: OPEN, // the knife coming down to the line, or lifting away
  cut: OPEN, // the cut, as a hand pulls it (hand() runs it 1.6 times longer: about 590 ms)
  fall: TURN, // the offcut falling away: a tween that eases in, as a fall gathers speed, so it hangs while it tips
  flash: OPEN, // the new edge brightening once
}
const GRIP = { stick: 0.3, tug: 0.12, over: 0.02 } // the blade bites, gives, then pulls through steadily: a cut, not a drag

const f = (n: number) => +n.toFixed(3)
const MAT = { x: 5.2, y: 2.4, w: 16.4, h: 16.4, r: 1.8 } // the cutting mat, behind and above-right of the card
const GRID = { step: 2.4, from: 7.6, lines: 6, inset: 0.8, w: 0.36 } // pale lines every 2.4: finer than a calendar's cells
const CARD = { x: 2.4, y: 8.6, bottom: 21.6, r: 1.6 } // the card's left, top and bottom
const TRIM = 14.8 // the grid line the edge is cut onto
const RAGGED: [number, number][] = [[17.9, 8.6], [17.2, 10.6], [18.2, 12.6], [17.4, 14.8], [18.3, 16.9], [17.5, 19.1], [18, 21.6]] // the edge as it was torn: a strip about 3 wide past the line, so the offcut is a real piece of the card
const KNIFE = { angle: -52, blade: 3, collar: 0.7, handle: 4, rest: { x: 16.4, y: 7.6 } } // a craft knife leaning up and right: its tip, then blade, collar, handle

/** the pale lines of the mat: its grid and its 45° line, drawn on the mat so the glass blurs them */
const gridLines = () => {
  const lo = MAT.x + GRID.inset, hi = MAT.x + MAT.w - GRID.inset, top = MAT.y + GRID.inset, bottom = MAT.y + MAT.h - GRID.inset
  const at = (i: number) => GRID.from + i * GRID.step
  const v = Array.from({ length: GRID.lines }, (_, i) => box(at(i) - GRID.w / 2, top, GRID.w, bottom - top, GRID.w / 2))
  const h = Array.from({ length: GRID.lines }, (_, i) => box(lo, at(i) - 2.8 - GRID.w / 2, hi - lo, GRID.w, GRID.w / 2))
  const d = 0.3 // the 45° line, a little heavier: a cutting mat's own mark
  const diagonal = `M${f(lo + d)} ${top}L${hi} ${f(bottom - d)}L${f(hi - d)} ${bottom}L${lo} ${f(top + d)}Z`
  return [...v, ...h, diagonal].join('')
}
/** the card: straight on the left, its right edge torn or cut */
const cardD = (edge: [number, number][]) => {
  const [first] = edge, last = edge[edge.length - 1]
  return `M${CARD.x + CARD.r} ${CARD.y}L${first[0]} ${first[1]}${edge.slice(1).map(([x, y]) => `L${x} ${y}`).join('')}L${last[0]} ${CARD.bottom}L${CARD.x + CARD.r} ${CARD.bottom}A${CARD.r} ${CARD.r} 0 0 1 ${CARD.x} ${CARD.bottom - CARD.r}L${CARD.x} ${CARD.y + CARD.r}A${CARD.r} ${CARD.r} 0 0 1 ${CARD.x + CARD.r} ${CARD.y}Z`
}
/** the knife with its tip at (x, y): a long triangular blade, an ink collar, a paper handle */
const knife = (x: number, y: number) => {
  const t = (KNIFE.angle * Math.PI) / 180, u = [Math.cos(t), Math.sin(t)], n = [-u[1], u[0]]
  const p = (along: number, across = 0) => `${f(x + u[0] * along + n[0] * across)} ${f(y + u[1] * along + n[1] * across)}`
  const b = KNIFE.blade, c = b + KNIFE.collar, e = c + KNIFE.handle
  return {
    blade: `M${p(0)}L${p(b, -1.1)}L${p(b, 0.6)}Z`,
    collar: `M${p(b)}L${p(c)}`,
    handle: `M${p(c)}L${p(e)}`,
  }
}
const k = knife(KNIFE.rest.x, KNIFE.rest.y)

const TRIMMED: [number, number][] = [[TRIM, CARD.y], [TRIM, CARD.bottom]]
const FOOT = RAGGED[RAGGED.length - 1] // the offcut's outer foot: it tips over this corner
/** what the cut takes off: the strip between the line and the torn edge, as a second piece of the same glass, `fa` of the way through its fall */
const offcut = (fa: number) => {
  if (fa >= 0.999) return ''
  const s = (1 - fa) ** 1.5, t = (FALL.turn * Math.sqrt(fa) * Math.PI) / 180, c = Math.cos(t), sn = Math.sin(t) // the tip leads; the drop and the shrink come as it gathers speed
  const dx = FALL.x * fa, dy = FALL.y * fa
  const at = ([x, y]: [number, number]) => { const u = (x - FOOT[0]) * s, w = (y - FOOT[1]) * s; return `${f(FOOT[0] + u * c - w * sn + dx)} ${f(FOOT[1] + u * sn + w * c + dy)}` }
  const pts: [number, number][] = [[TRIM, CARD.y], ...RAGGED, [TRIM, CARD.bottom]]
  return `M${pts.map(at).join('L')}Z`
}
const TOP = { x: TRIM, y: CARD.y } // hover: the tip on the top of the line
const BITE = 0.5 // press: the blade sinks in this far
const THROUGH = 0.6 // the cut ends this far past the card's bottom, so the blade clears it
const ASIDE = { x: 16.6, y: 6.8 } // selected: the knife lifted back up above the mat, clear of the offcut falling over to the right (lifting it out to the right crossed the fall)
const FALL = { y: 1.6, x: 1, turn: 38 } // the offcut tips over its outer foot and drops off the mat, shrinking away from the eye to nothing before it leaves the tile (a thin white sliver dropping read as a scribble)
const CLEAR = 0.55 // how far through its fall the offcut is when the knife may lift
const HOVER_DEPTH = 0.06
const PRESS_DEPTH = -0.12

function craft(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { x: M(KNIFE.rest.x), y: M(KNIFE.rest.y), depth: M(), fall: M(), flash: M(), score: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { cutting: false, trimmed: false, lifting: false }
    const outline = outlineOf(root, cardD(RAGGED))
    const handle = [...root.querySelectorAll<SVGPathElement>('.fr-m-handle path')]
    const collar = [...root.querySelectorAll<SVGPathElement>('path.fr-m-collar')]
    const blade = [...root.querySelectorAll<SVGPathElement>('.fr-m-blade path')]
    const score = root.querySelector<SVGGElement>('.fr-m-score'), scoreP = [...root.querySelectorAll<SVGPathElement>('.fr-m-score path')]
    const edge = root.querySelector<SVGGElement>('.fr-m-edge')
    const glass = glassOf(root)
    const paint = () => {
      const kn = knife(v.x.get(), v.y.get())
      for (const p of handle) p.setAttribute('d', kn.handle)
      for (const p of collar) p.setAttribute('d', kn.collar)
      for (const p of blade) p.setAttribute('d', kn.blade)
      const sc = v.score.get()
      if (score) score.setAttribute('opacity', String(sc))
      for (const p of scoreP) p.setAttribute('d', `M${TRIM} ${CARD.y}L${TRIM} ${f(Math.min(Math.max(v.y.get(), CARD.y), CARD.bottom))}`)
      if (st.trimmed) outline(cardD(TRIMMED) + offcut(v.fall.get())) // two pieces of glass now: the card, and the strip falling away
      if (edge) edge.setAttribute('opacity', String(v.flash.get()))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the blade clears the bottom: the card splits, the offcut falls, and the edge is on the grid
    v.y.on('change', (y) => {
      if (!st.cutting || y < CARD.bottom) return
      st.cutting = false
      st.trimmed = true
      v.fall.jump(0.001) // the card splits along the cut on this frame
      const { duration, ease } = tweenOf(TIMING.fall, 'easeIn')
      animate(v.fall, 1, { duration: duration * opts.slow, ease })
      knock(v.flash, 1, 0, TIMING.flash, 0, opts)
      go(v.score, 0, TIMING.flash, 0, opts) // the scored line becomes the edge
      st.lifting = true
    })
    // the offcut has fallen clear: only now does the knife lift away, so it never crosses the fall
    v.fall.on('change', (fa) => {
      if (!st.lifting || fa < CLEAR) return
      st.lifting = false
      go(v.x, ASIDE.x, TIMING.reach, 0.2, opts); go(v.y, ASIDE.y, TIMING.reach, 0.2, opts)
    })
    return { v, st, opts, outline }
  })
  const { v, st, opts, outline } = r
  opts.slow = o.slow
  opts.now = o.now
  // undo the cut: the offcut rises back into place, and the card is ragged again
  const mend = (t = TIMING.reach) => {
    st.cutting = false
    st.lifting = false
    if (!st.trimmed) return
    if (o.now) { st.trimmed = false; outline(cardD(RAGGED)); v.fall.jump(0); return }
    go(v.fall, 0, t, 0, opts)
    const done = v.fall.on('animationComplete', () => { done(); if (v.fall.get() < 0.01) { st.trimmed = false; outline(cardD(RAGGED)); v.fall.jump(0) } })
  }
  const knifeTo = (x: number, y: number, t = TIMING.reach, bounce = 0.2) => { go(v.x, x, t, bounce, opts); go(v.y, y, t, bounce, opts) }
  if (home(to)) {
    mend(HOME); v.score.jump(0)
    knifeTo(KNIFE.rest.x, KNIFE.rest.y, HOME); go(v.depth, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.trimmed) { mend(); knifeTo(TOP.x, TOP.y); go(v.depth, 0, OPEN, 0, opts); return } // unselect
    if (v.depth.get() < 0) return // the hover between a press and the click: hold for the cut
    knifeTo(TOP.x, TOP.y); go(v.depth, HOVER_DEPTH, OPEN, 0.3, opts)
  }
  if (to === 'press') {
    if (st.trimmed) { knock(v.depth, PRESS_DEPTH, 0, PRESS, 0.5, opts); return } // the trimmed card only gives
    knifeTo(TOP.x, TOP.y + BITE, PRESS, 0); go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.trimmed || st.cutting) return
    if (o.now) { st.trimmed = true; v.fall.jump(1); outline(cardD(TRIMMED)); v.x.jump(ASIDE.x); v.y.jump(ASIDE.y); v.depth.jump(0); return }
    st.cutting = true
    v.x.jump(TRIM)
    v.score.jump(1)
    go(v.depth, 0, OPEN, 0.3, opts)
    hand(v.y, CARD.bottom + THROUGH, TIMING.cut, opts, GRIP)
  }
}

const CRAFT: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: craft,
}

export const icon: Icon = {
  drawing: {
    back: [box(MAT.x, MAT.y, MAT.w, MAT.h, MAT.r), { d: gridLines(), cls: 'grid', paper: true }],
    glass: cardD(RAGGED),
    marks: [
      { d: `M${TRIM} ${CARD.y}L${TRIM} ${CARD.y}`, w: 0.45, cls: 'score', light: true, hidden: true }, // the scored line behind the blade
      { d: `M${TRIM} ${MAT.y + GRID.inset}L${TRIM} ${CARD.bottom - 0.4}`, w: 0.7, cls: 'edge', light: true, free: true, hidden: true }, // the flash: the grid line and the new edge as one line, top of the mat to the foot of the card
      // the knife last, so it is drawn over the card
      { d: k.handle, w: 2, cls: 'handle', free: true, light: true }, // thick enough to survive 24 px
      { d: k.collar, w: 1.9, cls: 'collar', free: true },
      { d: k.blade, cls: 'blade', free: true, light: true }, // filled: a light mark with a width is drawn as an outline
    ],
  },
  act: CRAFT,
}
