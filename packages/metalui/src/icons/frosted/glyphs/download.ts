import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, TURN, glassOf, go, knock, partsOf, rigOf, sway, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * DOWNLOAD · click = a parcel comes down by parachute and lands in your tray
 *
 *   rest     a frosted cloud (the glass: frost is cloud) over a dark tray
 *            whose back rises behind it; the tray's pale opening below; a
 *            small arrow on the cloud
 *   hover    the invitation: a parcel peeks out under the cloud
 *   press    it edges out further
 *
 *   click
 *    0ms      the parcel drops
 *    caught   a little way down its parachute pops open
 *   →TURN     it drifts down, swaying, into the tray's opening
 *    caught   it lands: the tray takes the weight, the parachute folds
 *
 *   selected  the parcel in the tray, its parachute folded down over it
 *   unselect  the parcel is taken out (it fades), the tray settles
 *   leave     one quick slide home
 *   must not look like: Loading's hourglass, Copy's flight, a weather icon
 *
 * One value carries the parcel down (`fall`); the drop's first stretch is a
 * free fall, and its end (caught) is what pops the chute; the chute is what
 * makes the rest of the way slow; the landing (caught) knocks the tray.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  drop: '`fall` 0 → FREE (PRESS, no bounce): a free fall',
  chute: 'caught: `open` 0 → 1 (OPEN, bouncy: it pops); `fall` FREE → 1 (TURN: slow under the chute), swaying (sway on `rot`, TURN)',
  land: 'caught: the tray knocks (PRESS), the chute folds (`open` → 0, OPEN)',
}

/* the drawing (24 grid) */
// the glass cloud: a flat underside and three bumps on top
const CLOUD = 'M5.39 11.8H18.61A3.78 3.78 0 0 0 19.32 4.36A5.66 5.66 0 0 0 8.7 3.06A4.48 4.48 0 0 0 5.39 11.8Z'
const TRAY = { x: 5, y: 9.4, w: 14, h: 12, r: 2.2 } // the dark tray, its back rising behind the cloud
const OPENING = { x: 7.2, y: 12.4, w: 9.6, h: 7.4, r: 1.3 } // its pale opening, right under the cloud: the whole descent is over pale (ink on the dark would vanish)
const ARROW = 'M12 5.4V8.8M10.5 7.5L12 9L13.5 7.5' // a small down arrow on the cloud
const PARCEL = { x: 10.6, y: 10.6, w: 2.8, h: 2.4 } // the parcel, its top-left, as it peeks under the cloud
const LANDED = OPENING.y + OPENING.h - 0.6 - PARCEL.h // where its top sits once it has landed
const CANOPY = (open: number) => {
  const cx = PARCEL.x + PARCEL.w / 2, top = PARCEL.y - 3.2, half = 0.6 + 3 * open
  return `M${(cx - half).toFixed(3)} ${top + 1.4}Q${cx} ${(top - 2 * open).toFixed(3)} ${(cx + half).toFixed(3)} ${top + 1.4}Z`
}
const CORDS = (open: number) => {
  const cx = PARCEL.x + PARCEL.w / 2, top = PARCEL.y - 3.2 + 1.4, half = 0.6 + 3 * open
  return `M${(cx - half).toFixed(3)} ${top}L${PARCEL.x + 0.3} ${PARCEL.y}M${(cx + half).toFixed(3)} ${top}L${PARCEL.x + PARCEL.w - 0.3} ${PARCEL.y}`
}

const FREE = 0.32 // the free fall before the chute opens, as a share of the way down
const TUCKED = 1.8 // at rest the parcel sits this far up inside the cloud
const SWAY = 9 // deg: the drift's swing
const TOP = { x: PARCEL.x + PARCEL.w / 2, y: PARCEL.y - 1.8 } // it swings from the canopy

function download(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { peek: M(), fall: M(), open: M(), rot: M(), tray: M(), gone: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, phase: '' as '' | 'free' | 'drift', run: 0 }
    const group = (c: string) => { const g = root.querySelector<SVGGElement>(`.fr-m-${c}`); return { g, path: g?.querySelector('path') ?? null, parts: g ? partsOf(g, 'path') : [] } }
    const parcel = group('parcel'), canopy = group('canopy'), cords = group('cords')
    const back = partsOf(root, '.fr-back')
    const glass = glassOf(root)
    const paint = () => {
      const k = Math.max(0, v.peek.get()), f = Math.max(0, v.fall.get()), op = Math.min(1, Math.max(0, v.open.get()))
      const y = -TUCKED * (1 - Math.min(1, k)) + 0.4 * Math.max(0, k - 1) + (LANDED - PARCEL.y) * f
      const move = `translate(0px,${y.toFixed(3)}px) translate(${TOP.x}px,${TOP.y}px) rotate(${v.rot.get().toFixed(2)}deg) translate(${-TOP.x}px,${-TOP.y}px)`
      const shown = Math.min(1, k * 1.5) * (1 - Math.min(1, Math.max(0, v.gone.get())))
      parcel.g?.setAttribute('opacity', shown.toFixed(3))
      for (const el of parcel.parts) el.style.transform = move
      canopy.g?.setAttribute('opacity', (shown * Math.min(1, op * 3)).toFixed(3)); cords.g?.setAttribute('opacity', (shown * Math.min(1, op * 3)).toFixed(3))
      canopy.path?.setAttribute('d', CANOPY(op)); cords.path?.setAttribute('d', CORDS(op))
      for (const el of [...canopy.parts, ...cords.parts]) el.style.transform = move
      for (const el of back) el.style.transform = `translate(0px,${v.tray.get().toFixed(3)}px)`
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    v.fall.on('animationComplete', () => {
      if (!st.on) return
      if (st.phase === 'free') {
        st.phase = 'drift'
        go(v.open, 1, OPEN, 0.5, opts) // pop: the chute opens
        go(v.fall, 1, TURN, 0, opts) // and the rest of the way is slow
        sway(v.rot, SWAY, TURN, opts)
      } else if (st.phase === 'drift') {
        st.phase = ''
        knock(v.tray, 0.7, 0, PRESS, 0.4, opts) // landed: the tray takes the weight
        go(v.open, 0, OPEN, 0, opts) // and the chute folds down
        go(v.rot, 0, PRESS, 0.3, opts)
      }
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on || st.phase) return // delivered stays delivered
    go(v.peek, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the parcel is taken out of the tray
      st.on = false; st.phase = ''; const me = ++st.run
      go(v.gone, 1, OPEN, 0, o)
      setTimeout(() => { if (st.run === me && !st.on) { v.fall.jump(0); v.open.jump(0); v.rot.jump(0); v.peek.jump(0); v.gone.jump(0); go(v.peek, 1, OPEN, 0.3, opts) } }, 300 * o.slow)
      return
    }
    if (st.phase) return
    go(v.peek, 1, OPEN, 0.3, o) // a parcel peeks out under the cloud
    return
  }
  if (to === 'press') { if (!st.on) go(v.peek, 1.25, PRESS, 0, o); return }
  if (to === 'on') {
    if (st.on) return // the release of a press on the delivered parcel
    st.on = true; ++st.run
    if (o.now) { v.peek.jump(1); v.fall.jump(1); v.open.jump(0); v.gone.jump(0); return }
    v.peek.jump(Math.max(1, v.peek.get())); v.gone.jump(0)
    st.phase = 'free'
    go(v.fall, FREE, PRESS, 0, o) // it drops
  }
}

const DOWNLOAD: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: download,
}

export const icon: Icon = {
  drawing: {
    back: [box(TRAY.x, TRAY.y, TRAY.w, TRAY.h, TRAY.r), { d: box(OPENING.x, OPENING.y, OPENING.w, OPENING.h, OPENING.r), cls: 'opening', paper: true }],
    glass: CLOUD,
    marks: [
      { d: ARROW, w: 1.2, cls: 'arrow' },
      { d: CORDS(1), w: 0.35, cls: 'cords', free: true, hidden: true },
      { d: CANOPY(1), cls: 'canopy', free: true, solid: true, w: 0.4, hidden: true },
      { d: box(PARCEL.x, PARCEL.y, PARCEL.w, PARCEL.h, 0.5), cls: 'parcel', free: true, solid: true, w: 0.4, hidden: true },
    ],
  },
  act: DOWNLOAD,
}

void TIMING
