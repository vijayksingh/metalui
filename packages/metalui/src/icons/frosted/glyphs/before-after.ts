import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, knock, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * BEFORE AND AFTER · click = the change, with the before still showing:
 * an onion skin
 *
 *   rest     a glass card with a small sharp shape at its lower left (the
 *            before); a dark card behind
 *   hover    the invitation: the after shows as a dashed outline, bigger,
 *            rounder, up and to the right: where it is going
 *   press    the shape gives, ready
 *
 *   click
 *    0–320ms  the shape moves into the dashed outline and becomes it,
 *             growing and rounding as it goes, a little past and back;
 *             behind it a dashed ghost of the before is left where it was
 *     ~320ms  it lands in its outline: the card takes the knock
 *
 *   selected  both at once: the dashed before, the solid after
 *   unselect  it goes back into its ghost; the dashed after waits again
 *             (the hover pose)
 *   leave     one quick slide home
 *   must not look like: Formatting's bars, Compare's divider, Copy's
 *            duplicate
 *
 * One value is the change (`k`, 0 before, 1 after): the shape's place,
 * size and corners all follow from it; the before's ghost shows as the
 * shape leaves it, so the change is what leaves it behind.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  change: [0, 320], // ms: go on `k` (OPEN, a little bounce)
  land: 'the change arrives (caught): the card knocks (PRESS)',
}

/* the drawing (24 grid) */
const CARD = { x: 2.8, y: 6.4, w: 15, h: 14.6, r: 3.2 } // the glass card
const DIAMOND = { x: 16.2, y: 7.8, r: 6.2 } // the dark is a diamond behind the card's top right: a turned shape, its own outline
const BEFORE = { x: 5, y: 13.4, w: 4.4, h: 4.4, r: 0.4 } // a small sharp shape
const AFTER = { x: 9, y: 8.6, w: 7, h: 7, r: 2.6 } // bigger, rounder, up and to the right
const LINE = { w: 0.5, dash: 0.75 } // the dashed outlines

const f = (n: number) => n.toFixed(3)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const shapeAt = (k: number) => {
  const t = Math.max(-0.2, Math.min(1.2, k))
  const w = Math.max(0.5, lerp(BEFORE.w, AFTER.w, t)), h = Math.max(0.5, lerp(BEFORE.h, AFTER.h, t))
  return box(+f(lerp(BEFORE.x, AFTER.x, t)), +f(lerp(BEFORE.y, AFTER.y, t)), +f(w), +f(h), +f(Math.min(w / 2, Math.max(0.1, lerp(BEFORE.r, AFTER.r, t)))))
}

function beforeAfter(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { k: M(), target: M(), give: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, landing: false }
    const shape = [...root.querySelectorAll<SVGPathElement>('.fr-m-shape')]
    const ghost = root.querySelector<SVGGElement>('.fr-m-ghost')
    const target = root.querySelector<SVGGElement>('.fr-m-target')
    const glass = glassOf(root)
    const paint = () => {
      const k = v.k.get()
      for (const e of shape) {
        e.setAttribute('d', shapeAt(k))
        e.style.transform = `translate(${f(BEFORE.x + BEFORE.w / 2)}px,${f(BEFORE.y + BEFORE.h / 2)}px) scale(${f(1 - v.give.get())}) translate(${f(-BEFORE.x - BEFORE.w / 2)}px,${f(-BEFORE.y - BEFORE.h / 2)}px)`
      }
      ghost?.setAttribute('opacity', f(Math.min(1, Math.max(0, k * 2.5)))) // left behind as the shape leaves
      target?.setAttribute('opacity', f(Math.max(0, Math.min(1, v.target.get())) * (1 - Math.min(1, Math.max(0, (k - 0.6) / 0.4))))) // filled in as the shape arrives
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    v.k.on('animationComplete', () => {
      if (!st.landing) return
      st.landing = false
      knock(v.depth, -0.08, 0, PRESS, 0.4, opts)
    })
    return { v, st, opts }
  })
  const { v, st } = r
  r.opts.slow = o.slow; r.opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o); go(v.give, 0, HOME, 0, o)
    if (st.on) return // the change stays
    go(v.target, 0, HOME, 0, o); go(v.k, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o); go(v.give, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; st.landing = false; go(v.k, 0, OPEN, 0.2, o); go(v.target, 1, OPEN, 0, o); return } // unselect: back into its ghost
    go(v.target, 1, OPEN, 0, o) // the after shows where it is going
    return
  }
  if (to === 'press') { if (!st.on) go(v.give, 0.08, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.give, 0, PRESS, 0.4, o)
    if (st.on) return // the release of a press on the changed card
    st.on = true
    if (o.now) { v.k.jump(1); return }
    st.landing = true
    go(v.k, 1, OPEN, 0.3, o) // it moves into its outline and becomes it
  }
}

const BEFORE_AFTER: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: beforeAfter,
}

// a glass card with a small sharp shape (the before); the after's outline and the before's ghost, dashed (hidden until the act)
export const icon: Icon = {
  drawing: {
    back: [`M${DIAMOND.x} ${DIAMOND.y - DIAMOND.r}L${DIAMOND.x + DIAMOND.r} ${DIAMOND.y}L${DIAMOND.x} ${DIAMOND.y + DIAMOND.r}L${DIAMOND.x - DIAMOND.r} ${DIAMOND.y}Z`],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      { d: box(BEFORE.x + 0.25, BEFORE.y + 0.25, BEFORE.w - 0.5, BEFORE.h - 0.5, 0.3), w: LINE.w, dash: LINE.dash, cls: 'ghost', hidden: true },
      { d: box(AFTER.x + 0.25, AFTER.y + 0.25, AFTER.w - 0.5, AFTER.h - 0.5, AFTER.r - 0.25), w: LINE.w, dash: LINE.dash, cls: 'target', hidden: true },
      { d: shapeAt(0), cls: 'shape' },
    ],
  },
  act: BEFORE_AFTER,
}

void TIMING
