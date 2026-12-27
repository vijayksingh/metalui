import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, partsOf, go, knock, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SOUND · click = the hit makes the sound
 *
 * Sound in motion is sync: the thud lands on the frame the ball does.
 * So the sound here is made by a hit. The clip's line is silent (flat)
 * until the ball touches it, and on that very frame it spikes up under
 * the ball and rings out. The ball then rides the peak it made.
 *
 * rest     an audio clip (glass) with a quiet waveform across it: soft
 *          sound. A ball waits above its top edge; the track behind is
 *          dark. (The rest pose must say "sound" on its own)
 * hover    the ball lifts higher, winding up to drop
 * press    held at the top; the line tenses (a little dip where the
 *          ball will land)
 *
 * click
 *    0ms   released: the ball drops, aimed past the line
 *  140ms   contact: on the frame it touches, the line spikes up under
 *          it (the sound is the hit)
 *  180ms   the ball squashes on the line; the clip takes the knock
 *  220ms   the spike rings out: waves run out left and right from
 *   …      the contact, each lower than the last
 *  520ms   the waveform settles into a held shape (the recorded
 *          sound); the ball rests on its peak
 *
 * selected  the waveform held, the ball on its peak
 * unselect  the line settles back to its quiet waveform, the ball rises
 * leave     one quick slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  contact: 140, // ms: the ball touches the line (where the drop's spring puts it; caught by contact, not a timer)
}

const LINE_Y = 14 // the silent line, across the clip's middle
const LINE = { from: 5, to: 19, step: 0.25, width: 1.4 } // its ends and how finely it is drawn
const HIT_X = 12 // where the ball lands
const BALL = 2 // the ball's radius
const REST_Y = 5.6 // the ball waiting above the clip
const LIFTED_Y = 3.7 // hover: wound up
const CONTACT_Y = LINE_Y - BALL - LINE.width / 2 // its centre when it touches the line
const DROP_PAST = 2.5 // the drop is aimed past the line, so it arrives moving and the line stops it
const SPIKE = 4.2 // the line's height at the hit
const HELD = 2.6 // the peak the recorded waveform settles at
const QUIET = 1.1 // at rest the line is never flat: a soft, quiet waveform, so the icon says sound before anything happens
const RING_SPREAD = 3.2 // how far the waves run out (their decay length at the end)
const WAVE = 1.65 // radians per grid unit: the ripples' spacing
const TENSE = 0.45 // press: the dip where the ball will land
const SQUASH_PER_SPEED = 0.01 // the ball's squash per grid unit a second it lands at
const SQUASH_MAX = 0.3
const KNOCK = 0.5 // the clip pushed down by the hit, at full squash

/** the line: silent where nothing has hit it; a decaying ripple out from the hit */
const lineAt = (amp: number, ring: number, tense: number) => {
  const pts: string[] = []
  const decay = 1.1 + ring * RING_SPREAD
  for (let x = LINE.from; x <= LINE.to + 1e-6; x += LINE.step) {
    const d = Math.abs(x - HIT_X)
    // the waves travel out as they ring: their phase runs one full turn, ending with the peak back under the ball
    const y = LINE_Y - amp * Math.exp(-d / decay) * Math.cos(d * WAVE - ring * 2 * Math.PI) + tense * Math.exp(-((d / 1.6) ** 2))
    pts.push(`${x.toFixed(2)} ${y.toFixed(3)}`)
  }
  return 'M' + pts.join('L')
}
/** the line's height right under the ball */
const peakAt = (amp: number, ring: number, tense: number) => LINE_Y - amp * Math.cos(-ring * 2 * Math.PI) + tense

function sound(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { y: M(REST_Y), amp: M(QUIET), ring: M(1), tense: M(), squash: M(), knock: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { dropping: false, landed: false }
    const ball = partsOf(root, '.fr-m-ball'), clip = partsOf(root, '.fr-glass')
    const wave = root.querySelector<SVGPathElement>('.fr-m-wave')
    const glass = glassOf(root)
    const paint = () => {
      const amp = v.amp.get(), ring = v.ring.get(), tense = v.tense.get(), k = v.knock.get()
      wave?.setAttribute('d', lineAt(amp, ring, tense))
      // landed, the ball rides the peak it made
      const y = st.landed ? peakAt(amp, ring, tense) - BALL - LINE.width / 2 : v.y.get()
      const q = v.squash.get()
      for (const el of ball) el.style.transform = `translate(0px,${y - REST_Y + k}px) translate(${HIT_X}px,${REST_Y + BALL}px) scale(${1 + q * 0.7},${1 - q}) translate(${-HIT_X}px,${-REST_Y - BALL}px)`
      for (const el of clip) el.style.transform = `translate(0px,${k}px)`
      if (wave) wave.style.transform = `translate(0px,${k}px)`
      glass(-k * 0.3)
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // contact: the line stops the drop, and the hit is the sound
    v.y.on('change', (y) => {
      if (!st.dropping || y < CONTACT_Y) return
      st.dropping = false
      st.landed = true
      const speed = Math.abs(v.y.getVelocity()) * opts.slow
      v.y.jump(CONTACT_Y)
      const s = Math.min(SQUASH_MAX, speed * SQUASH_PER_SPEED)
      knock(v.squash, s, 0, PRESS, 0.5, opts)
      knock(v.knock, KNOCK * (s / SQUASH_MAX), 0, PRESS, 0.4, opts)
      go(v.tense, 0, PRESS, 0, opts)
      knock(v.amp, SPIKE, HELD, OPEN, 0.45, opts)
      v.ring.jump(0)
      go(v.ring, 1, OPEN, 0, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const silence = () => {
    // the line settles back to its quiet waveform; the ball leaves the peak and rises back to its place
    if (st.landed) v.y.jump(peakAt(v.amp.get(), v.ring.get(), v.tense.get()) - BALL - LINE.width / 2)
    st.landed = false
    st.dropping = false
    go(v.amp, QUIET, OPEN, 0, o)
    go(v.ring, 1, OPEN, 0, o)
  }
  if (home(to)) { silence(); go(v.y, REST_Y, HOME, 0, o); go(v.tense, 0, HOME, 0, o); return }
  if (to === 'hover') {
    if (st.landed) { silence(); go(v.y, REST_Y, OPEN, 0.3, o); return } // unselect
    if (v.tense.get() > 0.05) return // the hover between a press and the click: hold for the drop
    go(v.y, LIFTED_Y, OPEN, 0.3, o)
  }
  if (to === 'press') {
    if (st.landed) return // pressing the sounding clip changes nothing
    go(v.tense, TENSE, PRESS, 0, o)
  }
  if (to === 'on') {
    if (st.landed) return // already sounding
    if (o.now) { st.landed = true; v.amp.jump(HELD); v.ring.jump(1); v.tense.jump(0); return }
    st.dropping = true
    go(v.y, CONTACT_Y + DROP_PAST, OPEN, 0, o)
  }
}

const SOUND: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: sound,
}

// an audio clip with a silent line, a ball above it, the track behind
export const icon: Icon = {
  drawing: {
    // the audio track behind the clip
    back: [box(6.5, 11, 15, 10.5, 3)],
    glass: box(2.5, 8.5, 18, 11, 3),
    marks: [
      // the line: a quiet waveform, until the hit makes it loud
      { d: lineAt(QUIET, 1, 0), w: LINE.width, cls: 'wave' },
      // the ball, on top of everything so it lands on the line
      { d: circle(HIT_X, REST_Y, BALL), cls: 'ball', free: true },
    ],
  },
  act: SOUND,
}

void TIMING
