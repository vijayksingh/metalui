import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, knock, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * RENDERING AND PIXELS · click = the last stitch, and the heart is whole
 *
 *   object   the glass cloth of an embroidery hoop, its dark hoop ring
 *            behind, a heart cross-stitched in ink squares, one missing; a
 *            pale needle above the gap
 *   driver   the needle, only. Its going through is what puts the last
 *            square in; the heart being whole is what makes it beat. Without
 *            the beat it would be a square appearing (the look-alike to
 *            avoid: a pixel-art editor)
 *
 * rest     the hoop, the heart with its gap, the needle above
 * hover    the needle comes down over the empty square
 * press    the needle pushes in: the cloth dimples and sharpens
 *
 * click
 *    0ms   the needle goes through, then a hand pulls it away, trailing
 *          its thread
 *  stitch  the last square fills in, growing from its centre
 *  beat    because it is whole, the heart beats once: it swells and
 *          settles, and the hoop gives
 *
 * selected  the whole heart, the needle parked at the edge
 * press on selected  the heart beats once more
 * unselect (lands on hover)  the last stitch is unpicked, the needle
 *          comes back over the gap
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  needle: OPEN, // the needle coming down, or pulled away (by hand: hand() runs it 1.6 times longer)
  stitch: PRESS, // the last square filling in
  beat: OPEN, // the heart's beat (with a bounce)
}
const GRIP = { stick: 0.2, tug: 0.15, over: 0.03 } // thread through cloth: a catch, then it pulls through

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const CLOTH = { cx: 11.4, cy: 12.6, r: 8.8 } // the glass cloth in the hoop
const HOOP = { cx: 12.6, cy: 11.4, r: 9.6, clasp: box(10.8, 0.8, 3.6, 2.4, 0.8) } // the dark hoop ring behind, offset up and right, its clasp at the top
const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'] // the stitched heart
const STITCH = { size: 1.6, square: 1.4, r: 0.2, x: 5.9, y: 7.9, last: [5, 1] as P } // each stitch: its pitch and size; where the heart starts; the missing one (column, row)
const NEEDLE = { len: 5.2, w: 0.75, dir: [0.7, -0.71] as P, above: 2.4, near: 0.6, park: [18.2, 5.6] as P } // the pale needle: its length, leaning up and right; how far above the gap it waits, how near on hover; where it parks
const BEAT = 0.12 // how much the heart swells when it beats
const GIVE = -0.06 // the hoop's give as it beats
const PRESS_DEPTH = -0.1

const at = (i: number, j: number): P => [f(STITCH.x + i * STITCH.size), f(STITCH.y + j * STITCH.size)]
const heartD = () => {
  let d = ''
  HEART.forEach((row, j) => [...row].forEach((c, i) => {
    if (c === 'X' && !(i === STITCH.last[0] && j === STITCH.last[1])) d += box(...at(i, j), STITCH.square, STITCH.square, STITCH.r)
  }))
  return d
}
const GAP: P = (() => { const [x, y] = at(...STITCH.last); return [f(x + STITCH.square / 2), f(y + STITCH.square / 2)] })()
const CENTRE: P = [f(STITCH.x + (7 * STITCH.size - (STITCH.size - STITCH.square)) / 2), f(STITCH.y + (6 * STITCH.size - (STITCH.size - STITCH.square)) / 2)]
const lastD = (k: number) => { const s = Math.max(0.01, k) * STITCH.square; return box(f(GAP[0] - s / 2), f(GAP[1] - s / 2), f(s), f(s), STITCH.r) }
/** the needle's tip: above the gap, down to it, through, and away to its park */
const tipAt = (reach: number, away: number): P => {
  const [dx, dy] = NEEDLE.dir, from: P = [GAP[0] + dx * NEEDLE.above * (1 - reach), GAP[1] + dy * NEEDLE.above * (1 - reach)]
  return [f(from[0] + (NEEDLE.park[0] - from[0]) * away), f(from[1] + (NEEDLE.park[1] - from[1]) * away)]
}
const needleD = ([x, y]: P) => `M${x} ${y}L${f(x + NEEDLE.dir[0] * NEEDLE.len)} ${f(y + NEEDLE.dir[1] * NEEDLE.len)}`
const threadD = ([x, y]: P) => `M${GAP[0]} ${GAP[1]}Q${f((GAP[0] + x) / 2 + 1)} ${f((GAP[1] + y) / 2 + 1.4)} ${x} ${y}`
/** the reach a rest pose stands at: above the gap */
const REACH = { rest: 0, hover: 1 - NEEDLE.near / NEEDLE.above, press: 1 }

function rendering(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { reach: M(), away: M(), stitch: M(), beat: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false }
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const heart = paths('heart'), last = paths('last'), needle = paths('needle'), thread = paths('thread')
    const lastG = root.querySelector<SVGGElement>('.fr-m-last'), threadG = root.querySelector<SVGGElement>('.fr-m-thread')
    const glass = glassOf(root)
    const paint = () => {
      const tip = tipAt(v.reach.get(), v.away.get()), k = v.stitch.get(), a = v.away.get()
      for (const p of needle) p.setAttribute('d', needleD(tip))
      for (const p of thread) p.setAttribute('d', threadD(tip))
      if (threadG) threadG.setAttribute('opacity', String(f(Math.max(0, Math.min(1, a * 4) * (1 - a)))))
      for (const p of last) p.setAttribute('d', lastD(k))
      if (lastG) lastG.setAttribute('opacity', k > 0.02 ? '1' : '0')
      const b = `translate(${CENTRE[0]} ${CENTRE[1]}) scale(${f(1 + v.beat.get())}) translate(${-CENTRE[0]} ${-CENTRE[1]})`
      for (const p of [...heart, ...last]) p.setAttribute('transform', b)
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the needle is drawn away: the stitch fills in; whole, the heart beats
    v.away.on('change', (a) => {
      if (!st.on || a < 0.2 || v.stitch.get() > 0) return
      go(v.stitch, 1, TIMING.stitch, 0, opts)
      const done = v.stitch.on('animationComplete', () => { done(); if (st.on) { knock(v.beat, BEAT, 0, TIMING.beat, 0.5, opts); knock(v.depth, GIVE, 0, TIMING.beat, 0.5, opts) } })
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  if (home(to)) {
    st.on = false
    for (const x of Object.values(v)) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the last stitch is unpicked, the needle comes back over the gap
      st.on = false
      go(v.stitch, 0, PRESS, 0, opts)
      go(v.away, 0, TIMING.needle, 0.2, opts); go(v.reach, REACH.hover, TIMING.needle, 0.2, opts)
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: the needle stays in
    go(v.reach, REACH.hover, TIMING.needle, 0.3, opts)
  }
  if (to === 'press') {
    if (st.on) { knock(v.beat, BEAT, 0, TIMING.beat, 0.5, opts); return } // the heart beats again
    go(v.reach, REACH.press, PRESS, 0, opts); go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.reach.jump(1); v.away.jump(1); v.stitch.jump(1); return }
    v.reach.jump(REACH.press)
    hand(v.away, 1, TIMING.needle, opts, GRIP) // pulled through and away, trailing the thread
  }
}

const RENDERING: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: rendering,
}

export const icon: Icon = {
  drawing: {
    back: [circle(HOOP.cx, HOOP.cy, HOOP.r) + HOOP.clasp],
    glass: circle(CLOTH.cx, CLOTH.cy, CLOTH.r),
    marks: [
      { d: heartD(), cls: 'heart' },
      { d: lastD(1), cls: 'last', hidden: true },
      { d: threadD(tipAt(0, 0)), w: 0.3, cls: 'thread', light: true, free: true, hidden: true },
      { d: needleD(tipAt(0, 0)), w: NEEDLE.w, cls: 'needle', light: true, free: true },
    ],
  },
  act: RENDERING,
}
