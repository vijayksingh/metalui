import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import { tweenOf } from '../time'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * RHYTHM · click = the sticks beat a pattern
 *
 *   object   a glass drum with its ink skin edge, on a dark stand, two dark
 *            sticks resting on its skin
 *   driver   the sticks, only. Each strike is what dips the drum and sends
 *            a pale ring out on that side; the gaps between strikes, long and
 *            short, are the rhythm. Without the pattern it would be a drum
 *            being hit (the look-alike to avoid: Sound's bouncing ball)
 *
 * rest     the drum on its stand, the sticks resting on it
 * hover    the right stick lifts, ready
 * press    the glass sharpens
 *
 * click
 *    0ms   the sticks beat a pattern, left and right: long, short, short,
 *          long
 *  beat    each strike dips the drum and a ring pulses out on its side
 *  end     the sticks come to rest on the skin
 *
 * selected  still; the last ring held faintly
 * press on selected  one more beat
 * unselect (lands on hover)  the ring fades; the right stick lifts again
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  lift: OPEN, // hover: a stick lifting, or settling
  strike: PRESS, // a strike: the stick up and down, quick
  ring: OPEN, // a ring pulsing out and fading
  give: OPEN, // the drum giving under a strike
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const DRUM = { x: 3.6, top: 9.4, w: 16.8, h: 9.4, rim: 1.8 } // the glass drum: its body, and the depth of its top's ellipse
const STAND = box(5.6, 15.6, 12.8, 6.4, 1.2) + box(3.4, 20.4, 17.2, 1.6, 0.8) // the dark stand: its cradle behind the drum's foot and its feet
const STICKS: { butt: P; tip: P }[] = [{ butt: [2.6, 2.2], tip: [10.6, 9.6] }, { butt: [21.4, 2.2], tip: [13.4, 9.6] }] // the sticks, left and right, resting on the skin
const STICK = { w: 1.1, ball: 0.8 }
const RAISE = 26 // how far a stick lifts, in degrees, before it strikes
const BEATS = [0, 1, 1.5, 2, 3] // the strikes, in beats: long, short, short, long
const BEAT = STAGGER * 3 // one beat
const GIVE = 0.5 // how far the drum dips under a strike
const RING = { gap: 1, out: 1.6, w: 0.6, held: 0.35 } // the rings by each side, in ink (pale, they vanished on the pale ground): their gap from the drum, how far they travel, and how faint the last is held
const PRESS_DEPTH = -0.1

const drumD = (dy: number) => {
  const { x, top, w, h, rim } = DRUM, y = top + dy, rx = w / 2
  return `M${x} ${f(y)}A${rx} ${rim} 0 0 1 ${x + w} ${f(y)}V${f(y + h)}A${rx} ${rim} 0 0 1 ${x} ${f(y + h)}Z`
}
const skinD = (dy: number) => { const { x, top, w, rim } = DRUM, y = f(top + dy); return `M${x + 0.6} ${y}A${w / 2 - 0.6} ${rim - 0.4} 0 0 0 ${x + w - 0.6} ${y}` }
/** a stick lifted by deg about its butt */
const stickD = (i: number, deg: number) => {
  const { butt, tip } = STICKS[i], s = i === 0 ? -1 : 1, t = (deg * s * Math.PI) / 180
  const tx = butt[0] + (tip[0] - butt[0]) * Math.cos(t) - (tip[1] - butt[1]) * Math.sin(t), ty = butt[1] + (tip[0] - butt[0]) * Math.sin(t) + (tip[1] - butt[1]) * Math.cos(t)
  const l = Math.hypot(tx - butt[0], ty - butt[1]), nx = (-(ty - butt[1]) / l) * (STICK.w / 2), ny = ((tx - butt[0]) / l) * (STICK.w / 2)
  return `M${f(butt[0] + nx)} ${f(butt[1] + ny)}L${f(tx + nx * 0.6)} ${f(ty + ny * 0.6)}L${f(tx - nx * 0.6)} ${f(ty - ny * 0.6)}L${f(butt[0] - nx)} ${f(butt[1] - ny)}Z` +
    `M${f(tx - STICK.ball)} ${f(ty)}a${STICK.ball} ${STICK.ball} 0 1 1 ${STICK.ball * 2} 0a${STICK.ball} ${STICK.ball} 0 1 1 ${-STICK.ball * 2} 0z`
}
/** the ring by side i, k of the way out */
const ringD = (i: number, k: number) => {
  const s = i === 0 ? -1 : 1, x = (i === 0 ? DRUM.x : DRUM.x + DRUM.w) + s * (RING.gap + RING.out * k), y = DRUM.top + DRUM.h / 2, h = 3 + 1.4 * k
  return `M${f(x)} ${f(y - h)}Q${f(x + s * 1.4)} ${f(y)} ${f(x)} ${f(y + h)}`
}

function rhythm(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { stick: [M(), M()], ring: [M(), M()], fade: [M(), M()], dip: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timers: [] as number[], last: 1 }
    const outline = outlineOf(root, drumD(0))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const skin = paths('skin'), rings = [0, 1].map((i) => paths(`ring${i}`))
    const ringG = [0, 1].map((i) => root.querySelector<SVGGElement>(`.fr-m-ring${i}`))
    const sticks = [0, 1].map((i) => [...root.querySelectorAll<SVGPathElement>(`.fr-b-stick${i}`)])
    const stand = root.querySelectorAll<SVGPathElement>('.fr-b-stand')
    const glass = glassOf(root)
    const paint = () => {
      const dy = v.dip.get()
      outline(drumD(dy))
      for (const p of skin) p.setAttribute('d', skinD(dy))
      for (const p of stand) p.setAttribute('transform', `translate(0 ${f(dy * 0.3)})`)
      ;[0, 1].forEach((i) => {
        for (const p of sticks[i]) p.setAttribute('d', stickD(i, v.stick[i].get()))
        for (const p of rings[i]) p.setAttribute('d', ringD(i, v.ring[i].get()))
        ringG[i]?.setAttribute('opacity', String(f(v.fade[i].get())))
      })
      glass(v.depth.get())
    }
    for (const x of [...v.stick, ...v.ring, ...v.fade, v.dip, v.depth]) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const later = (ms: number, fn: () => void) => st.timers.push(window.setTimeout(fn, ms * opts.slow))
  const stop = () => { st.timers.forEach(clearTimeout); st.timers = [] }
  const { duration } = tweenOf(TIMING.strike)
  /** stick i strikes: up and down; on the hit the drum dips and its ring pulses out */
  const strike = (i: number, hold = 0) => {
    st.last = i
    animate(v.stick[i], [v.stick[i].get(), RAISE, 0], { duration: duration * 2 * opts.slow, times: [0, 0.45, 1], ease: ['easeOut', 'easeIn'] }).then(() => {
      knock(v.dip, GIVE, 0, TIMING.give, 0.5, opts)
      v.ring[i].jump(0); v.fade[i].jump(1)
      go(v.ring[i], 1, TIMING.ring, 0, opts); go(v.fade[i], hold, TIMING.ring, 0, opts)
    })
  }
  if (home(to)) {
    stop(); st.on = false
    for (const x of [...v.stick, ...v.ring, ...v.fade, v.dip, v.depth]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { stop(); st.on = false; v.fade.forEach((x) => go(x, 0, TIMING.ring, 0, opts)); go(v.stick[1], RAISE * 0.5, TIMING.lift, 0.3, opts); return } // unselect: the ring fades, the right stick lifts
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    go(v.stick[1], RAISE * 0.5, TIMING.lift, 0.4, opts)
  }
  if (to === 'press') {
    if (st.on) { strike(1 - st.last, RING.held); return } // one more beat
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.stick.forEach((x) => x.jump(0)); v.ring[0].jump(1); v.fade[0].jump(RING.held); return }
    BEATS.forEach((b, n) => later(b * BEAT, () => { if (st.on) strike(n % 2 ? 1 : 0, n === BEATS.length - 1 ? RING.held : 0) })) // long, short, short, long
  }
}

const RHYTHM: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: rhythm,
}

export const icon: Icon = {
  drawing: {
    back: [{ d: STAND, cls: 'stand' }, { d: stickD(0, 0), cls: 'stick0' }, { d: stickD(1, 0), cls: 'stick1' }],
    glass: drumD(0),
    marks: [
      { d: skinD(0), w: 0.6, cls: 'skin' },
      { d: ringD(0, 0), w: RING.w, cls: 'ring0', free: true, hidden: true },
      { d: ringD(1, 0), w: RING.w, cls: 'ring1', free: true, hidden: true },
    ],
  },
  act: RHYTHM,
}
