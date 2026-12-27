import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, knock, outlineOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * OPEN LARGER · click = the card grows to its full size
 *
 *   rest     a small glass card with a picture on it (an image block and a
 *            caption line); a dark card behind, much of it showing
 *   hover    the invitation: an expand mark comes out of the card's top
 *            right corner, and the corner lifts toward it
 *   press    the corner gripped
 *
 *   click
 *    0–360ms  the corner is pulled out: the card grows from its bottom left
 *             to its full size, its picture growing with it (never a cut);
 *             it arrives a little past and settles, the glass taking the
 *             knock; the expand mark is used up
 *
 *   selected  the card at full size, the dark only peeking out at its corner
 *   unselect  it shrinks back to its small size; the expand mark waits
 *             again (the hover pose)
 *   leave     one quick slide home
 *   must not look like: Design's corner rounding, a zoom lens, Surfaces
 *
 * One value is the card's size (`grow`, 0 small, 1 full); its outline is
 * cut new every frame from its bottom left corner, and its picture is laid
 * out inside it from the same value, so the picture grows because the card
 * does.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  grow: [0, 360], // ms: go on `grow` to 1 (OPEN, a little bounce); arriving (caught), the knock
}

/* the drawing (24 grid) */
const ANCHOR = { x: 2.8, y: 21 } // the card's bottom left: it grows from here
const SMALL = { w: 11.6, h: 11.4 } // the card, small
const FULL = { w: 18.4, h: 17.6 } // the card, full size: the dark only peeks at its corner
const BEHIND = { x: 7.4, y: 2.4, w: 14.4, h: 14.2, r: 3 } // the dark card behind
const R = 3 // the card's corners
const PAD = 1.6 // the picture's margin inside the card
const ARROW = { len: 2.4, head: 1.2, w: 1.1, out: 0.8 } // the expand mark at the top right corner
const LIFT = 0.07 // hover: the corner lifts toward the mark (a share of the growth)

const f = (n: number) => n.toFixed(3)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const cardAt = (g: number) => {
  const w = lerp(SMALL.w, FULL.w, g), h = lerp(SMALL.h, FULL.h, g)
  return { x: ANCHOR.x, y: ANCHOR.y - h, w, h }
}
const pictureAt = (g: number) => {
  const c = cardAt(g)
  const iw = c.w - PAD * 2, ih = (c.h - PAD * 2) * 0.62
  return {
    image: box(+f(c.x + PAD), +f(c.y + PAD), +f(iw), +f(ih), +f(Math.min(1.6, ih / 4))),
    caption: `M${f(c.x + PAD)} ${f(c.y + PAD + ih + 2)}H${f(c.x + PAD + iw * 0.55)}`,
  }
}
const arrowAt = (g: number) => {
  const c = cardAt(g), x = c.x + c.w + ARROW.out, y = c.y - ARROW.out
  return `M${f(x - ARROW.len)} ${f(y + ARROW.len)}L${f(x)} ${f(y)}M${f(x - ARROW.head)} ${f(y)}H${f(x)}V${f(y + ARROW.head)}`
}

function openLarger(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { grow: M(), mark: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, growing: false }
    const c0 = cardAt(0)
    const outlineTo = outlineOf(root, box(c0.x, c0.y, c0.w, c0.h, R))
    const image = [...root.querySelectorAll<SVGPathElement>('.fr-m-image')]
    const caption = [...root.querySelectorAll<SVGPathElement>('.fr-m-caption')]
    const markG = root.querySelector<SVGGElement>('.fr-m-mark'), mark = markG?.querySelector('path')
    const glass = glassOf(root)
    const paint = () => {
      const g = v.grow.get(), c = cardAt(g), p = pictureAt(g)
      outlineTo(box(+f(c.x), +f(c.y), +f(c.w), +f(c.h), R))
      for (const e of image) e.setAttribute('d', p.image)
      for (const e of caption) e.setAttribute('d', p.caption)
      markG?.setAttribute('opacity', f(Math.max(0, Math.min(1, v.mark.get()))))
      mark?.setAttribute('d', arrowAt(g))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    v.grow.on('animationComplete', () => {
      if (!st.growing) return
      st.growing = false
      knock(v.depth, -0.08, 0, PRESS, 0.4, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o); go(v.mark, 0, HOME, 0, o)
    if (st.on) return // full size stays
    go(v.grow, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    go(v.mark, 1, OPEN, 0, o) // the expand mark comes out of the corner
    if (st.on) { st.on = false; st.growing = false; go(v.grow, LIFT, OPEN, 0.2, o); return } // unselect: back to small
    hand(v.grow, LIFT, PRESS, o, { stick: 0.1, tug: 0.15, over: 0, vary: 0.1 }) // the corner lifts toward it
    return
  }
  if (to === 'press') { go(v.depth, -0.06, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) return // the release of a press on the full card
    st.on = true
    go(v.mark, 0, PRESS, 0, o) // used up
    if (o.now) { v.grow.jump(1); return }
    st.growing = true
    go(v.grow, 1, OPEN, 0.3, o) // pulled out to its full size
  }
}

const OPEN_LARGER: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: openLarger,
}

// a small glass card with a picture, a dark card behind; the expand mark (hidden until the hover)
export const icon: Icon = {
  drawing: {
    back: [box(BEHIND.x, BEHIND.y, BEHIND.w, BEHIND.h, BEHIND.r)],
    glass: (() => { const c = cardAt(0); return box(c.x, c.y, c.w, c.h, R) })(),
    marks: [
      { d: pictureAt(0).image, cls: 'image' },
      { d: pictureAt(0).caption, w: 1.2, cls: 'caption' },
      { d: arrowAt(0), w: ARROW.w, cls: 'mark', free: true, light: true, hidden: true }, // pale: it sits over the dark card, where ink would vanish
    ],
  },
  act: OPEN_LARGER,
}

void TIMING
