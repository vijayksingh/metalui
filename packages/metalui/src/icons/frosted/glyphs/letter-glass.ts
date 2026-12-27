import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, TURN, glassOf, go, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'
import { stroke, tube, type Seg } from './material'

/* ─────────────────────────────────────────────────────────
 * GLASS LETTER · click = the light behind slides across, and the glass tube lights up as it passes
 *
 *   rest     a cursive l bent from a glass tube; behind its left half, dark, a lit panel of the wall: glass only shows
 *            where there is light behind it to bend
 *   hover    the invitation: the panel edges toward the rest of the letter
 *   press    the tube presses back against the wall: it sharpens
 *   click
 *    0ms      the panel slides across behind the whole letter (OPEN, it overshoots a little and settles)
 *    →TURN    a glint runs along the tube, start to end, as the light reaches it
 *   selected  the whole letter on its lit panel
 *   unselect  the panel slides back to the left
 *   leave     one quick slide home
 *   must not look like: Candy (a fat soft tube), a paper clip, a hairpin
 *
 * Values: `x`, where the panel is (0 at rest, 1 behind the whole letter); `glint`, the glint's run; `depth`.
 * ───────────────────────────────────────────────────────── */

const TIMING = { slide: OPEN, glint: TURN, home: HOME }

const L: Seg[] = [
  [[3.8, 19.4], [9, 17.6], [14.6, 11.2], [14.4, 6.4]], // the upstroke
  [[14.4, 6.4], [14.2, 2.8], [9.2, 3], [9.8, 7.4]], // round the loop
  [[9.8, 7.4], [10.4, 12.6], [12.4, 18.6], [19.8, 17.2]], // down and out
]
const W = 2.5 // the tube
const PANEL = { x: 2.2, y: 4.2, w: 10.4, h: 16.8, r: 2.8 } // the lit panel, behind the letter's left half at rest
const ACROSS = 8.2 // how far it slides to sit behind the whole letter
const POSE = { hover: 0.22 }

function glassLook(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { x: M(), glint: M(), depth: M() }
    const st = { on: false }
    const glass = glassOf(root)
    const panel = [...root.querySelectorAll<SVGElement>('.fr-b-panel')]
    for (const el of panel) el.style.transformBox = 'view-box'
    const glint = root.querySelector<SVGGElement>('.fr-m-glint')
    const paint = () => {
      for (const el of panel) el.style.transform = `translate(${(v.x.get() * ACROSS).toFixed(3)}px,0px)`
      if (glint) {
        const k = v.glint.get()
        glint.setAttribute('opacity', k > 0.001 && k < 0.999 ? '1' : '0')
        const path = glint.querySelector('path')
        path?.setAttribute('pathLength', '1'); path?.setAttribute('stroke-dasharray', '0.12 1.2'); path?.setAttribute('stroke-dashoffset', String((0.12 - k * 1.12).toFixed(3)))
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
    go(v.x, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0.12, OPEN, 0.3, o)
    if (st.on) { st.on = false; go(v.x, POSE.hover, OPEN, 0, o); return } // slides back
    go(v.x, POSE.hover, OPEN, 0.3, o)
    return
  }
  if (to === 'press') { go(v.depth, -0.2, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.depth, 0.2, OPEN, 0.3, o)
    if (st.on) return
    st.on = true
    go(v.x, 1, OPEN, 0.3, o) // the light slides across behind the letter
    if (!o.now) { v.glint.jump(0); go(v.glint, 1, TURN, 0, o) } // and a glint runs along the tube
  }
}

const GLASS: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: glassLook,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: box(PANEL.x, PANEL.y, PANEL.w, PANEL.h, PANEL.r), cls: 'panel' }],
    glass: tube(L, W),
    marks: [
      { d: stroke(L, -0.35, -0.35), w: 0.4, light: true }, // the tube's highlight
      { d: stroke(L), w: 0.9, cls: 'glint', light: true, free: true, hidden: true }, // the glint that runs along it
    ],
  },
  act: GLASS,
}

void TIMING
