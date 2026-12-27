import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, partsOf, rigOf, M, home } from '../kit'
import { springOf } from '../time'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * VOCABULARY · click = "what's it called when…" gets its word
 *
 *   rest     a glass speech bubble with three dots ("…") over a small
 *            dark bubble behind it: someone about to say something
 *   hover    the invitation, a word on the tip of the tongue: the dots
 *            drift toward each other, as if about to join, and the
 *            bubble swells a little, a breath taken before speaking
 *   press    the bubble gives under the finger
 *
 *   click
 *      0ms   the dots bounce in a wave, one after another
 *   ~300ms   on the frame the third dot lands, the three slide together
 *            and stretch into one bold word: the motion becomes its name
 *   +60ms    a thinner line, its definition, draws in under it
 *
 *   selected  the bubble holds its word
 *   unselect  the definition goes, the word splits back into three dots
 *   leave     one quick slide home
 *   must not look like: a chat app's notification, a loading spinner
 *
 * A dot is a round-capped stroke of no length; the word is the same
 * three strokes grown until they meet, so the dots never swap for a
 * word, they become it. The wave is one value (`wave`, 0 → 1): each
 * dot hops over its own stretch of it. Its end is what sets off the
 * merge (`merge`), so the word arrives because the last dot landed.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  wave: [0, 300], // ms: three hops, each overlapping the next
  merge: 300, // ms: the third dot lands (caught there, not a timer): the dots run together into the word (OPEN, a little bounce)
  define: 360, // ms: the definition draws in, one beat (STAGGER) after the merge starts
}

/* the drawing (24 grid) */
const BUBBLE = { x: 2.4, y: 4.2, w: 15.6, h: 11.2, r: 4 } // the glass bubble; its tail at the bottom left
const BEHIND = { x: 10.8, y: 2.2, w: 11, h: 8.8, r: 3.4 } // the dark bubble behind; its tail at the bottom right
const CX = BUBBLE.x + BUBBLE.w / 2, CY = BUBBLE.y + BUBBLE.h / 2
const DOT = 2.5 // a dot's width: the stroke of a word
const DOTS_Y = CY + 0.1
const DOTS = [CX - 3.9, CX, CX + 3.9] // the three dots
const WORD = { x: CX - 4.6, y: CY - 1.5, len: 9.2 } // the word's line, a little above the middle to make room for its definition
const DEF = { x: CX - 4.6, y: CY + 2.2, len: 10.4, w: 1.2 } // the definition: thinner, longer

const HOP = 2 // how high a dot hops on the click
const GATHER = 0.28 // hover: the outer dots drift this share of the way in toward the middle one
const BREATH = 1.04 // hover: the bubble swells, a breath before speaking
const SPAN = 0.5 // one dot's hop is this share of the wave; the three start a third of the rest apart
const WAVE_MS = 300 // the click's wave
const PRESSED = 0.96

const f = (n: number) => n.toFixed(3)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))

/** a speech bubble: a rounded box with a tail at its bottom, at `tail` (its foot's left x, its foot's right x, its tip) */
const bubble = ({ x, y, w, h, r }: typeof BUBBLE, tail: [number, number, { x: number; y: number }]) => {
  const [a, b, t] = tail, bot = y + h
  const lo = Math.min(a, b), hi = Math.max(a, b)
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${bot - r}A${r} ${r} 0 0 1 ${x + w - r} ${bot}H${hi}L${t.x} ${t.y}L${lo} ${bot}H${x + r}A${r} ${r} 0 0 1 ${x} ${bot - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
}
const GLASS = bubble(BUBBLE, [BUBBLE.x + 3.4, BUBBLE.x + 6.6, { x: BUBBLE.x + 1.6, y: BUBBLE.y + BUBBLE.h + 3 }])
const BACK = bubble(BEHIND, [BEHIND.x + BEHIND.w - 6, BEHIND.x + BEHIND.w - 3, { x: BEHIND.x + BEHIND.w - 1.4, y: BEHIND.y + BEHIND.h + 2.6 }])

/** dot i at merge m (0 dots, 1 the word), drawn in by g (the hover's gathering), lifted by `up`: a round-capped stroke from x0 to x1 */
const dotAt = (i: number, m: number, up: number, g = 0) => {
  const third = WORD.len / 3
  const at = DOTS[i] + (CX - DOTS[i]) * GATHER * g
  const x0 = at + (WORD.x + i * third - at) * m
  const x1 = at + (WORD.x + (i + 1) * third - at) * m
  const y = DOTS_Y + (WORD.y - DOTS_Y) * m - up
  return `M${f(x0)} ${f(y)}H${f(Math.max(x1, x0 + 0.001))}`
}
/** how far dot i is up at wave w */
const hopAt = (i: number, w: number) => {
  const start = (i * (1 - SPAN)) / 2
  const t = clamp((w - start) / SPAN)
  return Math.sin(Math.PI * t)
}

function vocabulary(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { wave: M(), amp: M(HOP), merge: M(), def: M(), gather: M(), press: M(1), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, waving: false }
    const dots = [0, 1, 2].map((i) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-dot${i}`)])
    const defGroup = root.querySelector<SVGGElement>('.fr-m-def')
    const defLine = defGroup?.querySelector('path')
    defLine?.setAttribute('pathLength', '1')
    if (defLine) defLine.style.strokeDasharray = '1'
    const card = partsOf(root, '.fr-glass')
    const glass = glassOf(root)
    const paint = () => {
      const w = v.wave.get(), m = v.merge.get(), a = v.amp.get()
      for (let i = 0; i < 3; i++) {
        const d = dotAt(i, m, hopAt(i, w) * a * (1 - clamp(m)), v.gather.get())
        for (const e of dots[i]) e.setAttribute('d', d)
      }
      const dv = clamp(v.def.get())
      defGroup?.setAttribute('opacity', f(clamp((dv - 0.04) / 0.08))) // a line of no length is still its round cap: a stray dot, so it shows once it has length
      if (defLine) defLine.style.strokeDashoffset = f(1 - dv)
      const p = v.press.get()
      for (const el of card) el.style.transform = `translate(${CX}px,${CY}px) scale(${p}) translate(${-CX}px,${-CY}px)`
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the third dot has landed: the dots run together into the word, and a beat later its definition draws in
    v.wave.on('change', (w) => {
      if (!st.waving || w < 1) return
      st.waving = false
      if (!st.on) return
      go(v.merge, 1, OPEN, 0.25, opts)
      const t = springOf(OPEN, 0)
      animate(v.def, 1, { ...t, visualDuration: t.visualDuration * opts.slow, delay: (STAGGER / 1000) * opts.slow })
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  /** one round of the typing wave, `ms` long, its hops `amp` high */
  const wave = (ms: number, amp: number) => {
    v.amp.jump(amp)
    v.wave.jump(0)
    st.waving = true
    animate(v.wave, 1, { duration: (ms / 1000) * o.slow, ease: 'linear' })
  }

  if (home(to)) {
    st.waving = false
    go(v.press, 1, HOME, 0, o); go(v.depth, 0, HOME, 0, o)
    go(v.gather, 0, HOME, 0, o)
    if (st.on) return // leaving the bubble keeps its word
    go(v.merge, 0, HOME, 0, o); go(v.def, 0, HOME, 0, o); v.wave.jump(0)
    return
  }
  if (to === 'hover') {
    go(v.press, BREATH, OPEN, 0.4, o); go(v.depth, 0, PRESS, 0.3, o)
    go(v.gather, 1, OPEN, 0.3, o) // on the tip of the tongue: the dots drift together, the bubble takes a breath
    if (st.on) {
      // unselect: the definition goes, the word splits back into three dots
      st.on = false
      go(v.def, 0, PRESS, 0, o)
      go(v.merge, 0, OPEN, 0.2, o)
      return
    }
    return
  }
  if (to === 'press') { go(v.press, PRESSED, PRESS, 0, o); go(v.depth, -0.12, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.press, 1, OPEN, 0.35, o); go(v.depth, 0, OPEN, 0.3, o)
    if (st.on) return // the release of a press on the bubble holding its word
    st.on = true
    if (o.now) { st.waving = false; v.wave.jump(0); v.merge.jump(1); v.def.jump(1); return }
    wave(WAVE_MS, HOP)
  }
}

const VOCABULARY: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: vocabulary,
}

// a speech bubble with "…", a dark bubble behind it
export const icon: Icon = {
  drawing: {
    back: [BACK],
    glass: GLASS,
    marks: [
      ...[0, 1, 2].map((i) => ({ d: dotAt(i, 0, 0), w: DOT, cls: `dot${i}` })),
      { d: `M${DEF.x} ${DEF.y}H${DEF.x + DEF.len}`, w: DEF.w, cls: 'def', hidden: true },
    ],
  },
  act: VOCABULARY,
}

void TIMING
