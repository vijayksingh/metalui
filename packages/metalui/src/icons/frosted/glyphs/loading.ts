import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, knock, partsOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * LOADING, EMPTY AND RECOVERY · click = it runs; again = it is turned over
 *
 *   rest     a glass hourglass in its dark stand (a plate above, a plate
 *            below), all its sand in the top, waiting
 *   hover    the invitation: the first grains trickle through the neck
 *   press    held
 *
 *   click
 *    0–620ms  the sand runs: the top empties from its middle, a thin stream
 *             falls through the neck, the pile below grows; the last of it
 *             settles and the stand takes a small knock
 *
 *   selected  done: all the sand in the bottom
 *   unselect  recovery: the hourglass is turned over, stand and all, and is
 *             ready to run again (the rest pose)
 *   leave     one quick slide home
 *   must not look like: a loading spinner, a wine glass, a vase
 *
 * One value is how much sand has run (`ran`, 0 → 1): the top's level, the
 * stream and the pile all follow from it, sand falling as sand does (at a
 * steady rate). The turn is its own value, a half turn about the middle.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  run: [0, 620], // ms: `ran` 0 → 1 (RUN_MS, linear: sand runs at a steady rate); its end (caught) knocks the stand (PRESS)
  turn: 'unselect: a half turn on `turn` (OPEN, a little bounce), then the sand is back on top',
}

/* the drawing (24 grid) */
const CX = 12, MID = 12
const TOP = { y: 4.4, half: 6 } // the top bulb's wide end
const BOT = { y: 19.6, half: 6 } // the bottom bulb's wide end
const NECK = { half: 0.9 }
const GLASS = `M${CX - TOP.half} ${TOP.y}H${CX + TOP.half}C${CX + TOP.half} 8.6 ${CX + NECK.half} 9.4 ${CX + NECK.half} ${MID}C${CX + NECK.half} 14.6 ${CX + BOT.half} 15.4 ${CX + BOT.half} ${BOT.y}H${CX - BOT.half}C${CX - BOT.half} 15.4 ${CX - NECK.half} 14.6 ${CX - NECK.half} ${MID}C${CX - NECK.half} 9.4 ${CX - TOP.half} 8.6 ${CX - TOP.half} ${TOP.y}Z`
const STAND = { w: 17, plate: 2.6 } // the dark stand: a plate above, a plate below
const STAND_PATH = box(CX - STAND.w / 2, TOP.y - STAND.plate, STAND.w, STAND.plate + 1.4, 1.1) + box(CX - STAND.w / 2, BOT.y - 1.4, STAND.w, STAND.plate + 1.4, 1.1) // its two plates, above and below: no posts, so the dark never boxes the glass in
const SAND = { topFull: 6.4, pileFull: 4.6, pileHalf: 4.6 } // the top's sand at its fullest (from the neck up), the pile's height and half-width when all has run
const TRICKLE = 0.06 // hover: the first grains
const RUN_MS = 620

const f = (n: number) => n.toFixed(3)
/** the sand: in the top, a cone down to the neck whose level falls; the stream; the pile below */
const sandAt = (ran: number) => {
  const left = 1 - Math.min(1, Math.max(0, ran))
  const neckY = MID - 0.6
  let d = ''
  if (left > 0.01) {
    const lvl = neckY - SAND.topFull * Math.sqrt(left), hw = (TOP.half - 1) * Math.sqrt(left) * 0.95
    d += `M${f(CX - hw)} ${f(lvl)}H${f(CX + hw)}L${CX + 0.3} ${f(neckY)}H${CX - 0.3}Z`
  }
  if (ran > 0.005 && ran < 0.995) d += `M${CX - 0.25} ${f(neckY)}H${CX + 0.25}V${f(BOT.y - 0.6 - SAND.pileFull * Math.sqrt(ran) * 0.9)}H${CX - 0.25}Z` // the stream
  if (ran > 0.01) {
    const h = SAND.pileFull * Math.sqrt(ran), hw = SAND.pileHalf * Math.sqrt(ran) + 0.6
    d += `M${f(CX - hw)} ${BOT.y - 0.4}Q${CX} ${f(BOT.y - 0.4 - h * 1.6)} ${f(CX + hw)} ${BOT.y - 0.4}Z`
  }
  return d
}

function loading(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { ran: M(), turn: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, running: false }
    const sand = [...root.querySelectorAll<SVGPathElement>('.fr-m-sand')]
    const all = partsOf(root, '.fr-glass, .fr-back') // the sand is inside the glass's group: it turns with it
    const glass = glassOf(root)
    const paint = () => {
      const d = sandAt(v.ran.get())
      for (const e of sand) e.setAttribute('d', d)
      for (const el of all) el.style.transform = `translate(${CX}px,${MID}px) rotate(${f(v.turn.get())}deg) translate(${-CX}px,${-MID}px)`
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // turned right over: the sand that was below is above now; the hourglass stands as it began
    v.turn.on('animationComplete', () => { if (Math.abs(v.turn.get() - 180) < 1) { v.turn.jump(0); v.ran.jump(0) } })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // done stays done
    if (!st.running) go(v.ran, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; if (o.now) { v.ran.jump(0); return } go(v.turn, 180, OPEN, 0.25, o); return } // unselect: turned over, ready again
    if (st.running) return
    go(v.ran, TRICKLE, OPEN, 0, o) // the first grains trickle through
    return
  }
  if (to === 'press') { go(v.depth, -0.05, PRESS, 0, o); return }
  if (to === 'on') {
    if (st.on) return // the release of a press on the finished glass
    st.on = true
    if (o.now) { v.ran.jump(1); return }
    st.running = true
    animate(v.ran, 1, { duration: ((RUN_MS / 1000) * (1 - v.ran.get())) * o.slow, ease: 'linear' }).then(() => {
      st.running = false
      if (st.on) knock(v.depth, -0.06, 0, PRESS, 0.4, opts) // the last of it settles
    })
  }
}

const LOADING: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: loading,
}

// a glass hourglass in its dark stand, its sand in the top
export const icon: Icon = {
  drawing: {
    back: [STAND_PATH],
    glass: GLASS,
    marks: [{ d: sandAt(0), cls: 'sand' }],
  },
  act: LOADING,
}

void TIMING
