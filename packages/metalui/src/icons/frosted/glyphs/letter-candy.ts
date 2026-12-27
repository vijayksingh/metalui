import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, TURN, glassOf, go, rigOf, M, home, outlineOf } from '../kit'
import type { Icon } from '../types'
import { stroke, tube, type Seg } from './material'

/* ─────────────────────────────────────────────────────────
 * CANDY LETTER · click = the letter puffs up glossy, like a sweet blown full
 *
 *   rest     a fat cursive S, its glass a soft tube; under it, dark, its own thickness, showing below its lower edge; a pale
 *            shine along its top
 *   hover    the invitation: it swells a little, as if breathed into
 *   press    squeezed: it goes thin
 *   click
 *    0ms      it puffs up full (OPEN, a jelly bounce: over, back, settle)
 *    →TURN    the shine slides round the letter as it fills
 *   selected  the letter puffed full, its shine bright
 *   unselect  the air goes out of it, back to its soft rest
 *   leave     one quick slide home
 *   must not look like: Stack (stepped layers), an @, a snake
 *
 * One value drives it: `puff`, the tube's width as a share of its rest width; the glass's outline and its dark
 * underside are rewritten from it every frame (never scaled: a scaled tube would move off its stroke).
 * ───────────────────────────────────────────────────────── */

const TIMING = { puff: OPEN, shine: TURN, home: HOME }

const O: Seg[] = [ // a fat cursive S, a gummy sweet (a curled o first read as an @)
  [[16, 6.6], [12.6, 3.4], [6, 4.8], [7.2, 9.2]], // round the top
  [[7.2, 9.2], [8.2, 12.6], [17.4, 11.4], [16.6, 16]], // across the middle
  [[16.6, 16], [15.8, 20.4], [7.8, 20.2], [5.4, 16.8]], // round the bottom
]
const W = 3.8 // the tube at rest
const UNDER = 1.4 // its own thickness, showing below
const POSE = { hover: 1.12, press: 0.72, full: 1.5 }
const JELLY = 0.55 // a jelly's bounce

function candy(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { puff: M(1), shine: M(), depth: M() }
    const st = { on: false }
    const glass = glassOf(root)
    const setGlass = outlineOf(root, tube(O, W))
    const under = [...root.querySelectorAll<SVGPathElement>('.fr-b-under')]
    const shine = root.querySelector<SVGGElement>('.fr-m-shine')
    const paint = () => {
      const w = W * v.puff.get()
      setGlass(tube(O, w))
      const d = tube(O, w, 0, UNDER * v.puff.get())
      for (const el of under) el.setAttribute('d', d)
      if (shine) {
        // the shine runs round the letter: a short bright dash moving along its stroke
        const k = v.shine.get()
        shine.setAttribute('opacity', k > 0.001 && k < 0.999 ? '1' : '0')
        const path = shine.querySelector('path')
        path?.setAttribute('pathLength', '1'); path?.setAttribute('stroke-dasharray', '0.14 1.2'); path?.setAttribute('stroke-dashoffset', String((0.14 - k * 1.14).toFixed(3)))
      }
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st }
  })
  const { v, st } = r
  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return
    go(v.puff, 1, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0.1, OPEN, 0.3, o)
    if (st.on) { st.on = false; go(v.puff, POSE.hover, OPEN, 0.2, o); return } // the air goes out
    go(v.puff, POSE.hover, OPEN, 0.4, o) // breathed into
    return
  }
  if (to === 'press') {
    go(v.depth, -0.15, PRESS, 0, o)
    if (!st.on) go(v.puff, POSE.press, PRESS, 0, o) // squeezed thin
    return
  }
  if (to === 'on') {
    go(v.depth, 0.25, OPEN, 0.3, o)
    if (st.on) return
    st.on = true
    go(v.puff, POSE.full, OPEN, JELLY, o) // blown full, with a jelly's bounce
    if (!o.now) { v.shine.jump(0); go(v.shine, 1, TURN, 0, o) }
  }
}

const CANDY: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: candy,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: tube(O, W, 0, UNDER), cls: 'under' }],
    glass: tube(O, W),
    marks: [
      { d: stroke(O.slice(0, 2), -0.55, -0.8), w: 0.55, cls: 'gloss', light: true }, // the shine along its top
      { d: stroke(O), w: 1.1, cls: 'shine', light: true, free: true, hidden: true }, // the shine that runs round it
    ],
  },
  act: CANDY,
}

void TIMING
