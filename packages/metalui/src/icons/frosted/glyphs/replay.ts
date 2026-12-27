import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, glassOf, partsOf, go, rigOf, M, home } from '../kit'
import { circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * REPLAY — clicking it goes back to the start and plays again
 *
 *   direction the arrow is drawn counterclockwise (rewind) and only ever
 *             turns that way: rotate() negative
 *   hover     a preview: the arrow winds back a little against its turn,
 *             loading up like a spring
 *   press     winds it further, and the glass sinks onto the disc
 *   click     released, it spins one full turn its own way, fast then
 *             easing; the disc behind is dragged round the same way by
 *             its speed and settles back; spinning fast, the glass
 *             floats off the back and blurs it. The light on the glass
 *             edge never turns: it is in the room, not on the icon
 * ───────────────────────────────────────────────────────── */

const WIND = 18 // degrees the arrow winds back on hover, against its turn
const WIND_PRESS = 34 // and pressed
const SWEEP = 40 // degrees the disc behind is swept round the glass, at the middle of the turn

function replay(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { turn: M(), press: M(1) }
    const spin = { from: 0, to: 0 }
    const arrow = partsOf(root, '.fr-m-arrow'), disc = partsOf(root, '.fr-glass'), back = partsOf(root, '.fr-back')
    const glass = glassOf(root)
    const paint = () => {
      // how far through the turn: 0 before it, 1 when it lands; the disc is swept round and the glass lifts most mid-turn
      const span = spin.from - spin.to
      const k = span > 0 ? Math.max(0, Math.min(1, (spin.from - v.turn.get()) / span)) : 0
      const mid = Math.sin(Math.PI * k)
      for (const el of arrow) el.style.transform = `translate(11px,13px) rotate(${v.turn.get()}deg) translate(-11px,-13px)`
      for (const el of disc) el.style.transform = `translate(0px,${-mid * 0.25}px) translate(11px,13px) scale(${v.press.get()}) translate(-11px,-13px)`
      for (const el of back) el.style.transform = `translate(11px,13px) rotate(${-SWEEP * mid}deg) translate(-11px,-13px)`
      glass(mid * 0.45 + (v.press.get() - 1) * 3)
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, spin }
  })
  const { v, spin } = r
  // a finished turn is the same as no turn: count from here
  if (to !== 'on') { v.turn.jump(v.turn.get() % 360); spin.from = spin.to = 0 }
  if (home(to)) { go(v.turn, 0, HOME, 0, o); go(v.press, 1, HOME, 0, o); return }
  if (to === 'hover') { go(v.turn, WIND, OPEN, 0.2, o); go(v.press, 1, PRESS, 0.3, o) }
  if (to === 'press') { go(v.turn, WIND_PRESS, PRESS, 0, o); go(v.press, 0.96, PRESS, 0, o) }
  if (to === 'on') {
    go(v.press, 1, OPEN, 0.3, o)
    if (o.now) return v.turn.jump(0)
    spin.from = v.turn.get()
    spin.to = -360
    go(v.turn, -360, TURN, 0.12, o)
  }
}

const REPLAY: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: replay,
}

// replay: a disc, and on its glass the rewind arrow
export const icon: Icon = {
  drawing: {
      back: [circle(15.5, 8.5, 6)],
      glass: circle(11, 13, 8.5),
      marks: [
        // the rewind arrow (Lucide's rotate-ccw, scaled into the disc): counterclockwise from the left, round
        // the bottom and up to the top, curling into a head at the upper left that points on round the turn
        { d: 'M6.7 13A4.3 4.3 0 1 0 11 8.7A4.66 4.66 0 0 0 7.78 10.01L6.7 11.09', w: 1.7, cls: 'arrow' },
        { d: 'M6.7 8.7V11.09H9.09', w: 1.7, cls: 'arrow' },
      ],
    },
  act: REPLAY,
}
