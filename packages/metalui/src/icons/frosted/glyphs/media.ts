import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, knock, rigOf, M, home } from '../kit'
import { animate } from 'motion'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * MEDIA AND CANVAS · click = the painted fish comes alive
 *
 *   rest     a glass canvas over a dark palette (its thumb hole showing),
 *            a brush resting at the canvas's corner; the canvas is empty
 *   hover    the invitation: the brush lifts and dips toward the canvas
 *   press    the bristles touch
 *
 *   click
 *    0–420ms  the brush paints one curving stroke, its tip riding the
 *             stroke's end; the stroke closes on itself into a fish
 *    caught   the stroke done, the brush steps back; the fish gets its eye
 *   +60ms     it blinks
 *   +120ms    it flicks its tail and swims a little way along the canvas,
 *             a wiggle as it goes, and stops, alive
 *
 *   selected  the fish, alive (its eye), swum along the canvas
 *   unselect  the paint lifts away, the stroke undrawing; the canvas empty
 *   leave     one quick slide home
 *   must not look like: Media's old camera, a brush tool, Try it's pen
 *
 * One value paints (`paint`, 0 → 1 along the stroke); the brush's tip is
 * wherever the stroke has got to, so the brush moves because it is painting.
 * The stroke's end (caught, never timed) opens the eye; the eye is what
 * sets it swimming.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  paint: [0, 420], // ms: `paint` 0 → 1 (PAINT_MS, easeInOut: a hand's stroke), the brush tip on the stroke's end
  eye: 'caught at the stroke’s end: `eye` 0 → 1 (OPEN, bouncy); a blink (knock) STAGGER later',
  swim: 'STAGGER × 2 after the eye: `swim` 0 → 1 (OPEN × hand-length), a wiggle on the way; the tail flicks first (knock)',
}

/* the drawing (24 grid) */
const CANVAS = { x: 6.2, y: 2, w: 15.6, h: 13.8, r: 1.4 } // the glass canvas
// the dark palette, behind the canvas's lower left: a rounded blob with a notch
const PALETTE = 'M1.6 17.2C1.6 12.8 6.4 11.2 10.6 11.8C14 12.3 15 14.6 13.4 16.2C12.2 17.4 12.8 19 14.2 19.6C15.4 20.2 14.4 22.4 10.2 22.4C5.2 22.4 1.6 20.8 1.6 17.2Z'
const HOLE = { x: 5.6, y: 18.4, r: 1.5 } // its thumb hole
// the fish, one stroke: from the tail's lower tip, over its back to the nose, under its belly and out to the tail's upper tip
const FISH = 'M9 12.6Q13.6 4.4 19.2 8.8Q13.6 13.2 9 5'
const START = { x: 9, y: 12.6 } // where the stroke begins
const NOSE = { x: 19.2, y: 8.8 }
const EYE = { x: 16.4, y: 8, r: 0.8 }
const SWIM = 1.8 // how far it swims
// the brush, drawn with its tip at TIP: a handle out to the lower right, and a bristle tip
const TIP = { x: 18.4, y: 15.4 }
const BRUSH = `M${TIP.x + 1.4} ${TIP.y + 1.6}L${TIP.x + 4.4} ${TIP.y + 5.4}`
const BRISTLE = `M${TIP.x} ${TIP.y}Q${TIP.x + 0.4} ${TIP.y + 1.6} ${TIP.x + 1.9} ${TIP.y + 2.1}Q${TIP.x + 2.4} ${TIP.y + 0.8} ${TIP.x} ${TIP.y}Z`
const DIP = 0.45 // hover: the brush this far from its rest toward the stroke's start
const PAINT_MS = 420

const f = (n: number) => n.toFixed(3)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))

function media(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { paint: M(), reach: M(), back: M(), eye: M(), blink: M(), swim: M(), tail: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, painting: false, run: 0 }
    const fishG = [...root.querySelectorAll<SVGGElement>('.fr-m-fish')] // hidden at rest: the canvas starts empty
    const strokes = fishG.map((g) => g.querySelector('path')!).filter(Boolean)
    for (const s of strokes) { s.setAttribute('pathLength', '1'); s.setAttribute('stroke-dasharray', '1 1') }
    const eyeG = root.querySelector<SVGGElement>('.fr-m-eye')
    const brush = [...root.querySelectorAll<SVGElement>('.fr-m-brush, .fr-m-bristle')]
    const ref = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    ref.setAttribute('d', FISH)
    const total = ref.getTotalLength()
    const glass = glassOf(root)
    const paint = () => {
      const p = clamp(v.paint.get())
      // the fish, swimming: along, a little rise and fall, its body turning about its nose as it wiggles
      const s = v.swim.get(), wig = 7 * Math.sin(Math.PI * 3 * clamp(s)) * (1 - clamp(s)) + v.tail.get()
      const fish = `translate(${f(SWIM * s)}px,${f(-0.5 * Math.sin(Math.PI * clamp(s)))}px) translate(${NOSE.x}px,${NOSE.y}px) rotate(${f(wig)}deg) translate(${-NOSE.x}px,${-NOSE.y}px)`
      for (const e of strokes) { e.setAttribute('stroke-dashoffset', f(1 - p)); e.style.transformBox = 'view-box'; e.style.transform = fish; }
      for (const g of fishG) g.setAttribute('opacity', p > 0.03 ? '1' : '0')
      if (eyeG) {
        const k = Math.max(0, v.eye.get()), shut = clamp(v.blink.get())
        eyeG.setAttribute('opacity', f(clamp(k * 2)))
        eyeG.style.transformBox = 'view-box'
        eyeG.style.transform = `${fish} translate(${EYE.x}px,${EYE.y}px) scale(${f(k)},${f(k * (1 - 0.85 * shut))}) translate(${-EYE.x}px,${-EYE.y}px)`
      }
      // the brush: its tip on the stroke's end while it paints; reaching toward the start on hover; stepping back after
      const at = ref.getPointAtLength(total * p)
      const reach = clamp(v.reach.get(), 0, 1.2), bk = v.back.get()
      const busy = p > 0 && p < 1 ? 1 : 0
      const tx = busy ? at.x : TIP.x + (START.x - TIP.x) * reach * (p >= 1 ? 0 : 1), ty = busy ? at.y : TIP.y + (START.y - TIP.y) * reach * (p >= 1 ? 0 : 1)
      for (const e of brush) { e.style.transformBox = 'view-box'; e.style.transform = `translate(${f(tx - TIP.x + 1.2 * bk)}px,${f(ty - TIP.y + 1.4 * bk)}px)` }
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // the fish stays alive
    if (!st.painting) go(v.reach, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the paint lifts away, the stroke undrawing
      st.on = false; st.painting = false; ++st.run
      go(v.eye, 0, PRESS, 0, o)
      animate(v.paint, 0, { duration: 0.3 * o.slow, ease: 'easeIn' })
      setTimeout(() => { if (!st.on) { v.swim.jump(0); v.back.jump(0); go(v.reach, DIP, OPEN, 0.3, o) } }, 300 * o.slow)
      return
    }
    if (st.painting) return
    go(v.reach, DIP, OPEN, 0.3, o) // the brush lifts toward the canvas
    return
  }
  if (to === 'press') { if (!st.on) go(v.reach, DIP + 0.12, PRESS, 0, o); return }
  if (to === 'on') {
    if (st.on) return // the release of a press after the fish
    st.on = true
    const me = ++st.run
    if (o.now) { v.paint.jump(1); v.eye.jump(1); v.swim.jump(1); v.reach.jump(0); v.back.jump(0); return }
    st.painting = true
    v.swim.jump(0); v.back.jump(0); v.reach.jump(0)
    animate(v.paint, 1, { duration: (PAINT_MS / 1000) * o.slow, ease: 'easeInOut' }).then(() => {
      if (st.run !== me) return
      st.painting = false
      knock(v.back, 1, 0, OPEN, 0.2, opts) // the brush steps back to look
      go(v.eye, 1, OPEN, 0.5, opts) // the fish opens its eye
      setTimeout(() => { if (st.run === me) knock(v.blink, 1, 0, PRESS, 0, opts) }, STAGGER * 2 * o.slow) // and blinks
      setTimeout(() => {
        if (st.run !== me) return
        knock(v.tail, -10, 0, PRESS, 0.4, opts) // a flick of the tail
        animate(v.swim, 1, { duration: 0.5 * o.slow, ease: 'easeOut' }) // and it swims a little way
      }, STAGGER * 4 * o.slow)
    })
  }
}

const MEDIA: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: media,
}

// a glass canvas over a dark palette with its thumb hole; a brush at the canvas's corner; the fish and its eye (brought in by the act)
export const icon: Icon = {
  drawing: {
    back: [PALETTE, { d: circle(HOLE.x, HOLE.y, HOLE.r), cls: 'hole', paper: true }],
    glass: box(CANVAS.x, CANVAS.y, CANVAS.w, CANVAS.h, CANVAS.r),
    marks: [
      { d: FISH, w: 1.4, cls: 'fish', clip: true, hidden: true },
      { d: circle(EYE.x, EYE.y, EYE.r), cls: 'eye', hidden: true },
      { d: BRUSH, w: 1.5, cls: 'brush', free: true },
      { d: BRISTLE, cls: 'bristle', free: true, solid: true, w: 0.6 },
    ],
  },
  act: MEDIA,
}

void TIMING
