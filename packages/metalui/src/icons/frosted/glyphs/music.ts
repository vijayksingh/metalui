import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, glassOf, partsOf, go, knock, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * MUSIC · click = drop the needle: the record plays
 *
 * The record does not turn by itself: the needle touching the groove is
 * what starts it. One driver, the arm's swing; the record answers the
 * frame the needle lands.
 *
 * rest     a turntable: a frosted plinth (glass), on it a dark vinyl
 *          record with pale grooves and a label, the tonearm parked
 *          at the side; the record's sleeve leans behind (dark)
 * hover    cueing: the arm lifts off its rest a little
 * press    the arm held over the edge of the record, cue lever down
 *
 * click
 *    0ms   the arm swings in over the record (aimed at the groove)
 *  180ms   the needle drops into the groove: the arm bounces a hair
 *  180ms   that frame the label pops (the first beat), starts turning,
 *          and a sheen runs once
 *          round the grooves: the music starts
 *  ...     the record spins up, a turn and a half
 *  900ms   it eases to a stop under the needle: the arm on the record
 *          is the playing pose
 *
 * selected  the arm resting in the groove, the label turned
 * unselect  the arm lifts and swings back to its rest
 * leave     one quick slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  land: 180, // ms: the needle reaches the groove (where the arm's spring puts it; caught by the groove, not a timer)
}

const RECORD = { x: 10.5, y: 13.2, r: 5.4 } // the record on the plinth: small enough that the plinth's glass shows round it, as in the rest of the family
const GROOVES = [4.5, 3.5] // pale rings: the grooves (two read at 24 px; three made a blob)
const LABEL = 2.1
const PIVOT = { x: 18.3, y: 7.2 } // the tonearm's pivot, top right
const NEEDLE = { x: 17.6, y: 17 } // the needle parked off the record's edge
const CUE = 4 // hover: lifted off the rest, cueing (degrees of swing)
const EDGE = 12 // press: held over the record's edge
const GROOVE = 20 // the swing that puts the needle in the groove (4.8 from the centre)
const AIM_PAST = 4 // the swing is aimed past the groove, so the needle arrives moving and drops in
const LIFT = 1.05 // the arm's head lifted (a little nearer the eye), cueing and swinging
const SPIN = 540 // the turn and a half the record spins up and eases through
const BEAT = 1.3 // the label's pop on the frame the needle lands: the first beat
const SPIN_TIME = 2 // in turns' time (TURN, twice): it coasts, as a record does when it reaches speed

function music(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { arm: M(), lift: M(1), spin: M(), sheen: M(), bounce: M(), beat: M(1) }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { swinging: false, playing: false }
    const arm = partsOf(root, '.fr-m-arm'), label = partsOf(root, '.fr-m-spin')
    const sheen = root.querySelector<SVGGElement>('.fr-m-sheen')
    if (sheen) sheen.style.transformBox = 'view-box'
    const glass = glassOf(root)
    const about = (p: { x: number; y: number }, deg: number, s = 1) => `translate(${p.x}px,${p.y}px) rotate(${deg}deg) scale(${s}) translate(${-p.x}px,${-p.y}px)`
    const paint = () => {
      for (const el of arm) el.style.transform = about(PIVOT, v.arm.get() - v.bounce.get(), v.lift.get())
      for (const el of label) el.style.transform = about(RECORD, v.spin.get(), v.beat.get())
      const sh = v.sheen.get() // 0 → 1 once round, fading
      if (sheen) { sheen.style.opacity = String(sh > 0 && sh < 1 ? 0.85 * Math.sin(Math.PI * sh) : 0); sheen.style.transform = about(RECORD, sh * 360) }
      glass((v.lift.get() - 1) * 2)
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the needle reaches the groove: it drops in, and that is what starts the record
    v.arm.on('change', (a) => {
      if (!st.swinging || a < GROOVE) return
      st.swinging = false
      st.playing = true
      v.arm.jump(GROOVE)
      go(v.lift, 1, PRESS, 0, opts) // the head comes down into the groove
      knock(v.bounce, 1.2, 0, PRESS, 0.5, opts) // and bounces a hair
      knock(v.beat, BEAT, 1, OPEN, 0.5, opts) // the first beat: the label pops
      v.sheen.jump(0.001)
      go(v.sheen, 1, OPEN, 0, opts)
      const from = v.spin.get()
      v.spin.set(from)
      go(v.spin, from + SPIN, { ui: 'gesture', phase: 'in' }, 0, { ...opts, slow: opts.slow * SPIN_TIME })
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const park = (t = OPEN) => {
    // the arm lifts and swings back to its rest; the record coasts where it is
    st.swinging = false
    st.playing = false
    go(v.arm, 0, t, 0.2, o)
    go(v.lift, 1, t, 0, o)
  }
  if (home(to)) { park(HOME); return }
  if (to === 'hover') {
    if (st.playing) { park(); return } // unselect
    if (v.arm.get() > CUE + 1) return // the hover between a press and the click: hold for the drop
    go(v.arm, CUE, OPEN, 0.3, o); go(v.lift, LIFT, OPEN, 0.3, o)
  }
  if (to === 'press') {
    if (st.playing) return // pressing the playing record changes nothing
    go(v.arm, EDGE, PRESS, 0, o); go(v.lift, LIFT, PRESS, 0, o)
  }
  if (to === 'on') {
    if (st.playing) return
    if (o.now) { st.playing = true; v.arm.jump(GROOVE); v.lift.jump(1); v.spin.jump(SPIN); return }
    st.swinging = true
    go(v.arm, GROOVE + AIM_PAST, OPEN, 0, o)
  }
}

const MUSIC: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: music,
}

// a turntable: the plinth in glass, the record and the tonearm on it, the sleeve leaning behind
export const icon: Icon = {
  drawing: {
    // the record's sleeve, leaning behind the turntable
    back: [box(4.5, 2, 12.5, 12.5, 1.6)],
    glass: box(2.5, 5, 19, 16, 3.2),
    marks: [
      // the record: dark vinyl, pale grooves, a pale label with one printed mark so its turn shows
      { d: circle(RECORD.x, RECORD.y, RECORD.r) },
      ...GROOVES.map((g) => ({ d: circle(RECORD.x, RECORD.y, g), w: 0.32, light: true })),
      // the sheen that runs once round the grooves as the music starts
      { d: `M${RECORD.x + 4.6} ${RECORD.y - 1.6}A4.9 4.9 0 0 1 ${RECORD.x + 3.1} ${RECORD.y + 3.8}`, w: 0.9, cls: 'sheen', light: true, hidden: true },
      { d: circle(RECORD.x, RECORD.y, LABEL), cls: 'spin', light: true },
      { d: box(RECORD.x - 0.9, RECORD.y - 1.45, 1.8, 0.6, 0.3), cls: 'spin' },
      { d: circle(RECORD.x, RECORD.y, 0.4) },
      // the tonearm: its pivot, the arm, the head with the needle
      { d: circle(PIVOT.x, PIVOT.y, 1.4), cls: 'arm' },
      { d: `M${PIVOT.x} ${PIVOT.y}L${NEEDLE.x} ${NEEDLE.y - 1.2}`, w: 1.1, cls: 'arm' },
      { d: box(NEEDLE.x - 0.9, NEEDLE.y - 1.6, 1.8, 2.2, 0.6), cls: 'arm' },
    ],
  },
  act: MUSIC,
}

void TIMING
void TURN
