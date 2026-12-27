import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, knock, partsOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * STEP · click = on to the next stop: a metro line
 *
 *   rest     a glass map card over a dark one; on it an ink line with
 *            three stations (rings) and a small ink train at the first,
 *            its doors open
 *   hover    the invitation: the train's doors close, and the next
 *            station's ring glows, waiting
 *   press    the train sinks a hair on its springs
 *
 *   click
 *      0ms   the train pulls away, leaning back as it takes off
 *  0–340ms   it runs to the next station, braking into it
 *    340ms   it stops: it rocks forward and back on its springs, the
 *            station's dot fills under it, its doors open
 *
 *   selected  at station two, its dot filled, doors open
 *   press while selected  the train sinks a hair
 *   unselect  doors close, the dot empties, the train runs back
 *   leave     one quick slide home
 *   must not look like: a slider, a progress bar, a timeline scrubber
 *
 * One value runs the train (`at`, 0 at the first station, 1 at the
 * next), on an ease that leaves slow and brakes slow, as a train does.
 * Its lean is its own value, kicked back as it leaves and knocked
 * forward as it stops: the stop is what fills the station.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  depart: 0, // ms: the train goes (at: RUN_MS on a train's ease); it leans back (PRESS)
  arrive: 340, // ms: the run's end (caught, not a timer): the brake's rock (knock, OPEN), the dot fills (PRESS, bouncy), the doors open
}

/* the drawing (24 grid) */
const CARD = { x: 2.4, y: 6, w: 16.8, h: 15, r: 3.4 } // the glass map
const BEHIND = { x: 7.2, y: 2.4, w: 14.6, h: 13.6, r: 3.2 } // the dark card behind, peeking at the top right
const LINE_Y = 15
const STATIONS = [5.4, 10.8, 16.2]
const RING = 1.55 // a station's ring
const DOT = 0.8 // its filled dot
const TRAIN = { w: 6, h: 3.9, r: 1.4, gap: 0.5 } // the train, riding just above the line
const TRAIN_Y = LINE_Y - RING - TRAIN.gap - TRAIN.h // its top
const DOOR = { w: 1.5, h: 2.1 } // the doorway, open; closed it is a hairline
const RUN_MS = 340
const RUN_EASE = [0.5, 0, 0.25, 1] as const // pulls away slowly, runs, brakes into the platform
const LEAN = { off: -5, stop: 9 } // degrees: back as it takes off, forward as it brakes
const GLOW = 1.4 // the next station's ring, glowing: thicker
const SINK = 0.35 // press: down on its springs

const f = (n: number) => n.toFixed(3)

function step(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { at: M(), lean: M(), door: M(1), glow: M(), fill: M(), sink: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, run: 0 }
    const train = partsOf(root, '.fr-m-train, .fr-m-door')
    const doors = [...root.querySelectorAll<SVGPathElement>('.fr-m-door path')]
    const ring = [...root.querySelectorAll<SVGPathElement>('.fr-m-ring1')]
    const fill = partsOf(root, '.fr-m-fill1')
    const glass = glassOf(root)
    const paint = () => {
      const x = (STATIONS[1] - STATIONS[0]) * v.at.get()
      const cx = STATIONS[0] + x, base = TRAIN_Y + TRAIN.h
      const t = `translate(${f(x)}px,${f(v.sink.get())}px) translate(${f(cx)}px,${f(base)}px) skewX(${f(-v.lean.get())}deg) translate(${f(-cx)}px,${f(-base)}px)`
      for (const el of train) el.style.transform = t
      const w = Math.max(0.08, DOOR.w * v.door.get())
      for (const el of doors) el.setAttribute('d', box(+f(STATIONS[0] - w / 2), +f(TRAIN_Y + (TRAIN.h - DOOR.h) / 2), +f(w), DOOR.h, Math.min(0.4, w / 2)))
      for (const el of ring) el.setAttribute('stroke-width', f(0.8 + (GLOW - 0.8) * v.glow.get()))
      const k = Math.max(0, v.fill.get())
      for (const el of fill) { el.setAttribute('opacity', f(Math.min(1, k))); el.style.transform = `translate(${STATIONS[1]}px,${LINE_Y}px) scale(${f(k)}) translate(${-STATIONS[1]}px,${-LINE_Y}px)` }
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  /** run the train to `to` (0 or 1); its stop does the rest */
  const run = (target: 0 | 1) => {
    const me = ++st.run
    const dir = target > v.at.get() ? 1 : -1
    go(v.door, 0, PRESS, 0, o) // doors shut before it goes
    knock(v.lean, LEAN.off * dir, 0, OPEN, 0, o)
    animate(v.at, target, { duration: (RUN_MS / 1000) * o.slow, ease: [...RUN_EASE] }).then(() => {
      if (st.run !== me) return
      knock(v.lean, LEAN.stop * dir, 0, OPEN, 0.5, opts) // the brake's rock
      if (target === 1) { go(v.fill, 1, PRESS, 0.45, opts); go(v.door, 1, PRESS, 0, opts); go(v.glow, 0, PRESS, 0, opts) }
    })
  }

  if (home(to)) {
    go(v.sink, 0, HOME, 0, o); go(v.depth, 0, HOME, 0, o)
    if (st.on) return // leaving keeps it at its stop
    st.run++
    go(v.at, 0, HOME, 0, o); go(v.door, 1, HOME, 0, o); go(v.glow, 0, HOME, 0, o); go(v.fill, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.sink, 0, PRESS, 0.3, o); go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: doors close, the dot empties, it runs back (and waits there, doors shut: hovered)
      st.on = false
      if (o.now) { st.run++; v.at.jump(0); v.fill.jump(0); v.door.jump(0); v.glow.jump(1); return }
      go(v.fill, 0, PRESS, 0, o)
      go(v.glow, 1, OPEN, 0, o)
      run(0)
      return
    }
    if (v.at.get() > 0.01) return // still on its way
    go(v.door, 0, PRESS, 0, o) // doors close
    go(v.glow, 1, OPEN, 0, o) // the next station waits
    return
  }
  if (to === 'press') { go(v.sink, SINK, PRESS, 0, o); go(v.depth, -0.08, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.sink, 0, PRESS, 0.4, o); go(v.depth, 0, OPEN, 0.3, o)
    if (st.on) return // the release of a press at its stop
    st.on = true
    if (o.now) { st.run++; v.at.jump(1); v.fill.jump(1); v.door.jump(1); v.glow.jump(0); return }
    run(1)
  }
}

const STEP: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: step,
}

// a metro line on a map card: three stations, a train at the first
export const icon: Icon = {
  drawing: {
    back: [box(BEHIND.x, BEHIND.y, BEHIND.w, BEHIND.h, BEHIND.r)],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      { d: `M${STATIONS[0]} ${LINE_Y}H${STATIONS[2]}`, w: 1.2 },
      ...STATIONS.map((x) => ({ d: circle(x, LINE_Y, RING), light: true })),
      ...STATIONS.map((x, i) => ({ d: circle(x, LINE_Y, RING), w: 0.8, cls: `ring${i}` })),
      { d: circle(STATIONS[0], LINE_Y, DOT) },
      { d: circle(STATIONS[1], LINE_Y, DOT), cls: 'fill1', hidden: true },
      { d: box(STATIONS[0] - TRAIN.w / 2, TRAIN_Y, TRAIN.w, TRAIN.h, TRAIN.r), cls: 'train' },
      { d: box(STATIONS[0] - DOOR.w / 2, TRAIN_Y + (TRAIN.h - DOOR.h) / 2, DOOR.w, DOOR.h, 0.4), cls: 'door', light: true },
    ],
  },
  act: STEP,
}

void TIMING
