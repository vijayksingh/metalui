import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, knock, outlineOf, partsOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * LAUNCH · click = the dock bounce: an app icon launches
 *
 *   rest     a glass app icon (a sparkle printed on it) sitting on a dark
 *            dock
 *   hover    the invitation: it swells, the way the dock magnifies the icon
 *            under the pointer
 *   press    it sinks back a little
 *
 *   click
 *    0ms      it hops up off the dock
 *    caught   lands, squashing, and hops again, lower
 *    caught   lands for good: and because it launched, the little light
 *             under it comes on
 *
 *   selected  the icon on the dock, its light on (running)
 *   unselect  the light goes out (quit)
 *   leave     one quick slide home
 *   must not look like: Primitives' blocks, a trophy on a plinth, Play
 *
 * One value lifts it (`up`); each landing (caught, never timed) squashes it
 * and starts the next hop, and the last landing is what turns the light on.
 * Its outline is redrawn each frame (`outlineOf`), never scaled.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  swell: 'hover: `swell` 0 → 1 (OPEN, a little bounce)',
  hops: 'click: `up` 0 → 1 (PRESS), down 1 → 0 (PRESS); again at HOP2 of the height; each landing knocks `squash` (PRESS)',
  light: 'caught on the last landing: `dot` 0 → 1 (OPEN, bouncy)',
}

/* the drawing (24 grid) */
const TILE = { cx: 12, foot: 16.2, s: 11.2, r: 3 } // the glass app icon: its middle, where it stands, its size
const DOCK = { x: 2, y: 14.4, w: 20, h: 5.4, r: 2.4 } // the dark dock
const DOT = { x: 12, y: 18.3, r: 1 } // the running light, on the dock under it
const SWELL = 0.14 // hover: this much bigger
const HOP = 4.6 // the first hop's height
const HOP2 = 0.45 // the second hop, as a share of the first
const SQUASH = 0.14

const f = (n: number) => +n.toFixed(3)
/** the tile, standing on its foot: grown by `grow`, lifted by `lift`, squashed by `sq` (wider, shorter) */
const tileAt = (grow: number, lift: number, sq: number) => {
  const w = TILE.s * (1 + grow) * (1 + sq), h = TILE.s * (1 + grow) * (1 - sq)
  return box(f(TILE.cx - w / 2), f(TILE.foot - lift - h), f(w), f(h), f(TILE.r * (1 + grow)))
}
// the sparkle printed on it, about the tile's middle
const MID = { x: TILE.cx, y: TILE.foot - TILE.s / 2 }
const SPARKLE = (() => { const r = 3.4, { x: cx, y: cy } = MID; return `M${cx} ${f(cy - r)}Q${cx} ${cy} ${f(cx + r)} ${cy}Q${cx} ${cy} ${cx} ${f(cy + r)}Q${cx} ${cy} ${f(cx - r)} ${cy}Q${cx} ${cy} ${cx} ${f(cy - r)}Z` })()

function iconsRig(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { swell: M(), up: M(), squash: M(), dot: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, hops: 0, run: 0 }
    const outlineTo = outlineOf(root, tileAt(0, 0, 0))
    const sparkle = partsOf(root, '.fr-m-sparkle')
    const dotG = root.querySelector<SVGGElement>('.fr-m-dot'), dot = dotG ? partsOf(dotG, 'path') : []
    const glass = glassOf(root)
    const paint = () => {
      const g = SWELL * v.swell.get(), lift = HOP * Math.max(0, v.up.get()), sq = SQUASH * v.squash.get()
      outlineTo(tileAt(g, lift, sq))
      const h = TILE.s * (1 + g) * (1 - sq), cy = TILE.foot - lift - h / 2
      for (const el of sparkle) el.style.transform = `translate(${MID.x}px,${f(cy)}px) scale(${f((1 + g) * (1 + sq))},${f((1 + g) * (1 - sq))}) translate(${-MID.x}px,${-MID.y}px)`
      const k = Math.max(0, v.dot.get())
      dotG?.setAttribute('opacity', String(f(Math.min(1, k * 2))))
      for (const el of dot) el.style.transform = `translate(${DOT.x}px,${DOT.y}px) scale(${f(k)}) translate(${-DOT.x}px,${-DOT.y}px)`
      glass(v.depth.get() + 0.12 * Math.min(1, lift / HOP))
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o); go(v.swell, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; ++st.run; go(v.dot, 0, PRESS, 0, o) } // unselect: the light goes out
    if (!st.hops) go(v.swell, 1, OPEN, 0.3, o) // it swells, as the dock magnifies it
    return
  }
  if (to === 'press') { if (!st.on) go(v.swell, 0.6, PRESS, 0, o); return }
  if (to === 'on') {
    if (st.on) return // the release of a press on the running app
    st.on = true
    const me = ++st.run
    if (o.now) { v.dot.jump(1); v.up.jump(0); return }
    // hop, land, hop lower, land: each landing squashes it and starts the next
    const hop = (height: number, last: boolean) => {
      st.hops++
      go(v.up, height, PRESS, 0, opts)?.then(() => {
        if (st.run !== me) { st.hops = 0; return }
        go(v.up, 0, PRESS, 0, opts)?.then(() => {
          st.hops = Math.max(0, st.hops - 1)
          knock(v.squash, 1, 0, PRESS, 0.4, opts)
          if (st.run !== me) return
          if (!last) hop(height * HOP2, true)
          else go(v.dot, 1, OPEN, 0.5, opts) // launched: its light comes on
        })
      })
    }
    go(v.swell, 0, PRESS, 0, o)
    hop(1, false)
  }
}

const ICONS_ACT: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: iconsRig,
}

export const icon: Icon = {
  drawing: {
    back: [box(DOCK.x, DOCK.y, DOCK.w, DOCK.h, DOCK.r)],
    glass: tileAt(0, 0, 0),
    marks: [
      { d: SPARKLE, cls: 'sparkle' },
      { d: circle(DOT.x, DOT.y, DOT.r), cls: 'dot', free: true, light: true, hidden: true },
    ],
  },
  act: ICONS_ACT,
}

void TIMING
