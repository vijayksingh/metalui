import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, TURN, glassOf, go, hand, knock, outlineOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * SEARCH · click = found it: a magnifying glass
 *
 *   rest     a magnifying glass, its glass lens the hero, resting over
 *            the corner of a dark page of words (pale bars) behind it
 *   hover    the invitation: the lens drifts up over the lines, looking;
 *            each word swells as the lens passes over it
 *   press    the lens is held still
 *
 *   click
 *    0–300ms  the lens comes back and settles on one word, a little past
 *             and back (a hand placing it)
 *     300ms   it locks: a ring draws round the word under it, found, and the glass takes the tap
 *
 *   selected  the lens over the found word, its ring
 *   unselect  the ring goes; the lens lifts and drifts
 *             on, looking again (the hover)
 *   leave     one quick slide home
 *   must not look like: a zoom control, a target, Vocabulary's speech
 *            bubble (no row of dots)
 *
 * One value is where the lens is (`x`); every word's size follows from
 * how close it is to the lens's middle, so the lens is what swells them. The
 * lock is the lens arriving (caught, not a timer).
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  drift: 'hover: hand on x, TURN (a slow look along the row)',
  settle: [0, 300], // ms: hand on x to the found word (OPEN, a little past and back)
  lock: 300, // ms: the lens arrives (caught): the ring grows (OPEN, bouncy), the glass's tap (knock)
}

/* the drawing (24 grid) */
const CARD = { x: 2.2, y: 2.2, w: 11.4, h: 11.4, r: 2.6 } // the dark page behind the lens, peeking out at the top left
const WORDS: [number, number, number][] = [ // the words on the page: [from x, to x, line y]
  [4.2, 7.4, 5.2], [8.4, 11.4, 5.2],
  [4.2, 6.4, 8], [7.4, 11.4, 8],
  [4.2, 9.6, 10.8],
]
const WORD_H = 1.3 // a word's height
const LENS_R = 7.2 // the glass lens: the hero, in front
const HANDLE = { len: 2.6, w: 2.6, gap: 0.1, angle: 45 } // the dark handle, off the lens's lower right
const REST = { x: 13.4, y: 13.2 } // the lens at rest, over the page's lower corner
const LOOK = { x: 10.4, y: 9.8 } // hover: it drifts up over the lines
const FOUND = 3 // the word it finds (the second line's longer one)
const MAG = 0.45 // a word right under the lens's middle is seen this much bigger
const RING = { pad: 1.1, w: 0.75 } // the ring round the found word
const GRIP = { stick: 0.1, tug: 0.15, over: 0.05, vary: 0.12 }
const SETTLE: typeof GRIP = { stick: 0.05, tug: 0.12, over: 0.08, vary: 0.1 } // placing it: a little past and back

const f = (n: number) => n.toFixed(3)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const lensAt = (x: number, y: number) => circle(+f(x), +f(y), LENS_R)
const handleAt = (x: number, y: number) => {
  const a = (HANDLE.angle * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a), wx = -uy, wy = ux
  const s = LENS_R + HANDLE.gap, e = s + HANDLE.len, h = HANDLE.w / 2
  const p = (u: number, w: number) => `${f(x + ux * u + wx * w)} ${f(y + uy * u + wy * w)}`
  return `M${p(s, -h)}L${p(e - h, -h)}Q${p(e, -h)} ${p(e, 0)}Q${p(e, h)} ${p(e - h, h)}L${p(s, h)}Z`
}
const mid = (i: number) => (WORDS[i][0] + WORDS[i][1]) / 2
/** a word, swollen about its middle by how close the lens's middle is */
const wordAt = (i: number, lensX: number, lensY: number) => {
  const [a, b, y] = WORDS[i], m = mid(i)
  const k = 1 + MAG * clamp(1 - Math.hypot(m - lensX, y - lensY) / LENS_R)
  const w = (b - a) * k, h = WORD_H * k
  return box(+f(m - w / 2), +f(y - h / 2), +f(w), +f(h), +f(h / 2))
}
/** the ring round the found word, drawn out to k */
const ringAt = (k: number) => {
  const [a, b, y] = WORDS[FOUND], m = mid(FOUND)
  const w = (b - a + RING.pad * 2) * k, h = (WORD_H + RING.pad * 2) * k
  return box(+f(m - w / 2), +f(y - h / 2), +f(Math.max(0.1, w)), +f(Math.max(0.1, h)), +f(Math.max(0.05, h / 2)))
}

function search(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { x: M(REST.x), y: M(REST.y), ring: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, settling: false }
    const outlineTo = outlineOf(root, lensAt(REST.x, REST.y))
    const handle = [...root.querySelectorAll<SVGPathElement>('.fr-m-handle')]
    const words = WORDS.map((_, i) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-word${i} path`)])
    const ringG = root.querySelector<SVGGElement>('.fr-m-ring')
    const glass = glassOf(root)
    const paint = () => {
      const x = v.x.get(), y = v.y.get()
      outlineTo(lensAt(x, y))
      for (const e of handle) e.setAttribute('d', handleAt(x, y))
      const k = Math.max(0, v.ring.get())
      words.forEach((els, i) => { for (const e of els) e.setAttribute('d', wordAt(i, x, y)) })
      ringG?.setAttribute('opacity', f(clamp(k * 2)))
      ringG?.querySelector('path')?.setAttribute('d', ringAt(k))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the lens arrives on the word: it locks, the word is found
    v.x.on('animationComplete', () => {
      if (!st.settling) return
      st.settling = false
      go(v.ring, 1, OPEN, 0.4, opts)
      knock(v.depth, -0.1, 0, PRESS, 0.4, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // the found word stays found
    st.settling = false
    go(v.x, REST.x, HOME, 0, o); go(v.y, REST.y, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; st.settling = false; go(v.ring, 0, PRESS, 0, o) } // unselect: the ring goes, and it looks on
    if (st.settling) return
    hand(v.x, LOOK.x, TURN, o, GRIP); hand(v.y, LOOK.y, TURN, o, GRIP) // drifting up over the lines, looking
    return
  }
  if (to === 'press') { v.x.stop(); v.y.stop(); go(v.depth, -0.06, PRESS, 0, o); return } // held still
  if (to === 'on') {
    if (st.on) return // the release of a press on the found word
    st.on = true
    if (o.now) { v.x.jump(mid(FOUND)); v.y.jump(WORDS[FOUND][2]); v.ring.jump(1); return }
    st.settling = true
    hand(v.x, mid(FOUND), OPEN, o, SETTLE); hand(v.y, WORDS[FOUND][2], OPEN, o, SETTLE) // placed on it, a little past and back
  }
}

const SEARCH: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: search,
}

// a magnifying glass over two lines of words on a dark card
export const icon: Icon = {
  drawing: {
    back: [box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r)],
    glass: lensAt(REST.x, REST.y),
    marks: [
      ...WORDS.map((_, i) => ({ d: wordAt(i, REST.x, REST.y), cls: `word${i}`, free: true, light: true })),
      { d: ringAt(1), w: RING.w, cls: 'ring', free: true, light: true, hidden: true },
      { d: handleAt(REST.x, REST.y), cls: 'handle', free: true },
    ],
  },
  act: SEARCH,
}

void TIMING
