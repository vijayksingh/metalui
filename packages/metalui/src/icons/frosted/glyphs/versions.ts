import { type IconState, type Act, type Opts, PRESS, HOME, glassOf, go, hand, knock, partsOf, rigOf, sway, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'
import type { Timing } from '../time'

/* ─────────────────────────────────────────────────────────
 * VERSIONS · click = the next version: shuffle the deck
 *
 *   rest     a stack of cards: the glass card on top shows one version (a
 *            circle), two dark cards fanned out behind it
 *   hover    the invitation: the top card lifts at its corner under a
 *            thumb, as if about to be taken off
 *   press    held up
 *
 *   click
 *    0–430ms  the top card is slid off up and to the right, swings round
 *             and goes in behind the stack (the kit's `hand`, a sway)
 *       0ms+  as it leaves, the card under it shows: the next version (a
 *             triangle) comes up into view where the circle was
 *     430ms   it tucks in behind (fading as it comes back down over the
 *             stack); the stack settles
 *
 *   selected  the triangle on top
 *   press while selected  the top card lifts a little
 *   unselect  shuffled again: the triangle card goes behind, the circle
 *             comes back up (the hover lift ends it)
 *   leave     one quick slide home
 *   must not look like: Copy's duplicate flying to the clipboard, a
 *            carousel, playing cards dealt
 *
 * The card that leaves is the kit's ghost (a light duplicate of the
 * glass), carrying the version that is going; the glass stays and is the
 * next card, its mark swapped the moment the ghost lifts off it. One
 * value carries the ghost (`out`, 0 on top, 1 tucked behind); its arc,
 * its turn and its fade all follow from that value.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  lift: 0, // ms: the ghost goes (hand on `out`, SHUFFLE) with a sway; the next version comes up (PRESS, a little bounce)
  tuck: 430, // ms: it is behind the stack (the hand's end; faded from half way); the stack takes the knock
}

/* the drawing (24 grid) */
const CARD = { x: 2.8, y: 6.6, w: 13.4, h: 14.6, r: 3 } // the glass card on top
const FAN = [{ dx: 2.6, dy: -2.2 }, { dx: 5, dy: -4.4 }] // the dark cards behind it
const CX = CARD.x + CARD.w / 2, CY = CARD.y + CARD.h / 2
const MARK = 3 // a version's mark: its radius
const TRI = (() => { // the triangle version, optically centred (a triangle's weight is low: nudged up)
  const r = MARK * 1.15, cy = CY + 0.4
  return [-90, 30, 150].map((a) => `${(CX + r * Math.cos((a * Math.PI) / 180)).toFixed(3)} ${(cy + r * Math.sin((a * Math.PI) / 180)).toFixed(3)}`)
})()
const SHAPES = [circle(CX, CY, MARK), `M${TRI.join('L')}Z`] // the two versions
const LIFT = { up: 1.4, tip: -5 } // hover: the top card lifted at its corner
const PRESSED = 1.25 // press: lifted this much more
const AWAY = { x: 7.5, y: -6.5, turn: 14 } // the card at the top of its swing, up to the right, still over the stack's corner
const BEHIND = { x: FAN[1].dx + 0.6, y: FAN[1].dy - 0.6, turn: 6 } // where it tucks in: behind the last card
const GRIP = { stick: 0.12, tug: 0.18, over: 0, vary: 0.12 } // a thumb sliding a card off a stack
const SHUFFLE: Timing = { ui: 'popover', phase: 'in' } // 8 frames, which the hand stretches to ~430 ms: a quick shuffle, not OPEN's slow carry
const FADE = { from: 0.5, to: 0.9 } // it goes behind the stack over this stretch of its swing: coming back down, it fades
const SWAY = 6

const f = (n: number) => n.toFixed(3)

function versions(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { out: M(), lift: M(), tilt: M(), show: M(1), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, top: 0 as 0 | 1, going: false } // top: the version on the glass now
    const ghost = partsOf(root, '.fr-ghost')
    const ghostMark = root.querySelector<SVGPathElement>('.fr-ghost path:last-of-type')
    const card = partsOf(root, '.fr-glass')
    const marks = [root.querySelector<SVGPathElement>('.fr-m-v0'), root.querySelector<SVGGElement>('.fr-m-v1')]
    const glass = glassOf(root)
    const paint = () => {
      const k = v.out.get(), up = Math.sin(Math.PI * Math.min(1, Math.max(0, k))) // the swing: out and up, then round and in behind
      const x = AWAY.x * up + BEHIND.x * k * k, y = AWAY.y * up + BEHIND.y * k * k
      const turn = AWAY.turn * up + BEHIND.turn * k + v.tilt.get()
      for (const el of ghost) {
        el.style.transform = `translate(${f(x)}px,${f(y)}px) rotate(${f(turn)}deg)`
        el.style.transformOrigin = `${CX}px ${CY}px`
        // it shows while it is in front, and is gone once it passes behind the stack
        el.setAttribute('opacity', st.going ? f(Math.min(1, Math.max(0, (FADE.to - k) / (FADE.to - FADE.from)))) : '0')
      }
      // the top card, lifted at its corner by the thumb (the glass itself, before the click)
      const l = v.lift.get()
      for (const el of card) { el.style.transform = `translate(${f(l * 0.4)}px,${f(-l * LIFT.up)}px) rotate(${f(l * LIFT.tip)}deg)`; el.style.transformOrigin = `${CARD.x}px ${CARD.y + CARD.h}px` }
      // the version showing on the glass comes up into view as the card over it goes
      const s = v.show.get()
      marks.forEach((m, i) => {
        if (!m) return
        const on = i === st.top
        m.setAttribute('opacity', on ? f(Math.min(1, Math.max(0, s))) : '0')
        m.style.transform = on ? `translate(${CX}px,${CY}px) scale(${f(0.7 + 0.3 * s)}) translate(${-CX}px,${-CY}px)` : ''
      })
      glass(v.depth.get() + 0.12 * l)
    }
    for (const x of Object.values(v)) x.on('change', paint)
    v.out.on('change', (k) => {
      if (!st.going || k < 1 - 1e-3) return
      st.going = false
      v.out.jump(0) // it is behind now: the ghost is put back, hidden
      knock(v.depth, -0.08, 0, PRESS, 0.4, opts) // the stack takes it
    })
    return { v, st, opts, ghostMark }
  })
  const { v, st, opts, ghostMark } = r
  opts.slow = o.slow; opts.now = o.now

  /** the top card goes behind; the next version comes up */
  const shuffle = () => {
    const leaving = st.top
    st.top = leaving === 0 ? 1 : 0
    if (o.now) { v.show.jump(0); v.show.jump(1); v.out.jump(0); v.lift.jump(0); return } // from 0, or nothing changes and the old version stays
    ghostMark?.setAttribute('d', SHAPES[leaving]) // the ghost carries the version that is going
    st.going = true
    v.out.jump(0)
    v.show.jump(0)
    go(v.lift, 0, PRESS, 0, o) // the lift goes with the card: the next card lies flat
    hand(v.out, 1, SHUFFLE, o, GRIP)
    sway(v.tilt, SWAY, SHUFFLE, o)
    go(v.show, 1, PRESS, 0.35, o)
  }

  if (home(to)) {
    go(v.lift, 0, HOME, 0, o); go(v.depth, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; shuffle(); return } // unselect: shuffled again
    if (st.going) return // the card is still on its way round
    hand(v.lift, 1, PRESS, o, GRIP) // lifted at its corner
    return
  }
  if (to === 'press') { hand(v.lift, st.on ? 0.6 : PRESSED, PRESS, o, GRIP); return }
  if (to === 'on') {
    if (st.on) { go(v.lift, 0, PRESS, 0.3, o); return } // the release of a press on the selected stack
    st.on = true
    shuffle()
  }
}

const VERSIONS: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: versions,
}

// a stack of cards: the glass card on top with the circle version; the triangle version under it, hidden until it is on top
export const icon: Icon = {
  drawing: {
    back: FAN.slice().reverse().map((c) => box(CARD.x + c.dx, CARD.y + c.dy, CARD.w, CARD.h, CARD.r)),
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      { d: SHAPES[0], cls: 'v0' },
      { d: SHAPES[1], cls: 'v1', solid: true, w: 1, hidden: true },
    ],
    ghost: true,
  },
  act: VERSIONS,
}

void TIMING
