import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, partsOf, go, knock, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * TYPE · click = loose letters become set type
 *
 * Type is letters set on a line; the payoff is the snap onto the
 * baseline. One driver per letter, its height off the line; each
 * landing is a contact (aimed past the baseline, caught at it, the
 * impact speed sets the knock), and the second landing is what pulls
 * the pair together into a set word.
 *
 * rest     "Aa" sitting on a baseline on a glass specimen card, the next
 *          page dark behind it, up-right, with pale ruled lines: reads as
 *          a type specimen (glass over dark)
 * hover    the letters lift off the baseline and loosen apart (tracking
 *          widens), like type picked up
 * press    they hold; the baseline tenses
 *
 * click
 *    0ms   "A" drops onto the baseline and lands: the line takes the
 *          knock
 *   50ms   "a" lands a beat after it (stagger: it is let go once the A
 *          is halfway down), knocking the line again
 *  120ms   caused by that second landing, the tracking closes up: the
 *          pair pulls together into a set word and settles
 *
 * selected  set: the pair tight on the baseline, a little bolder
 *           (stroke width up, not a filter)
 * press while selected  the glass gives; the set word holds
 * unselect  they loosen back to the rest spacing
 * leave     one quick slide home
 * must not  a typewriter cursor; letters flying in from off-screen
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  landA: 0, // ms: the A meets the baseline (where its drop's spring puts it; caught by the line, not a timer)
  landa: 50, // ms: the a lands a beat later (released by the A's fall, not a timer)
  set: 120, // ms: the tracking closes, started by the a's landing
}

/* the specimen (24 grid) */
const CARD = { x: 2.5, y: 4.5, w: 17, h: 16, r: 3 } // the glass: a specimen card
const PAGE = { x: 8, y: 2, w: 14, h: 14, r: 3 } // the specimen's next page, behind and up-right: about half the card lies over it, and it peeks out above and to the right as Play's and Copy's backs do (a band out one side read as a battery; out both, as ears)
const RULES = [3.3, 6.4] // pale ruled lines cut through the page: one where it peeks out above the card, one seen blurred through the glass
const RULE = { from: 10.5, to: 19.5, h: 0.7 } // their ends and thickness
/** a rounded bar wound the opposite way to box(), so it is cut out of the page (a hole) */
const slot = (x1: number, x2: number, y: number, h: number) => { const r = h / 2; return `M${x1 + r} ${y - r}a${r} ${r} 0 0 0 0 ${h}H${x2 - r}a${r} ${r} 0 0 0 0 ${-h}Z` }
const BASE_Y = 18.1 // the baseline's centre line; its top (where the letters stand) is BASE_Y - BASE_W / 2
const BASE_W = 1 // the baseline's weight
const BASE = { from: 3.8, to: 18.2, n: 72 } // its ends and how many segments it is rebuilt from

/* the letters: round-capped strokes, standing on the baseline's top */
const W = 1.6 // their weight at rest
const BOLD = 2.3 // set: bolder, enough to tell the set word from the loose pair at a glance
const FOOT = BASE_Y - BASE_W / 2 - W / 2 // the stroke ends' centre line, so the round caps touch the baseline
const A = { x: 7.35, half: 2.9, apex: 7.9, bar: 13.4 } // the capital: two legs to an apex, and a bar
const BOWL = { x: 15.35, r: 2.2 } // the single-storey a: a bowl and a stem on its right
const BOWL_Y = FOOT - BOWL.r // the bowl sits on the baseline too
const BAR = A.half * ((A.bar - A.apex) / (FOOT - A.apex)) - 0.35 // the bar's half-length, kept inside the legs so its caps do not poke out
const A_PATH = `M${A.x - A.half} ${FOOT}L${A.x} ${A.apex}L${A.x + A.half} ${FOOT}M${A.x - BAR} ${A.bar}H${A.x + BAR}`
const a_PATH = `${circle(BOWL.x, BOWL_Y, BOWL.r)}M${BOWL.x + BOWL.r} ${BOWL_Y - BOWL.r}V${FOOT}`

/* the moves (tracking: how much the gap between the letters opens; each letter moves half of it) */
const LIFT = 1.6 // hover: picked up off the line
const LOOSE = 1.4 // hover: the tracking widens (each letter 0.7 out, still inside the card)
const SET = -0.45 // set: the tracking closes past rest; with the bolder strokes the pair is tight but never merged
const TENSE = { thin: 0.3, pull: 0.6 } // press: the baseline is pulled taut, thinner by this share and drawn in this far at each end (a dip read as a squiggly spell-check underline)
const DROP_PAST = 1.6 // each drop is aimed this far through the line, so it arrives moving and the line stops it
const RELEASE = 0.5 // the a is let go once the A has fallen this far through its lift: the stagger is caused, one beat
const DIP_PER_SPEED = 0.05 // the line's dip per grid unit a second a letter lands at
const DIP_MAX = 1.2 // the line bends a good half-stroke past its weight: the landing is the moment
const DIP_WIDTH = 2 // how wide the dip spreads along the line
const SQUASH_PER_SPEED = 0.008 // the letter's squash on landing
const SQUASH_MAX = 0.14
const JOLT = 0.35 // the card knocked down by a landing at full dip
const LIFTED = 0.1 // hover: the glass stands off a little as the letters lift
const PRESSED = -0.15 // press: the glass sinks
const GIVE = -0.3 // press while set: the glass gives

const bump = (d: number) => Math.exp(-((d / DIP_WIDTH) ** 2))

function type_(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { A: M(), a: M(), track: M(), dipA: M(), dipa: M(), tense: M(), sqA: M(), sqa: M(), weight: M(), jolt: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { fallingA: false, fallinga: false, waiting: false, set: false, pressed: false }
    const capital = partsOf(root, '.fr-m-cap'), small = partsOf(root, '.fr-m-small'), card = partsOf(root, '.fr-glass')
    const line = root.querySelector<SVGPathElement>('.fr-m-base')
    const glass = glassOf(root)
    const xs = () => ({ A: A.x - v.track.get() / 2, a: BOWL.x + v.track.get() / 2 })
    const dipAt = (x: number) => {
      const p = xs()
      return v.dipA.get() * bump(x - p.A) + v.dipa.get() * bump(x - p.a)
    }
    const paint = () => {
      const p = xs(), w = W + (BOLD - W) * v.weight.get(), up = (w - W) / 2
      const pts: string[] = []
      const t = v.tense.get(), from = BASE.from + TENSE.pull * t, to = BASE.to - TENSE.pull * t
      for (let x = from; x <= to + 1e-6; x += (to - from) / BASE.n) pts.push(`${x.toFixed(2)} ${(BASE_Y + dipAt(x)).toFixed(3)}`)
      line?.setAttribute('d', 'M' + pts.join('L'))
      line?.setAttribute('stroke-width', String(BASE_W * (1 - TENSE.thin * t)))
      // each letter stands on the line where it is (riding its dip), squashed about its foot by a landing
      const place = (els: SVGElement[], x0: number, x: number, h: number, s: number) => {
        const y = -h + dipAt(x) - up, fy = FOOT + W / 2
        for (const el of els) {
          el.style.transform = `translate(${x - x0}px,${y}px) translate(${x0}px,${fy}px) scale(${1 + s * 0.5},${1 - s}) translate(${-x0}px,${-fy}px)`
          el.setAttribute('stroke-width', String(w))
        }
      }
      place(capital, A.x, p.A, v.A.get(), v.sqA.get())
      place(small, BOWL.x, p.a, v.a.get(), v.sqa.get())
      for (const el of card) el.style.transform = `translate(0px,${v.jolt.get()}px)`
      glass(v.depth.get() - v.jolt.get() * 0.4)
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // a landing: the line catches the letter; how fast it hit sets the dip, the squash and the card's knock
    const land = (h: typeof v.A, dip: typeof v.A, sq: typeof v.A) => {
      const speed = Math.abs(h.getVelocity()) * opts.slow
      h.jump(0)
      const d = Math.min(DIP_MAX, speed * DIP_PER_SPEED)
      knock(dip, d, 0, PRESS, 0.5, opts)
      knock(sq, Math.min(SQUASH_MAX, speed * SQUASH_PER_SPEED), 0, PRESS, 0.5, opts)
      knock(v.jolt, JOLT * (d / DIP_MAX), 0, PRESS, 0.4, opts)
      go(v.tense, 0, PRESS, 0.5, opts) // the landing slackens the taut line
    }
    const dropa = () => { st.waiting = false; st.fallinga = true; go(v.a, -DROP_PAST, OPEN, 0, opts) }
    v.A.on('change', (h) => {
      if (st.waiting && h < LIFT * (1 - RELEASE)) dropa() // the A's fall lets the a go
      if (!st.fallingA || h > 0) return
      st.fallingA = false
      land(v.A, v.dipA, v.sqA)
    })
    v.a.on('change', (h) => {
      if (!st.fallinga || h > 0) return
      st.fallinga = false
      land(v.a, v.dipa, v.sqa)
      // the second landing sets the word: the tracking closes up and the strokes thicken
      st.set = true
      go(v.track, SET, OPEN, 0.35, opts)
      go(v.weight, 1, OPEN, 0, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const stop = () => { st.fallingA = st.fallinga = st.waiting = false }
  const loosen = (t = OPEN) => {
    // back to rest spacing and weight, on the line
    stop(); st.set = false
    go(v.A, 0, t, 0, o); go(v.a, 0, t, 0, o); go(v.track, 0, t, 0, o); go(v.weight, 0, t, 0, o); go(v.tense, 0, t, 0, o); go(v.depth, 0, t, 0, o)
  }
  const wasPressed = st.pressed
  st.pressed = to === 'press'
  if (home(to)) { loosen(HOME); return }
  if (to === 'hover') {
    if (st.set) { loosen(); return } // unselect
    if (wasPressed) return // the hover between a press and the click: hold for the drop
    stop()
    go(v.A, LIFT, OPEN, 0.3, o); go(v.a, LIFT, OPEN, 0.3, o); go(v.track, LOOSE, OPEN, 0.3, o)
    go(v.tense, 0, PRESS, 0, o); go(v.depth, LIFTED, OPEN, 0.3, o)
  }
  if (to === 'press') {
    if (st.set) { go(v.depth, GIVE, PRESS, 0, o); return } // the glass gives; the set word holds
    go(v.tense, 1, PRESS, 0, o); go(v.depth, PRESSED, PRESS, 0, o)
  }
  if (to === 'on') {
    go(v.depth, 0, OPEN, 0.3, o)
    if (st.set || st.fallingA || st.fallinga || st.waiting) return // already set (or setting)
    if (o.now) { st.set = true; v.A.jump(0); v.a.jump(0); v.track.jump(SET); v.weight.jump(1); v.tense.jump(0); return }
    st.fallingA = true
    st.waiting = true
    go(v.A, -DROP_PAST, OPEN, 0, o)
  }
}

const TYPE: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: type_,
}

// a type specimen: "Aa" on a baseline on a glass card, the next ruled page dark behind
export const icon: Icon = {
  drawing: {
    back: [box(PAGE.x, PAGE.y, PAGE.w, PAGE.h, PAGE.r) + RULES.map((y) => slot(RULE.from, RULE.to, y, RULE.h)).join('')],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      { d: `M${BASE.from} ${BASE_Y}H${BASE.to}`, w: BASE_W, cls: 'base' },
      { d: A_PATH, w: W, cls: 'cap' },
      { d: a_PATH, w: W, cls: 'small' },
    ],
  },
  act: TYPE,
}

void TIMING
