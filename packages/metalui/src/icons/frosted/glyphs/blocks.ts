import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, hand, knock, outlineOf, partsOf, rigOf, sway, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * BUILDING BLOCKS · click = loose pieces become a thing: building blocks
 *
 *   rest     three loose shapes on the ground: a dark square block in
 *            the middle, a glass block to its left leaning on its edge,
 *            a small ink triangle standing at the right
 *   hover    the invitation: a hand picks the glass block up; it lifts
 *            and tips, hanging, wanting to go somewhere
 *   press    held, lowered a little toward the dark block
 *
 *   click
 *    0–300ms  the glass block is carried up over the dark block on a
 *             short arc, swaying in the hand
 *      300ms  set down on top: the dark block squashes under its weight
 *             and springs back; the glass takes the knock
 *   300–520   the hand picks the triangle up and sets it on top: a roof
 *      520ms  the roof lands; the little house gives a small bounce
 *
 *   selected  a little house: dark base, glass block, roof
 *   press while selected  the house squashes a little under the finger
 *   unselect  the hand lifts the roof off and lays it back, then puts the
 *             glass block back down: quick, one after the other
 *   leave     one quick slide home
 *   must not look like: Tetris, a loader, Stickers' carry
 *
 * The pieces never change size: the house is only the same three
 * shapes. Each carried piece is one value (0 where it lay, 1 placed);
 * its arc and its turn follow from that value, and its landing (the
 * value reaching 1, caught, not a timer) is what squashes what is under
 * it and sends the hand for the next piece.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  carry: [0, 300], // ms: the glass block (hand on `block`, OPEN)
  set: 300, // ms: it lands (caught): the base squashes (knock), the glass's depth knocks
  roof: [300, 520], // ms: the triangle (hand on `roof`, PRESS-length reach), sent by the block's landing
  done: 520, // ms: the roof lands (caught): the house bounces (knock on the base)
}

/* the drawing (24 grid) */
const SIZE = 7 // a block's side
const R = 1.4 // its corners
const GROUND = 19.6 // the floor everything stands on: high enough that the loose pieces sit near the middle, low enough for the tower
const BASE = { cx: 11.6, cy: GROUND - SIZE / 2 } // the dark block, standing in the middle
const BLOCK_REST = { cx: 5.4, cy: GROUND - SIZE / 2, rot: -4 } // the glass block on the ground at the left, leaning on the base's edge
const SEAT = 1.5 // set on the base a little in front of it, as a toy tower is never quite square: the glass overlaps the dark
const BLOCK_TOP = { cx: BASE.cx - 0.5, cy: BASE.cy - SIZE + SEAT, rot: -3 }
const ROOF = { w: 7.4, h: 3.6 } // the triangle: a hair wider than a block, so it reads as eaves
const ROOF_REST = { cx: 18.8, rot: 0 } // standing on the ground at the right: a plain triangle
const ROOF_TOP = { cx: BLOCK_TOP.cx, rot: BLOCK_TOP.rot } // on the glass block, at its tilt
const LIFT = { up: 2.4, tip: 7 } // hover: the block lifted this far and tipped this many degrees
const PRESS_LIFT = 0.65 // press: lowered to this share of the lift
const ARC = 2.6 // a carried piece rises this far above the straight line
const SQUASH = 0.14 // the base under a landing
const BOUNCE = 0.07 // the house under the roof's landing
const PRESSED = 0.06 // the house under a finger
const SWAY = 5 // degrees: a carried block swings in the hand
const GRIP = { stick: 0.15, tug: 0.2, over: 0, vary: 0.12 } // a hand picking something up and setting it down
const LET_GO = 1e-3

const f = (n: number) => n.toFixed(3)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
type P = { x: number; y: number }

/** a block's outline at (cx, cy), turned by rot degrees about its middle */
const OUTLINE: P[] = (() => {
  const h = SIZE / 2, pts: P[] = []
  const corner = (cx: number, cy: number, from: number) => {
    for (let i = 0; i <= 6; i++) {
      const a = ((from + 15 * i) * Math.PI) / 180
      pts.push({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) })
    }
  }
  corner(-h + R, -h + R, 180); corner(h - R, -h + R, 270); corner(h - R, h - R, 0); corner(-h + R, h - R, 90)
  return pts
})()
const blockAt = (cx: number, cy: number, rot: number) => {
  const a = (rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
  return 'M' + OUTLINE.map((p) => `${f(cx + p.x * c - p.y * s)} ${f(cy + p.x * s + p.y * c)}`).join('L') + 'Z'
}
/** the triangle turned by rot, standing on the surface at y (its lowest point on it), its middle at cx */
const roofAt = (cx: number, y: number, rot: number) => {
  const a = (rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
  const pts = [{ x: -ROOF.w / 2, y: 0 }, { x: ROOF.w / 2, y: 0 }, { x: 0, y: -ROOF.h }].map((p) => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c }))
  const low = Math.max(...pts.map((p) => p.y)), mid = (Math.min(...pts.map((p) => p.x)) + Math.max(...pts.map((p) => p.x))) / 2
  return 'M' + pts.map((p) => `${f(cx + p.x - mid)} ${f(y + p.y - low)}`).join('L') + 'Z'
}

/** where the glass block is: carried by b (0 on the ground, 1 on the base), lifted by the hover's l, swayed by t */
const blockPose = (b: number, l: number, t: number) => {
  const free = 1 - Math.min(1, Math.max(0, b)) // the hover's lift only while it is not yet placed
  return {
    cx: lerp(BLOCK_REST.cx, BLOCK_TOP.cx, b),
    cy: lerp(BLOCK_REST.cy, BLOCK_TOP.cy, b) - ARC * Math.sin(Math.PI * Math.min(1, Math.max(0, b))) - LIFT.up * l * free,
    rot: lerp(BLOCK_REST.rot, BLOCK_TOP.rot, b) + LIFT.tip * l * free + t,
  }
}

function primitives(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { block: M(), roof: M(), lift: M(), tilt: M(), squash: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, placing: 0 as 0 | 1 | 2 } // 1: the block is on its way, 2: the roof is
    const outlineTo = outlineOf(root, blockAt(BLOCK_REST.cx, BLOCK_REST.cy, BLOCK_REST.rot))
    const roofs = [...root.querySelectorAll<SVGPathElement>('.fr-m-roof')]
    const base = partsOf(root, '.fr-b-base')
    const glass = glassOf(root)
    const paint = () => {
      const sq = v.squash.get()
      const p = blockPose(v.block.get(), v.lift.get(), v.tilt.get())
      const sits = SIZE * sq * Math.min(1, Math.max(0, v.block.get())) // placed, it comes down with the squashed base under it
      outlineTo(blockAt(p.cx, p.cy + sits, p.rot))
      // the roof stands on the ground until it is carried; placed, it stands on the glass block's top
      const k = v.roof.get(), q = Math.min(1, Math.max(0, k))
      const top = BLOCK_TOP.cy - SIZE / 2 + SIZE * sq // the block's top, down with the squashed base
      const y = lerp(GROUND, top, q) - ARC * Math.sin(Math.PI * q)
      const d = roofAt(lerp(ROOF_REST.cx, ROOF_TOP.cx, k), y, lerp(ROOF_REST.rot, ROOF_TOP.rot, k))
      for (const e of roofs) e.setAttribute('d', d)
      for (const e of base) e.style.transform = `translate(${BASE.cx}px,${GROUND}px) scale(${f(1 + sq * 0.6)},${f(1 - sq)}) translate(${-BASE.cx}px,${-GROUND}px)`
      glass(v.depth.get() + 0.12 * v.lift.get() * (1 - Math.min(1, v.block.get())))
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // a piece lands where it was carried (caught at its place, never timed): what is under it takes the weight
    v.block.on('change', (b) => {
      if (st.placing !== 1 || b < 1 - LET_GO) return
      st.placing = 2
      v.block.jump(1)
      knock(v.squash, SQUASH, 0, PRESS, 0.45, opts)
      knock(v.depth, -0.1, 0, PRESS, 0.4, opts)
      hand(v.roof, 1, PRESS, opts, GRIP) // and the hand goes for the roof
    })
    v.roof.on('change', (k) => {
      if (st.placing !== 2 || k < 1 - LET_GO) return
      st.placing = 0
      v.roof.jump(1)
      knock(v.squash, BOUNCE, 0, PRESS, 0.5, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o); go(v.lift, 0, HOME, 0, o); go(v.tilt, 0, HOME, 0, o)
    if (st.on) return // leaving keeps the house built
    st.placing = 0
    go(v.block, 0, HOME, 0, o); go(v.roof, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o); go(v.squash, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the roof is lifted off and laid back, then the block is put back down (and is in the hand again: hovered)
      st.on = false; st.placing = 0
      if (o.now) { v.roof.jump(0); v.block.jump(0); v.lift.jump(1); return }
      hand(v.roof, 0, PRESS, o, GRIP)
      setTimeout(() => { if (!st.on) { hand(v.block, 0, OPEN, opts, GRIP); hand(v.lift, 1, OPEN, opts, GRIP) } }, STAGGER * o.slow)
      return
    }
    if (st.placing) return // the hover between the click's press and its release
    hand(v.lift, 1, OPEN, o, GRIP) // picked up: lifts and tips, wanting to go somewhere
    return
  }
  if (to === 'press') {
    if (st.on) { go(v.squash, PRESSED, PRESS, 0, o); go(v.depth, -0.08, PRESS, 0, o); return }
    hand(v.lift, PRESS_LIFT, PRESS, o, GRIP) // lowered a little toward the base
    return
  }
  if (to === 'on') {
    if (st.on) { go(v.squash, 0, PRESS, 0.4, o); go(v.depth, 0, PRESS, 0.3, o); return } // the release of a press on the house
    st.on = true
    if (o.now) { st.placing = 0; v.block.jump(1); v.roof.jump(1); v.lift.jump(0); return }
    st.placing = 1
    hand(v.block, 1, OPEN, o, GRIP) // carried up over the base on its arc
    sway(v.tilt, SWAY, OPEN, o)
    go(v.lift, 0, OPEN, 0, o)
  }
}

const PRIMITIVES: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: primitives,
}

// three loose shapes: a dark block standing, a glass block leaning on it, a triangle at the right
export const icon: Icon = {
  drawing: {
    back: [{ d: box(BASE.cx - SIZE / 2, BASE.cy - SIZE / 2, SIZE, SIZE, R), cls: 'base' }],
    glass: blockAt(BLOCK_REST.cx, BLOCK_REST.cy, BLOCK_REST.rot),
    marks: [{ d: roofAt(ROOF_REST.cx, GROUND, ROOF_REST.rot), cls: 'roof', solid: true, w: 0.8, free: true }],
  },
  act: PRIMITIVES,
}

void TIMING
