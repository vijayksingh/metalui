import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, knock, partsOf, rigOf, M, home } from '../kit'
import { box, dome } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * FEEDBACK AND STATUS · click = it answers: a service bell, struck
 *
 *   rest     a service bell: the glass dome on its wide dark base, the dark
 *            plunger standing on top
 *   hover    the invitation: a finger rests on the plunger; it gives a hair
 *   press    pressed further
 *
 *   click
 *    0–80ms   the plunger is struck down
 *      80ms   the dome rings: it shivers, quick and dying, and the ring goes
 *             out from its shoulders as short strokes on both sides; the
 *             plunger springs back up
 *
 *   selected  rung: the strokes stay out, the bell at rest
 *   unselect  the strokes fade back into the dome
 *   leave     one quick slide home
 *   must not look like: Feedback's old badge, Audio's speaker, a dome light
 *
 * One value is the plunger (`push`); its reaching the bottom (caught,
 * never timed) is what rings the dome: the shiver is a knock on the dome's
 * width, the strokes one value drawn out from the shoulders.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  strike: [0, 80], // ms: hand on `push` (PRESS-length, aimed past the bottom)
  ring: 80, // ms: caught at the bottom: the shiver (knock, OPEN, very bouncy), the strokes out (OPEN), the plunger back (OPEN)
}

/* the drawing (24 grid) */
const BASE = { x: 1.8, y: 16.2, w: 20.4, h: 5, r: 2.5 } // the wide dark base: the plane the bell stands on
const DOME = { cx: 12, base: 17.2, rx: 8.2, ry: 9.6 } // the glass dome
const PLUNGER = { x: 10.6, y: 3.6, w: 2.8, h: 4.6, r: 1.2, cap: { x: 9, w: 6, h: 1.8 } } // the dark plunger on top: a stem and its cap
const STROKES = [-1, 1].map((s) => ({ s, x: 12 + s * 9.6, y: 9.4 })) // where the ring goes out, at the shoulders
const DIP = 0.5 // hover: the plunger gives
const PRESSED = 1.1 // press
const DOWN = 2 // the strike's bottom
const SHIVER = 0.06 // the dome's ring: its width shivers this share

const f = (n: number) => n.toFixed(3)
const strokesAt = (k: number) =>
  STROKES.map(({ s, x, y }) => [-1.6, 0, 1.6].map((dy, i) => {
    const len = (i === 1 ? 2.4 : 1.6) * k, a = (dy * 0.45) // they fan a little
    return `M${f(x)} ${f(y + dy)}L${f(x + s * len)} ${f(y + dy + a * len)}`
  }).join('')).join('')

function feedback(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { push: M(), shiver: M(), ring: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, striking: false }
    const plunger = partsOf(root, '.fr-b-plunger')
    const domeParts = partsOf(root, '.fr-glass')
    const ringG = root.querySelector<SVGGElement>('.fr-m-ring'), ring = ringG?.querySelector('path')
    const glass = glassOf(root)
    const paint = () => {
      for (const el of plunger) el.style.transform = `translate(0px,${f(Math.max(0, v.push.get()))}px)`
      const s = 1 + v.shiver.get()
      for (const el of domeParts) el.style.transform = `translate(${DOME.cx}px,${DOME.base}px) scale(${f(s)},${f(2 - s)}) translate(${-DOME.cx}px,${-DOME.base}px)`
      const k = Math.max(0, Math.min(1, v.ring.get()))
      ringG?.setAttribute('opacity', f(k))
      ring?.setAttribute('d', strokesAt(k))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // struck to the bottom: the dome rings, the plunger springs back
    v.push.on('change', (p) => {
      if (!st.striking || p < DOWN) return
      st.striking = false
      v.push.jump(DOWN)
      knock(v.shiver, SHIVER, 0, OPEN, 0.8, opts)
      knock(v.depth, -0.08, 0, PRESS, 0.4, opts)
      go(v.ring, 1, OPEN, 0.3, opts)
      go(v.push, 0, OPEN, 0.4, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // rung stays rung
    st.striking = false
    go(v.push, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; go(v.ring, 0, OPEN, 0, o) } // unselect: the strokes fade back
    if (st.striking) return
    hand(v.push, DIP, PRESS, o, { stick: 0.1, tug: 0.15, over: 0, vary: 0.1 }) // a finger on the plunger
    return
  }
  if (to === 'press') { if (!st.on) hand(v.push, PRESSED, PRESS, o, { stick: 0.05, tug: 0.1, over: 0, vary: 0.1 }); return }
  if (to === 'on') {
    if (st.on) return // the release of a press on the rung bell
    st.on = true
    if (o.now) { v.ring.jump(1); v.push.jump(0); return }
    st.striking = true
    hand(v.push, DOWN + 0.3, PRESS, o, { stick: 0.02, tug: 0.05, over: 0, vary: 0.08 }) // struck, aimed past the bottom
  }
}

const FEEDBACK: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: feedback,
}

// a service bell: the glass dome on its dark base, the dark plunger on top; the ring (brought in by the act)
export const icon: Icon = {
  drawing: {
    back: [
      box(BASE.x, BASE.y, BASE.w, BASE.h, BASE.r),
      { d: box(PLUNGER.x, PLUNGER.y, PLUNGER.w, PLUNGER.h, PLUNGER.r) + box(PLUNGER.cap.x, PLUNGER.y - PLUNGER.cap.h + 0.4, PLUNGER.cap.w, PLUNGER.cap.h, 0.9), cls: 'plunger' },
    ],
    glass: dome(DOME.cx, DOME.base, DOME.rx, DOME.ry),
    marks: [{ d: strokesAt(1), w: 1.1, cls: 'ring', free: true, hidden: true }],
  },
  act: FEEDBACK,
}

void TIMING
