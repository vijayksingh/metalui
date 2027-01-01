import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, knock, rigOf, M, home, hand } from '../kit'
import type { Icon } from '../types'
import type { Timing } from '../time'

/* ─────────────────────────────────────────────────────────
 * FLIPBOOK · click = a still drawing becomes motion: a flipbook
 *
 *   rest     a page (the glass) with a ball drawn at its low left, over
 *            two dark pages fanned out behind it (the back). The top
 *            page's right edge is lifted under a thumb: a sliver of its
 *            underside curls back over it, so the still icon says
 *            "pages you flip"
 *   hover    the thumb lifts the edge further; the stack fans wider
 *   press    held up under the thumb
 *
 *   click
 *      0ms   the strain: the thumb pulls the edge back, the pages held
 *     80ms   the first page goes. A page turns as paper does: a straight
 *            fold runs from the thumb's edge to the spine; left of it the
 *            page still lies flat with its underside curled back over it,
 *            right of it the next page shows, with the ball drawn a step
 *            further on
 *    80–380  four pages, the next let go before the last has gone, so two
 *            are in the air at once, unevenly as a thumb lets them slip.
 *            The ball only ever moves where a page uncovers it: the
 *            flipping is what makes it hop up, over and down
 *    380ms   the last page is down: the thumb lets go, the stack falls
 *            flat, the ball lands with a squash
 *
 *   selected  the ball at the right, on its landing
 *   press while selected  the page gives; the ball stays
 *   unselect  the thumb riffles back: the folds run the other way and
 *             the ball hops home
 *   leave     one quick slide home
 *   must not look like: an e-reader's corner curl (that is Stickers), a
 *             calendar, a document, one stiff page swinging on a hinge
 *
 * One driver, `riffle` (0 → 1): page k turns over its own stretch of it,
 * and every fold, flap and ball is cut from where the folds are. A page
 * on the stack is the same glass as the top one, so the glass never
 * changes shape: only the folds move. The thumb (`thumb`) is how far in
 * the top page's edge is lifted; it also fans the stack.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  strain: 0, // ms: the thumb pulls the edge back (hand on riffle, its stick)
  first: 80, // ms: the first page goes (the hand's strain gives)
  pages: [80, 380], // ms: four pages, overlapping, unevenly let go
  down: 380, // ms: the riffle reaches its end (caught there, not a timer): the thumb lets go, the ball lands
}

/* the drawing (24 grid) */
const PAGE = { x: 2.6, y: 3.2, w: 14.2, h: 14.2, r: 2.6 } // a page: the glass
/* the thumb riffles from the bottom corner, so a fold leans: it runs across the page along N's normal, the bottom
   leading, and every fold, band and flap is measured along N */
const LEAN = 24 // degrees the folds lean from upright
const N = { x: Math.cos((LEAN * Math.PI) / 180), y: Math.sin((LEAN * Math.PI) / 180) } // toward the thumb's corner
const T = { x: -N.y, y: N.x } // along a fold
const MID_Y = PAGE.y + PAGE.h / 2
const ARC = 10 // points per rounded corner: smooth at 144 px

/* the thumb: how far in from the edge the top page is lifted */
const THUMB = { rest: 1.3, hover: 2.2, press: 2.7, strain: 3.1 }
const LIE = 0.7 // a curled part is seen foreshortened: its underside shows this share of its width
const BOW = 0.35 // paper bends: the free edge's middle reaches this much further than its corners
const FLARE = 0.1 // the free edge comes toward the eye: it is seen this much taller
const UNDERSIDE = 0.86 // the underside of a page, a shade greyer than its face
const ROLL: [number, string, number][] = [[0, 'black', 0.16], [0.45, 'black', 0]] // the crease's shade, gone by the curl's middle (a white tip made it a rod)

/* the stack: two pages under the top one, stepped out to the right and down and turned a little about the spine's
   top, so the steps fan wider toward the thumb's corner; the thumb fans them further */
const STEP = { x: 2, y: 1.6 }
const STEP_THUMB = 0.14 // the right step widens this much per unit of thumb
const FAN = { rest: 1.0, thumb: 0.25 } // degrees each page turns past the one above, and this more per unit of thumb
const GAP = 0.9 // the line of light between one page's edge and the next

/* the ball drawn on the pages: a hop up, over and down to the right, one pose per page */
const PAGES = 4 // pages that turn: five poses
const BALL = 1.9
const FLOOR = 15.9 // the bottom of the ball on the ground
const FROM_X = 5.9, TO_X = 12.6
const HOP = 4.7
const STRETCH = 0.12 // the drawn poses in the air are a little stretched
const SQUASH = 0.28 // the landing's squash
const SPREAD = 0.7 // a squashed ball widens this much of what it loses in height

/* the riffle: page k turns over [start_k, start_k + TURN] of it */
const TURN = 0.36 // one page's share of the riffle: with the starts below, two pages are in the air at once
const SPACING = (1 - TURN) / (PAGES - 1)
const UNEVEN = 0.05 // each start is moved by up to this, at random: a thumb, not a motor
const RIFFLE: Timing = { ui: 'popover', phase: 'in' } // 8 frames, which hand stretches ×1.6: ~430 ms
const GRIP_RIFFLE = { stick: 0.18, tug: 0.16, over: 0, vary: 0.15 } // the strain, a quick first slip, then uneven
const GRIP_BACK = { stick: 0.08, tug: 0.12, over: 0, vary: 0.15 }
const GRIP_THUMB = { stick: 0.25, tug: 0.25, over: 0.08, vary: 0.15 }
const LET_GO = 0.45 // the stack falling flat when the thumb lets go: nothing holds it
const LANDED = -0.15 // the glass pressed onto the stack as the last page comes down
const PRESSED = -0.08
const GIVE = -0.12

const f = (n: number) => n.toFixed(3)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
type P = { x: number; y: number }
const path = (pts: P[]) => (pts.length < 3 ? '' : 'M' + pts.map((p) => `${f(p.x)} ${f(p.y)}`).join('L') + 'Z')

/** a rounded box's outline, clockwise from the top left */
const rounded = ({ x, y, w, h, r }: { x: number; y: number; w: number; h: number; r: number }): P[] => {
  const pts: P[] = []
  const corner = (cx: number, cy: number, from: number) => {
    for (let i = 0; i <= ARC; i++) {
      const a = ((from + (90 * i) / ARC) * Math.PI) / 180
      pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) })
    }
  }
  corner(x + r, y + r, 180)
  corner(x + w - r, y + r, 270)
  corner(x + w - r, y + h - r, 0)
  corner(x + r, y + h - r, 90)
  return pts
}
const SHAPE = rounded(PAGE)
const GROWN = rounded({ x: PAGE.x - GAP, y: PAGE.y - GAP, w: PAGE.w + 2 * GAP, h: PAGE.h + 2 * GAP, r: PAGE.r + GAP })
const GLASS = path(SHAPE)
const along = (p: P) => p.x * N.x + p.y * N.y // how far toward the thumb's corner
const across = (p: P) => p.x * T.x + p.y * T.y
const EDGE = Math.max(...SHAPE.map(along)) // the thumb's corner
const SPINE = Math.min(...SHAPE.map(along)) // the far corner, by the spine: a fold that reaches it has gone
const MID_T = across({ x: PAGE.x + PAGE.w / 2, y: MID_Y }), HALF_T = PAGE.h / 2 + 2 // the page's middle along a fold, and its half-length

/** the part of a polygon inside a convex, clockwise one (Sutherland–Hodgman) */
const inside = (pts: P[], clip: P[]): P[] => {
  let out = pts
  for (let i = 0; i < clip.length && out.length; i++) {
    const a = clip[i], b = clip[(i + 1) % clip.length]
    const side = (p: P) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
    const src = out
    out = []
    for (let j = 0; j < src.length; j++) {
      const p = src[j], q = src[(j + 1) % src.length], sp = side(p), sq = side(q)
      if (sp >= 0) out.push(p)
      if (sp >= 0 !== sq >= 0) { const t = sp / (sp - sq); out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }) }
    }
  }
  return out
}
/** the band of the grid between two folds at a and b (measured along N) */
const at = (a: number, t: number): P => ({ x: a * N.x + t * T.x, y: a * N.y + t * T.y })
const band = (a: number, b: number): P[] => [at(a, -60), at(b, -60), at(b, 60), at(a, 60)]

/** the ball as drawn on page i (0 … PAGES), squashed by q */
const ballOf = (i: number, q: number): P[] => {
  const t = i / PAGES
  const air = i > 0 && i < PAGES && i !== PAGES / 2 ? STRETCH : 0
  const ry = BALL * (1 + air - q), rx = BALL * (1 - air * 0.6 + q * SPREAD)
  const cx = FROM_X + (TO_X - FROM_X) * t
  const cy = FLOOR - BALL - HOP * 4 * t * (1 - t) + (BALL - ry) // a squashed ball stays on the ground
  return Array.from({ length: 24 }, (_, k) => {
    const a = (k / 24) * Math.PI * 2
    return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) }
  })
}

/** page k of the stack (1, 2) under a thumb of b: stepped out and turned about the spine's top */
const stackPage = (k: number, b: number) => (p: P): P => {
  const a = (k * (FAN.rest + FAN.thumb * b) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
  const dx = p.x - PAGE.x, dy = p.y - PAGE.y
  return { x: PAGE.x + dx * c - dy * s + k * (STEP.x + STEP_THUMB * b), y: PAGE.y + dx * s + dy * c + k * STEP.y }
}
/** the stack: the near page whole, the far one cut back by the near one and a line of light round it */
const stackOf = (b: number) => {
  const far = SHAPE.map(stackPage(2, b))
  const hole = inside(GROWN.map(stackPage(1, b)), far).reverse() // kept inside the far page (a hole past its edge would fill), wound the other way
  return { near: path(SHAPE.map(stackPage(1, b))), far: path(far) + path(hole) }
}

/** where each page's fold is, given how far each has turned (0 … 1) and the thumb */
const foldsOf = (turned: number[], thumb: number) =>
  turned.map((p, k) => {
    // a page not yet going is lifted by the thumb once it is the top one (the page above it has started)
    const lifted = k === 0 ? 1 : clamp(turned[k - 1] * 3)
    const from = EDGE - thumb * lifted
    const e = p * p * (3 - 2 * p) // let go, it gathers speed, then slows into the spine
    return from - (from - SPINE) * e
  })

/** a page's underside, curled back over it from its fold at x */
const flapOf = (x: number) => {
  const lifted = EDGE - x
  if (lifted < 0.02 || x - SPINE < 0.02) return { pts: [] as P[], w: 0 }
  const w = LIE * Math.min(lifted, x - SPINE) // grows as the page lifts, and goes as it reaches the spine
  const pts = inside(SHAPE, band(x, EDGE + 1)).map((p) => {
    const u = (along(p) - x) / lifted // 0 at the fold, 1 at the free edge
    const t = across(p) - MID_T, v = clamp(t / HALF_T, -1, 1)
    return at(x - w * u * (1 + BOW * (1 - v * v)), MID_T + t * (1 + FLARE * u))
  })
  return { pts, w }
}

/** everything the folds cut: each pose of the ball in the band its page shows through, each turning page's underside */
const frameOf = (turned: number[], thumb: number, squash: number) => {
  const folds = foldsOf(turned, thumb)
  const edges = [-100, ...folds, 100] // page i shows between edges[i] and edges[i + 1]
  const balls = Array.from({ length: PAGES + 1 }, (_, i) => path(inside(ballOf(i, i === PAGES ? squash : 0), band(edges[i], edges[i + 1]))))
  const flaps = folds.map((x, k) => {
    const { pts, w } = flapOf(x)
    // a later page's underside lies under the pages still above it: cut it back to where they have gone
    // it lies back over its own page, so never past the page's outline; a later page's lies under the pages still above it
    const own = inside(pts, SHAPE)
    const cut = k === 0 ? own : inside(own, band(folds[k - 1], 100))
    return { d: path(cut), from: x, to: x - w }
  })
  return { balls, flaps }
}

/** where each page is in a riffle at r, for one set of starts */
const turnedAt = (r: number, starts: number[]) => starts.map((s) => clamp((r - s) / TURN))
const startsOf = () => Array.from({ length: PAGES }, (_, k) => (k === 0 ? 0 : clamp(k * SPACING + (Math.random() * 2 - 1) * UNEVEN, 0, 1 - TURN)))
const EVEN = Array.from({ length: PAGES }, (_, k) => k * SPACING)

const REST = frameOf(turnedAt(0, EVEN), THUMB.rest, 0)
const STACK_REST = stackOf(THUMB.rest)

function techniques(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { riffle: M(), thumb: M(THUMB.rest), squash: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, pressed: false, riffling: false, starts: EVEN }
    const balls = Array.from({ length: PAGES + 1 }, (_, i) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-ball${i}`)])
    const nears = [...root.querySelectorAll<SVGPathElement>('.fr-b-near')], fars = [...root.querySelectorAll<SVGPathElement>('.fr-b-far')]
    // each page's underside: the page's paper a shade greyer, with the curl's shade over it. Both come in as a page lifts
    // and go as it lies back: at rest it is the drawing's own white
    const NS = 'http://www.w3.org/2000/svg'
    const flaps = Array.from({ length: PAGES }, (_, k) => {
      const g = root.querySelector<SVGGElement>(`.fr-m-flap${k}`)
      const face = g?.querySelector('path') ?? null
      const shadow = g?.style.filter ?? ''
      const grad = document.createElementNS(NS, 'linearGradient')
      grad.id = `fr-tq-${k}-${Math.random().toString(36).slice(2, 8)}`
      grad.setAttribute('gradientUnits', 'userSpaceOnUse')
      for (const [at, color, a] of ROLL) {
        const stop = document.createElementNS(NS, 'stop')
        stop.setAttribute('offset', String(at)); stop.setAttribute('stop-color', color); stop.setAttribute('stop-opacity', String(a))
        grad.appendChild(stop)
      }
      root.appendChild(grad)
      const shade = document.createElementNS(NS, 'path')
      shade.setAttribute('fill', `url(#${grad.id})`)
      g?.appendChild(shade)
      return { g, face, shade, grad, shadow }
    })
    const glass = glassOf(root)
    const paint = () => {
      const thumb = Math.max(0, v.thumb.get())
      const fr = frameOf(turnedAt(clamp(v.riffle.get()), st.starts), thumb, v.squash.get())
      fr.balls.forEach((d, i) => { for (const e of balls[i]) e.setAttribute('d', d) })
      const dark = clamp(Math.abs(thumb - THUMB.rest) * 6 + v.riffle.get() * 6)
      fr.flaps.forEach((fl, k) => {
        const { g, face, shade, grad, shadow } = flaps[k]
        if (g) g.style.filter = `brightness(${f(1 - (1 - UNDERSIDE) * dark)}) ${shadow}`
        shade.setAttribute('opacity', f(dark))
        face?.setAttribute('d', fl.d); shade.setAttribute('d', fl.d)
        const a = at(fl.from, MID_T), b = at(fl.to, MID_T)
        grad.setAttribute('x1', f(a.x)); grad.setAttribute('y1', f(a.y)); grad.setAttribute('x2', f(b.x)); grad.setAttribute('y2', f(b.y))
      })
      const sd = stackOf(thumb)
      for (const e of nears) e.setAttribute('d', sd.near)
      for (const e of fars) e.setAttribute('d', sd.far)
      glass(0.04 * (thumb - THUMB.rest) + v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the last page is down: the thumb lets go, the stack falls flat, the ball lands
    v.riffle.on('change', (x) => {
      if (!st.riffling || x < 1 - 1e-3) return
      st.riffling = false
      v.riffle.jump(1)
      go(v.thumb, 0, PRESS, LET_GO, opts)
      knock(v.squash, SQUASH, 0, PRESS, 0.5, opts)
      knock(v.depth, LANDED, 0, PRESS, 0.4, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now
  const wasPressed = st.pressed
  st.pressed = to === 'press'

  if (home(to)) {
    st.on = false; st.riffling = false
    go(v.riffle, 0, HOME, 0, o); go(v.thumb, THUMB.rest, HOME, 0, o); go(v.depth, 0, HOME, 0, o); go(v.squash, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the thumb riffles back, the folds run the other way, the ball hops home
      st.on = false; st.riffling = false; st.starts = startsOf()
      go(v.squash, 0, PRESS, 0, o)
      hand(v.thumb, THUMB.hover, PRESS, o, GRIP_THUMB)
      hand(v.riffle, 0, RIFFLE, o, GRIP_BACK)
      return
    }
    if (wasPressed) return // between the press and the click: the edge stays held up
    if (v.riffle.get() > 0.01) return // still riffling home
    hand(v.thumb, THUMB.hover, PRESS, o, GRIP_THUMB)
    return
  }
  if (to === 'press') {
    if (st.on) { go(v.depth, GIVE, PRESS, 0, o); return }
    hand(v.thumb, THUMB.press, PRESS, o, GRIP_THUMB)
    go(v.depth, PRESSED, PRESS, 0, o)
    return
  }
  if (to === 'on') {
    go(v.depth, 0, OPEN, 0.3, o)
    if (st.on) return // the release of a press on the selected icon
    st.on = true
    if (o.now) { st.riffling = false; v.riffle.jump(1); v.thumb.jump(0); v.squash.jump(0); return }
    st.starts = startsOf(); st.riffling = true
    hand(v.thumb, THUMB.strain, PRESS, o, GRIP_THUMB)
    hand(v.riffle, 1, RIFFLE, o, GRIP_RIFFLE)
  }
}

const TECHNIQUES: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: techniques,
}

// a flipbook: the top page (glass) with a ball drawn on it, its edge lifted under a thumb, over two dark pages fanned out behind
export const icon: Icon = {
  drawing: {
    back: [{ d: STACK_REST.far, cls: 'far' }, { d: STACK_REST.near, cls: 'near' }],
    glass: GLASS,
    marks: [
      // the ball, one pose per page, each shown only where its page is uncovered
      ...REST.balls.map((d, i) => ({ d, cls: `ball${i}` })),
      // the turning pages' undersides, the first page's on top
      ...REST.flaps.map((fl, k) => ({ d: fl.d, cls: `flap${k}`, free: true, light: true })).reverse(),
    ],
  },
  act: TECHNIQUES,
}

void TIMING
