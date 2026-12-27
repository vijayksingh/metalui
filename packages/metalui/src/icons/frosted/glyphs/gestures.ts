import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, partsOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * GESTURES · click = touch, drag, let go: a fingertip flings a card
 *
 *   rest     a glass card (the hero) over a dark card behind it
 *   hover    the invitation: a finger reaches in and its tip touches the
 *            glass; a touch ring forms round it
 *   press    the finger presses in: the card gives under it
 *
 *   click
 *    0–220ms  the finger drags left; the card follows a beat behind it,
 *             on a spring (a rubber band between finger and card)
 *     220ms   let go: the finger lifts, its touch ring left behind to
 *             fade; the card flies on with the speed it had, past its
 *             place, and springs back to it, swiped aside
 *
 *   selected  the card held swiped aside, the dark card showing more
 *   unselect  the finger drags it back; it settles over the dark again
 *             (the finger stays on it: the hover pose)
 *   leave     the finger lifts away
 *   must not look like: a carousel arrow, Copy's duplicate flying, a
 *            card dealt
 *
 * The finger is one value (`finger`, an x offset); the card follows it on
 * a spring, so the lag is real, and the fling is that spring handed the
 * card's own speed at the moment of letting go.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  drag: [0, 220], // ms: hand on `finger` (PRESS-length); the card follows (PRESS spring, a little bounce)
  release: 220, // ms: the drag's end (caught): the finger lifts (PRESS), the card is flung with its own speed (OPEN, bouncy)
}

/* the drawing (24 grid) */
const CARD = { x: 2.6, y: 6.2, w: 15.4, h: 15, r: 3.2 } // the glass card
const PHONE = { x: 9.6, y: 1.4, w: 11.6, h: 20.6, r: 3.2 } // the dark is the phone the card lies on: tall, behind it, a touch screen
const TOUCH = { x: 12.4, y: 13.4 } // where the fingertip touches
const FINGER = { w: 2.7, lean: -28, lift: 1.6 } // the pointing finger: its width, its lean (degrees from upright; it reaches in from the lower right), how far it hovers off the glass before touching
const RING = { from: 2.3, to: 3.4, w: 0.8 } // the touch ring, spreading out under the finger
const DRAG = -5.2 // how far the finger drags
const SWIPED = -3.8 // where the card rests, swiped aside
const TILT = 0.9 // degrees the card leans per unit it lags behind the finger
const GRIP = { stick: 0.1, tug: 0.12, over: 0, vary: 0.12 }

const f = (n: number) => n.toFixed(3)
/** a pointing hand, its fingertip at (x, y), drawn as icon sets draw it: the index finger up, the curled fingers'
 *  knuckles along the top of the fist, the thumb tucked at its side; tilted so it reaches in from the lower right */
const HAND: [number, number][][] = (() => {
  // in the hand's own frame: the fingertip at (0, 0), the finger pointing up (-y); FINGER.w wide
  const h = FINGER.w / 2, k = (FINGER.w * 1.6) / 3 // a knuckle's width: three curled fingers along the fist
  const fist = { top: 4.6, right: h + 3 * k, bottom: 10.4 }
  const out: [number, number][] = []
  const arc = (cx: number, cy: number, r: number, from: number, to: number, n = 6) => {
    for (let i = 0; i <= n; i++) { const t = ((from + ((to - from) * i) / n) * Math.PI) / 180; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]) }
  }
  arc(0, h, h, 180, 360) // the fingertip
  out.push([h, fist.top]) // down the finger's right side to the fist
  for (let i = 0; i < 3; i++) arc(h + k * (i + 0.5), fist.top, k / 2, 180, 360, 4) // the curled fingers' knuckles
  arc(fist.right - 1.4, fist.bottom - 1.4, 1.4, 0, 90, 4) // the fist's lower right
  arc(-h + 0.2, fist.bottom - 1.6, 1.6, 90, 160, 4) // the heel of the hand
  arc(-h - 0.2, fist.top + 1.8, 0.9, 160, 300, 4) // the thumb, tucked at the side
  return [out]
})()
const NAIL = { w: 1.5, h: 1.6, down: 0.5 } // the nail on the fingertip, in paper
const turnHand = (x: number, y: number) => {
  const a = (-FINGER.lean * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
  return ([px, py]: [number, number]) => `${f(x + px * c - py * s)} ${f(y + px * s + py * c)}`
}
const fingerAt = (x: number, y: number) => {
  const t = turnHand(x, y)
  return HAND.map((pts) => 'M' + pts.map(t).join('L') + 'Z').join('')
}
const nailAt = (x: number, y: number) => {
  const t = turnHand(x, y), { w, h, down } = NAIL
  return 'M' + ([[-w / 2, down], [w / 2, down], [w / 2, down + h], [-w / 2, down + h]] as [number, number][]).map(t).join('L') + 'Z'
}
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))

function gestures(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { finger: M(), card: M(), touch: M(), ring: M(), ringAt: M(), sink: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, dragging: false, follow: true }
    const card = partsOf(root, '.fr-glass')
    const tipG = root.querySelector<SVGGElement>('.fr-m-tip'), tip = tipG?.querySelector('path')
    const nailG = root.querySelector<SVGGElement>('.fr-m-nail'), nail = nailG?.querySelector('path')
    const ringG = root.querySelector<SVGGElement>('.fr-m-ring'), ring = ringG?.querySelector('path')
    const glass = glassOf(root)
    const paint = () => {
      const c = v.card.get(), lag = v.finger.get() - c
      for (const el of card) {
        el.style.transform = `translate(${f(c)}px,${f(v.sink.get())}px) rotate(${f(-lag * TILT)}deg)`
        el.style.transformOrigin = `${TOUCH.x + c}px ${TOUCH.y}px`
      }
      const t = clamp(v.touch.get())
      tipG?.setAttribute('opacity', f(t))
      const hx = TOUCH.x + v.finger.get(), hy = TOUCH.y + FINGER.lift * (1 - t) // it comes down onto the glass
      tip?.setAttribute('d', fingerAt(hx, hy))
      nailG?.setAttribute('opacity', f(t)); nail?.setAttribute('d', nailAt(hx, hy))
      const k = v.ring.get()
      ringG?.setAttribute('opacity', f(clamp(k)))
      ring?.setAttribute('d', circle(+f(TOUCH.x + v.ringAt.get()), TOUCH.y, +f(RING.from + (RING.to - RING.from) * clamp(k))))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the card follows the finger a beat behind, on a spring: the drag's rubber band
    v.finger.on('change', (x) => {
      if (!st.follow) return
      go(v.card, x, PRESS, 0.35, opts)
      v.ringAt.set(x) // the ring rides under the finger until it lifts, then stays where it lifted
    })
    // let go: the finger lifts, its ring left to fade; the card is flung with the speed it had and springs to its place
    v.finger.on('animationComplete', () => {
      if (!st.dragging) return
      st.dragging = false; st.follow = false
      go(v.touch, 0, PRESS, 0, opts)
      go(v.ring, 0, OPEN, 0, opts)
      go(v.card, SWIPED, OPEN, 0.45, opts, v.card.getVelocity())
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  /** the finger comes down on the card where it is now, and stays */
  const touch = () => {
    st.follow = true
    v.finger.jump(v.card.get()); v.ringAt.jump(v.card.get())
    go(v.touch, 1, PRESS, 0, o)
    v.ring.jump(0.01); go(v.ring, 1, OPEN, 0.2, o)
  }

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o); go(v.sink, 0, HOME, 0, o)
    go(v.touch, 0, HOME, 0, o); go(v.ring, 0, HOME, 0, o) // the finger lifts away
    st.dragging = false
    if (st.on) return // swiped stays swiped
    st.follow = false
    go(v.card, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o); go(v.sink, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the finger drags it back over the dark, and stays on it
      st.on = false
      touch()
      if (o.now) { v.finger.jump(0); v.card.jump(0); return }
      hand(v.finger, 0, OPEN, o, GRIP)
      return
    }
    if (st.dragging) return
    touch() // a fingertip touches the glass
    return
  }
  if (to === 'press') { go(v.sink, 0.3, PRESS, 0, o); go(v.depth, -0.08, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.sink, 0, PRESS, 0.3, o); go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) return // the release of a press on the swiped card
    st.on = true
    if (o.now) { v.finger.jump(SWIPED); v.card.jump(SWIPED); v.touch.jump(0); v.ring.jump(0); return }
    if (v.touch.get() < 0.5) touch()
    st.dragging = true
    hand(v.finger, DRAG, PRESS, o, GRIP) // the drag
  }
}

const GESTURES: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: gestures,
}

// a glass card over a dark one; a fingertip and its touch ring (hidden until the hover)
export const icon: Icon = {
  drawing: {
    back: [box(PHONE.x, PHONE.y, PHONE.w, PHONE.h, PHONE.r)],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      { d: circle(TOUCH.x, TOUCH.y, RING.to), w: RING.w, cls: 'ring', free: true, hidden: true },
      { d: fingerAt(TOUCH.x, TOUCH.y), cls: 'tip', free: true, hidden: true },
      { d: nailAt(TOUCH.x, TOUCH.y), cls: 'nail', free: true, light: true, hidden: true },
    ],
  },
  act: GESTURES,
}

void TIMING
