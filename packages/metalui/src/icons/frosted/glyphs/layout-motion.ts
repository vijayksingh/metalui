import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, hand, knock, outlineOf, partsOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * LAYOUT AND MOTION · click = making room: they shuffle up, and it sits down
 *
 *   rest     a row of four dark cards sat close together, like people on a
 *            bench; a glass card hovers just above the middle of them
 *   hover    the invitation: the two middle cards lean apart, looking up at it
 *   press    they lean further; the glass dips a little
 *
 *   click
 *    0ms      the middle two shuffle aside, one each way, with a little hop
 *   +60ms     each bumps its outer neighbour, who shuffles over too
 *    caught   the gap is open: the glass card drops into it
 *    caught   it lands, and its two new neighbours lean back in against it,
 *             a nudge of welcome, and sit straight
 *
 *   selected  the glass card sat in the row, the others spaced around it
 *   unselect  it rises out; they close the gap again, middle ones first
 *   leave     one quick slide home
 *   must not look like: a bar chart, Lists' card file, Build-up
 *
 * Each card has its own value (`slide`, 0 sat close → 1 shuffled over) and
 * its own `lean`; the outer ones start only when the inner ones reach them.
 * The gap opening (caught, never timed) is what drops the glass, and the
 * landing (caught) is what the neighbours lean in to.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  shuffle: 'the middle two: hand on `slide` (OPEN); the outer two STAGGER later (they are bumped)',
  drop: 'caught when the middle two arrive: `drop` 0 → 1 (OPEN, a little bounce)',
  welcome: 'caught on landing: the middle two lean in (knock on `lean`, PRESS) and the row takes the weight (depth knock)',
}

/* the drawing (24 grid) */
const CARD = { w: 3.6, y: 12.6, h: 6, r: 1.2 } // a dark card: low and square-ish, sat, never a bar
const SAT = [4.1, 8.2, 12.2, 16.3] // sat close: each card's left edge
const SPACED = [1.2, 5.2, 15.2, 19.2] // shuffled over, the gap in the middle
const GLASS = { x: 9, w: 6, h: 8.4, r: 1.6, up: 5.4, down: CARD.y + CARD.h - 8.4 } // the glass card: hovering in front of the row's top, and sat in it (taller than the rest)
const LEAN = { look: 9, press: 13, welcome: 11 } // deg: apart, looking up; leaning back in
const HOP = 0.9 // how high a card hops as it shuffles
const DIP = 0.12 // press: the glass dips this much of the way

const f = (n: number) => n.toFixed(3)
// the card's content, in ink: a picture block and two lines of text (a card in a layout is never blank)
const CONTENT = box(GLASS.x + 1.2, GLASS.up + 1.2, GLASS.w - 2.4, 2.8, 0.6) + box(GLASS.x + 1.2, GLASS.up + 5, GLASS.w - 2.4, 1, 0.5) + box(GLASS.x + 1.2, GLASS.up + 6.6, GLASS.w - 4, 1, 0.5)
const glassAt = (drop: number) => box(GLASS.x, +f(GLASS.up + (GLASS.down - GLASS.up) * drop), GLASS.w, GLASS.h, GLASS.r)

function layoutMotion(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = {
      slide: [M(), M(), M(), M()],
      lean: [M(), M(), M(), M()],
      drop: M(), depth: M(),
    }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, opening: false, landing: false }
    const cards = ['a', 'b', 'c', 'd'].map((c) => partsOf(root, `.fr-b-${c}`))
    const outlineTo = outlineOf(root, glassAt(0))
    const glass = glassOf(root)
    const content = partsOf(root, '.fr-m-content') // its content rides with it
    const paint = () => {
      cards.forEach((els, i) => {
        const s = v.slide[i].get(), x = (SPACED[i] - SAT[i]) * s, y = -HOP * Math.sin(Math.PI * Math.min(1, Math.max(0, s)))
        const cx = SAT[i] + CARD.w / 2, by = CARD.y + CARD.h // each card leans about its own foot
        for (const el of els) el.style.transform = `translate(${f(x)}px,${f(y)}px) translate(${f(cx)}px,${by}px) rotate(${f(v.lean[i].get())}deg) translate(${f(-cx)}px,${-by}px)`
      })
      outlineTo(glassAt(v.drop.get()))
      for (const el of content) el.style.transform = `translate(0px,${f((GLASS.down - GLASS.up) * v.drop.get())}px)`
      glass(v.depth.get() + 0.12 * (1 - Math.min(1, Math.max(0, v.drop.get())))) // hovering: higher off the page
    }
    for (const x of [...v.slide, ...v.lean, v.drop, v.depth]) x.on('change', paint)
    // the gap is open (the middle two have arrived): the glass drops in
    v.slide[1].on('animationComplete', () => {
      if (!st.opening || !st.on) return
      st.opening = false; st.landing = true
      go(v.drop, 1, OPEN, 0.3, opts)
    })
    // it lands: its new neighbours lean back in against it, and sit straight
    v.drop.on('animationComplete', () => {
      if (!st.landing || !st.on) return
      st.landing = false
      knock(v.lean[1], LEAN.welcome, 0, OPEN, 0.35, opts)
      knock(v.lean[2], -LEAN.welcome, 0, OPEN, 0.35, opts)
      knock(v.depth, -0.06, 0, PRESS, 0.4, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now
  const leanApart = (deg: number, t = OPEN) => { go(v.lean[1], -deg, t, 0.3, o); go(v.lean[2], deg, t, 0.3, o) }

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // sat stays sat
    leanApart(0, HOME); go(v.drop, 0, HOME, 0, o)
    for (const s of v.slide) go(s, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: it rises out, and they close up again, the middle ones first
      st.on = false; st.opening = false; st.landing = false
      go(v.drop, 0, OPEN, 0.2, o)
      setTimeout(() => {
        if (st.on) return
        hand(v.slide[1], 0, OPEN, o, { stick: 0.1, tug: 0.1, over: 0.03 }); hand(v.slide[2], 0, OPEN, o, { stick: 0.1, tug: 0.1, over: 0.03 })
        setTimeout(() => { if (!st.on) { hand(v.slide[0], 0, OPEN, o, { stick: 0.05 }); hand(v.slide[3], 0, OPEN, o, { stick: 0.05 }) } }, STAGGER * o.slow)
      }, STAGGER * 2 * o.slow)
      leanApart(LEAN.look)
      return
    }
    if (st.opening || st.landing) return
    leanApart(LEAN.look) // the middle two lean apart, looking up at it
    go(v.drop, 0, OPEN, 0.3, o)
    return
  }
  if (to === 'press') { if (!st.on) { leanApart(LEAN.press, PRESS); go(v.drop, DIP, PRESS, 0, o) }; return }
  if (to === 'on') {
    if (st.on) return // the release of a press on the sat row
    st.on = true
    if (o.now) { for (const s of v.slide) s.jump(1); for (const l of v.lean) l.jump(0); v.drop.jump(1); return }
    st.opening = true
    // the middle two shuffle aside, sitting up straight as they go; each bumps its neighbour along
    leanApart(0)
    const grip = { stick: 0.12, tug: 0.12, over: 0.05, vary: 0.15 }
    hand(v.slide[1], 1, OPEN, o, grip); hand(v.slide[2], 1, OPEN, o, grip)
    setTimeout(() => {
      if (!st.on) return
      hand(v.slide[0], 1, OPEN, o, grip); hand(v.slide[3], 1, OPEN, o, grip)
      knock(v.lean[0], -6, 0, PRESS, 0.4, opts); knock(v.lean[3], 6, 0, PRESS, 0.4, opts) // bumped
    }, STAGGER * 2 * o.slow)
  }
}

const LAYOUT_MOTION: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: layoutMotion,
}

// a row of four dark cards sat close, a glass card hovering above the middle of them
export const icon: Icon = {
  drawing: {
    back: ['a', 'b', 'c', 'd'].map((cls, i) => ({ d: box(SAT[i], CARD.y, CARD.w, CARD.h, CARD.r), cls })),
    glass: glassAt(0),
    marks: [{ d: CONTENT, cls: 'content' }],
  },
  act: LAYOUT_MOTION,
}

void TIMING
