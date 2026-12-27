import { animate } from 'motion'
import { springOf } from '../time'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, partsOf, go, follow, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * COMPARE · click = see both versions of the same move
 *
 * The picture is one motion curve across a frame. Left of the divider
 * (glass: before) it is linear, a straight ink line; right of it (the
 * dark after) the same line is eased, a pale S-curve. One line, the
 * same two ends, continuous across the divider: each point of it is
 * straight or eased by which side of the divider it is on, so the line
 * bends exactly where the divider uncovers it.
 *
 * rest     divider at the right edge: the whole line is straight
 * hover    divider eases left: the last bit of the line bends (preview)
 * press    knob pinched, glass sinks onto the after
 *
 * click
 *    0ms   released: the knob springs back to full
 *   40ms   the divider sweeps left, accelerating (aimed past the
 *          edge, so it arrives moving)
 *   ...    as it passes, the line behind it bends from straight into
 *          the ease curve, a bit at a time
 *  220ms   it hits the frame's left edge: knob squashes, frame jolts;
 *          the whole line is eased now
 *  260ms   the curve's end overshoots and settles: the eased version
 *          shows its ease
 *  420ms   the divider rebounds to the middle: half straight, half
 *          curved. Both versions, side by side
 *
 * selected  divider in the middle, the comparison held
 * unselect  divider slides back right, the line straightens
 * leave     one quick slide home
 * ───────────────────────────────────────────────────────── */

// the picture's frame on the grid
const FRAME = { x: 2.5, y: 4.5, w: 19, h: 15, r: 3.5 }
const KNOB = 2.3 // the knob's radius
const KNOB_Y = 16.4 // low on the divider, clear of the line, so the bend where the divider crosses it is never hidden
const LINE = 1.2 // the divider line's width
const REST_X = 19.8 // at rest the before fills the frame and the whole line is straight; the after only peeks out on the right
const PEEK_X = 16.6 // hover: the divider eases left, and the last bit of the line bends under it
const MID_X = FRAME.x + FRAME.w / 2 // selected: both halves equal (12)
const STOP_X = FRAME.x + 1.5 // the frame's left edge stops the divider here: all after, a sliver of before
const FLING_PAST = 3.5 // the sweep aims this far past the stop, so it arrives still moving and is stopped, not eased in
const PINCH = 0.8 // the knob pinched between finger and thumb
const PRESSED = -0.15 // the glass pressed down onto the after
const SQUASH_PER_SPEED = 0.006 // how much the knob squashes per grid unit a second it hits at
const SQUASH_MAX = 0.35
const SQUASH_BOUNCE = 0.5 // the knob springing back into shape
const REBOUND = 0.25 // how much of its speed the knob keeps bouncing off the edge
const KNOCK = 0.35 // how far the frame is knocked left by the hit, in grid units at full squash
const STRETCH_PER_SPEED = 0.004 // the knob stretches along its travel by its speed
const STRETCH_MAX = 0.2

/* the motion curve: one line, the same two ends, linear before and eased after */
const START = { x: 5.2, y: 16.8 } // bottom left
const END = { x: 18.8, y: 7.2 } // top right
const EASE_OUT = { x: 13.6, y: 16.8 } // the ease's first handle: leaves flat
const EASE_IN = { x: 10.4, y: 7.2 } // its second handle: arrives flat
const SAMPLES = 28 // points along the line
const SOFT = 1.6 // the width of the bend where the divider crosses the line
const STROKE = 1.5 // the line's weight
const OVERSHOOT = 1.1 // how far the eased line's end overshoots (up) when the whole of it is uncovered
const OVERSHOOT_BOUNCE = 0.55

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** a point on the eased curve (a cubic from START to END through the two handles), its end lifted by `over` */
const eased = (t: number, over: number) => {
  const u = 1 - t
  const ey = END.y - over
  return {
    x: u * u * u * START.x + 3 * u * u * t * EASE_OUT.x + 3 * u * t * t * EASE_IN.x + t * t * t * END.x,
    y: u * u * u * START.y + 3 * u * u * t * EASE_OUT.y + 3 * u * t * t * EASE_IN.y + t * t * t * ey,
  }
}
/** the line with the divider at `div`: each point straight where the before is, eased where the after is */
const lineAt = (div: number, over: number) => {
  const pts: string[] = []
  for (let i = 0; i <= SAMPLES; i++) {
    const t = i / SAMPLES
    const sx = lerp(START.x, END.x, t), sy = lerp(START.y, END.y, t)
    const e = eased(t, over)
    const k = Math.min(1, Math.max(0, (sx - div + SOFT / 2) / SOFT))
    const w = k * k * (3 - 2 * k) // smooth across the bend
    pts.push(`${lerp(sx, e.x, w).toFixed(3)} ${lerp(sy, e.y, w).toFixed(3)}`)
  }
  return 'M' + pts.join('L')
}

/** the before image: the frame cut off at the divider; the left corners keep their radius, the cut is square */
const beforeAt = (x: number) => {
  const { x: l, y, h } = FRAME
  const w = Math.max(0.01, x - l)
  const r = Math.min(FRAME.r, w)
  return `M${l + r} ${y}H${l + w}V${y + h}H${l + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}Z`
}
const GLASS = beforeAt(REST_X)

function compare(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { x: M(REST_X), split: M(), pinch: M(1), squash: M(), stretch: M(), knock: M(), depth: M(), over: M() }
    const opts: Opts = { slow: o.slow, now: false }
    // every path drawn from the glass's outline: its clip, shadow, face and rim
    const glassPaths = [...root.querySelectorAll<SVGPathElement>('path')].filter((p) => p.getAttribute('d') === GLASS)
    const line = partsOf(root, '.fr-m-divider'), knob = partsOf(root, '.fr-m-knob')
    const frame = partsOf(root, '.fr-glass, .fr-back')
    const glass = glassOf(root)
    const st = { sweeping: false }
    // the line drawn twice with the same shape: ink over the before, pale over the after, each cut at the divider
    const before = partsOf(root, '.fr-m-before'), after = partsOf(root, '.fr-m-after')
    const cut = (side: 'l' | 'r') => {
      const id = `fr-cmp-${side}-${Math.random().toString(36).slice(2, 8)}`
      const cp = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath')
      cp.id = id
      cp.setAttribute('clipPathUnits', 'userSpaceOnUse')
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
      rect.setAttribute('y', '0'); rect.setAttribute('height', '24')
      cp.appendChild(rect)
      root.appendChild(cp)
      return { id, rect }
    }
    const left = cut('l'), right = cut('r')
    for (const el of before) el.setAttribute('clip-path', `url(#${left.id})`)
    for (const el of after) el.setAttribute('clip-path', `url(#${right.id})`)
    const paint = () => {
      const x = v.x.get(), d = x - REST_X
      const pane = beforeAt(x)
      for (const p of glassPaths) p.setAttribute('d', pane)
      const curve = lineAt(x, v.over.get())
      for (const el of [...before, ...after]) (el.tagName === 'path' ? el : el.querySelector('path'))?.setAttribute('d', curve)
      // at rest the line is pale end to end (the drawing); pointed at, the ink wipes in from the left edge up to the divider
      const c = Math.max(0, x * Math.min(1, Math.max(0, v.split.get())))
      left.rect.setAttribute('x', '0'); left.rect.setAttribute('width', String(c))
      right.rect.setAttribute('x', String(c)); right.rect.setAttribute('width', String(24 - c))
      for (const el of line) el.style.transform = `translate(${d}px,0px)`
      // squash at the stop, stretch with speed, both along the travel; the pinch shrinks it evenly
      const along = (1 - v.squash.get() + v.stretch.get()) * v.pinch.get()
      const across = (1 + v.squash.get() * 0.6 - v.stretch.get() * 0.4) * v.pinch.get()
      for (const el of knob) el.style.transform = `translate(${d}px,0px) translate(${REST_X}px,${KNOB_Y}px) scale(${along},${across}) translate(${-REST_X}px,${-KNOB_Y}px)`
      for (const el of frame) el.style.transform = `translate(${-v.knock.get()}px,0px)`
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    follow(v.x, v.stretch, (_, speed) => Math.min(STRETCH_MAX, Math.abs(speed) * opts.slow * STRETCH_PER_SPEED), PRESS, 0.3, opts)
    // the frame's edge: the sweep hits it, the knob squashes by how hard it hit, the frame takes the knock,
    // and the rebound carries the knob back to the middle
    v.x.on('change', (x) => {
      if (!st.sweeping || x > STOP_X) return
      st.sweeping = false
      const speed = Math.abs(v.x.getVelocity())
      v.x.jump(STOP_X)
      v.stretch.jump(0) // stopped dead: the stretch goes into the squash
      const s = Math.min(SQUASH_MAX, speed * opts.slow * SQUASH_PER_SPEED)
      const settle = springOf(PRESS, SQUASH_BOUNCE)
      animate(v.squash, [s, 0], { ...settle, visualDuration: settle.visualDuration * opts.slow * 2 })
      animate(v.knock, [KNOCK * (s / SQUASH_MAX), 0], { ...settle, visualDuration: settle.visualDuration * opts.slow * 2 })
      // the whole line is uncovered: the eased version's end overshoots and settles
      animate(v.over, [OVERSHOOT, 0], { ...springOf(OPEN, OVERSHOOT_BOUNCE), visualDuration: springOf(OPEN, OVERSHOOT_BOUNCE).visualDuration * opts.slow })
      go(v.x, MID_X, OPEN, 0.3, opts, speed * REBOUND)
    })
    return { v, st, opts }
  })
  const { v, st } = r
  r.opts.slow = o.slow
  if (to !== 'on') st.sweeping = false
  if (home(to)) {
    go(v.x, REST_X, HOME, 0, o); go(v.split, 0, HOME, 0, o); go(v.pinch, 1, HOME, 0, o); go(v.depth, 0, HOME, 0, o); go(v.squash, 0, HOME, 0, o)
    return
  }
  go(v.split, 1, OPEN, 0, o) // every state but home: the ink is in
  if (to === 'hover') { go(v.x, PEEK_X, OPEN, 0.3, o); go(v.pinch, 1, PRESS, 0.3, o); go(v.depth, 0, PRESS, 0.3, o) }
  if (to === 'press') { go(v.pinch, PINCH, PRESS, 0, o); go(v.depth, PRESSED, PRESS, 0, o) }
  if (to === 'on') {
    go(v.pinch, 1, OPEN, 0.4, o); go(v.depth, 0, OPEN, 0.3, o)
    if (o.now) { v.x.jump(MID_X); return }
    st.sweeping = true
    go(v.x, STOP_X - FLING_PAST, OPEN, 0, o)
  }
}

const COMPARE: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: compare,
}

// compare: the after picture dark behind, the before picture in glass over it, the divider and its knob on top
export const icon: Icon = {
  drawing: {
      back: [box(FRAME.x, FRAME.y, FRAME.w, FRAME.h, FRAME.r)],
      glass: GLASS,
      marks: [
        // the motion curve: straight ink over the before, the same line pale and eased over the after
        { d: lineAt(REST_X, 0), w: STROKE, cls: 'before', free: true },
        { d: lineAt(REST_X, 0), w: STROKE, cls: 'after', free: true, light: true },
        // the line's round caps add half its width at each end, so it is inset by that to end on the frame
        { d: `M${REST_X} ${FRAME.y + LINE / 2}V${FRAME.y + FRAME.h - LINE / 2}`, w: LINE, cls: 'divider', free: true, light: true },
        { d: circle(REST_X, KNOB_Y, KNOB), cls: 'knob', free: true, light: true },
      ],
    },
  act: COMPARE,
}
