import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, partsOf, go, knock, outlineOf, rigOf, M, home, hand, sway } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * STICKERS · click = the sticker comes off the sheet
 *
 *   rest     a die-cut sticker (glass, a small star drawn on it so it
 *            reads as a sticker) on a dark backing sheet: a sticker sheet.
 *            Its corner rests a hair off the sheet, a quiet version of the
 *            peel, so the still icon says sticker at 24 px
 *   hover    one corner lifts a little: ready to peel
 *   press    the corner held up under the finger, the backing shows
 *            under it
 *
 *   click
 *      0ms   the corner curls back across the sticker (the payoff)
 *    120ms   the sticker lifts off the sheet; the backing's empty
 *            die-cut slot is left behind (the same outline, on the dark
 *            sheet)
 *    300ms   it lands back down a little to one side, stuck, with a
 *            small press (the landing is caught, not timed: the carry
 *            is aimed past it, so it arrives moving)
 *
 *   selected  the sticker stuck down beside its empty slot
 *   press while selected  the sticker gives; it stays stuck
 *   unselect  it peels back up and returns into its slot
 *   leave     one quick slide home
 *   must not look like: an e-reader page curl; a folded corner (a
 *            bookmark)
 *
 * The curl is the sticker's own outline folded back along a fold line
 * that one driver (curl) moves in from the corner; the outline is
 * rebuilt every frame (outlineOf), never scaled. The flat part is the
 * glass; the folded part is its underside, a slightly greyer face laid
 * back over it. Every part of the one shape moves on that one driver.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  curl: 0, // ms: the corner curls back across the sticker
  lift: 120, // ms: the sticker lifts off the sheet (on the click: when the curl comes all the way back, caught there, not a timer; on unselect: after the peel, on its own timer)
  land: 300, // ms: it lands beside its slot (where the carry's spring puts it; caught by the sheet, not a timer)
}

/* the drawing (24 grid) */
const SHEET = box(4.5, 2.5, 17, 17, 2.5) // the dark backing sheet
// the die-cut sticker at rest, in the sheet's lower left corner: the sheet's empty top and right peek out from behind it, as the family's backs do
const STICKER = { x: 5.3, y: 6.7, w: 12.3, h: 12.3, r: 3.4 }
const CX = STICKER.x + STICKER.w / 2, CY = STICKER.y + STICKER.h / 2 // its middle
const CORNER = { x: STICKER.x + STICKER.w, y: STICKER.y + STICKER.h } // the corner that peels: bottom right
const N = { x: Math.SQRT1_2, y: Math.SQRT1_2 } // the corner's diagonal, out toward it
const APEX = STICKER.r * (Math.SQRT2 - 1) // how far in from the box's corner the rounded corner's tip is
const ARC = 10 // points per rounded corner: smooth at 144 px
const STAR = { r: 3, inner: 1.25, w: 0.9 } // the drawn mark: a small rounded star
const SLOT_INSET = 0.25 // the slot's cut line sits just inside the sticker's outline

/* the curl: how far the fold line has come in from the corner's tip, and how flat the flap lies */
const FOLD_REST = 1.5 // rest: the corner already a hair off the sheet, so the still icon says sticker (a quiet version of the peel, as Sound rests on a quiet wave)
const FOLD_HOVER = 2.8 // hover: the corner lifts a little
const FOLD_PRESS = 3.5 // press: held up under the finger
const FOLD_BACK = 5.8 // click: curled back across the sticker, the fold short of its middle so the star still shows
const FLAP_UP = 0.45 // a corner just lifted stands up toward the eye: its flap is seen short
const FLAP_DOWN = 0.62 // curled right back it still stands off the sticker: a curl, never pressed flat into a crease (a folded corner)
const REST_CURL = FOLD_REST / FOLD_BACK
const CURL_PAST = 0.25 // the curl is aimed this far past curled-back, so it arrives moving, and the moment it gets there is what frees the sticker
const HANG = 0.45 // carried, the curl eases to this much: the sticker hangs from its corner
const UNDERSIDE = 0.8 // the underside's paper, greyer than the glass's face
const ROLL: [number, string, number][] = [[0, 'black', 0.3], [0.5, 'black', 0], [1, 'white', 0.35]] // the curl's shade, bend to tip
const SLOT_SHOW = 0.5 // how much of the slot shows under a fully curled corner, before the sticker leaves

/* the carry: the sticker lifted off and laid down to one side */
const LAND = { x: 3.9, y: -4.1, rot: -6 } // where it lands: up in the sheet's empty corner, stuck down at a hand's tilt, beside its slot
const PAST = 0.3 // the carry aims this far past the landing (in carries), so it lands moving and the sheet stops it
const RAISE = 0.8 // at the top of the carry it is this much nearer the eye (up and left, as the light falls)
const AIRBORNE = 0.2 // the glass's depth at the top of the carry (more and the sheet washes out)
const SEP = 3 // grid units off its slot for the slot to show in full
/* the hand that peels it (kit: THE HAND) */
const GRIP_PEEL = { stick: 0.38, tug: 0.22, over: 0, vary: 0.15 } // the glue holds a long beat, then lets go
const GRIP_LIFT = { stick: 0.3, tug: 0.35, over: 0.06, vary: 0.15 } // a fingernail working the corner up
const GRIP_CARRY = { stick: 0.08, tug: 0.08, over: 0.03, vary: 0.12 } // carried across, not flown
const SWAY = 6 // degrees the carried sticker sways as it goes
const PRESSED = -0.18 // the glass pressed onto the sheet: the landing's small press, and a press while stuck
const GIVE = -0.12 // press while selected: the sticker gives

const f = (n: number) => n.toFixed(3)
type P = { x: number; y: number }

/** the sticker's outline as points, clockwise from the top left */
const outline = (): P[] => {
  const { x, y, w, h, r } = STICKER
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
const SHAPE = outline()

/** how far a point is in from the peeling corner, along its diagonal */
const inFrom = (p: P) => (CORNER.x - p.x) * N.x + (CORNER.y - p.y) * N.y

/** the outline cut by the fold line at depth t: the side kept (`keep(s)` true) */
const cut = (pts: P[], t: number, flat: boolean): P[] => {
  const keep = (p: P) => (flat ? inFrom(p) >= t : inFrom(p) <= t)
  const out: P[] = []
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length]
    const ka = keep(a), kb = keep(b)
    if (ka) out.push(a)
    if (ka !== kb) {
      const sa = inFrom(a), sb = inFrom(b)
      const u = (t - sa) / (sb - sa)
      out.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u })
    }
  }
  return out
}

/** where the sticker is: carried by (dx, dy) and turned by rot about its middle */
const place = (dx: number, dy: number, rot: number) => {
  const a = (rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
  return (p: P): P => ({ x: CX + (p.x - CX) * c - (p.y - CY) * s + dx, y: CY + (p.x - CX) * s + (p.y - CY) * c + dy })
}
const path = (pts: P[]) => (pts.length < 3 ? '' : 'M' + pts.map((p) => `${f(p.x)} ${f(p.y)}`).join('L') + 'Z')

/** the sticker with its corner curled by c (0 flat, 1 curled back across), placed */
const stickerAt = (c: number, at: (p: P) => P) => {
  const t = APEX + c * FOLD_BACK // the fold line's depth from the corner
  const lie = FLAP_UP + (FLAP_DOWN - FLAP_UP) * Math.min(1, c) // how flat the flap lies back
  const flat = c <= 0.001 ? SHAPE : cut(SHAPE, t, true)
  // the flap: the corner reflected over the fold line, seen shorter while it stands up
  const flap = c <= 0.001 ? [] : cut(SHAPE, t, false).map((p) => {
    const s = inFrom(p)
    const back = t + lie * (t - s) - s // how far further in it comes
    return { x: p.x - back * N.x, y: p.y - back * N.y }
  })
  // the bend and the tip, for the flap's shading: the bend in shadow, the tip catching the light
  const bend = at({ x: CORNER.x - t * N.x, y: CORNER.y - t * N.y })
  const reach = t + lie * (t - APEX)
  const tip = at({ x: CORNER.x - reach * N.x, y: CORNER.y - reach * N.y })
  return { glass: path(flat.map(at)), flap: path(flap.map(at)), bend, tip }
}
const AT_REST = stickerAt(REST_CURL, place(0, 0, 0))
const GLASS = AT_REST.glass

/** the small star printed on the sticker */
const star = () => {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const a = (-90 + 36 * i) * (Math.PI / 180)
    const r = i % 2 ? STAR.inner : STAR.r
    pts.push(`${f(CX + r * Math.cos(a))} ${f(CY + 0.25 + r * Math.sin(a))}`) // nudged down: a star's weight sits above its box middle
  }
  return 'M' + pts.join('L') + 'Z'
}

function stickers(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { curl: M(REST_CURL), carry: M(), depth: M(), tilt: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, pressed: false, peeling: false, landing: false, returning: false, timer: 0 as ReturnType<typeof setTimeout> | 0 }
    const outlineTo = outlineOf(root, GLASS)
    const flapGroup = root.querySelector<SVGGElement>('.fr-m-flap')
    const flap = flapGroup?.querySelector('path')
    // the underside: the same paper, a shade greyer, its shadow kept
    const shadow = flapGroup?.style.filter ?? ''
    // the roll: a shade over the flap, deepest along the bend, gone by its middle, a little light at the tip.
    // Both come in as the corner lifts and go as it lies back: at rest it is the drawing's own white
    const shadeId = `fr-stk-${Math.random().toString(36).slice(2, 8)}`
    const NS = 'http://www.w3.org/2000/svg'
    const grad = document.createElementNS(NS, 'linearGradient')
    grad.id = shadeId
    grad.setAttribute('gradientUnits', 'userSpaceOnUse')
    for (const [at, color, a] of ROLL) {
      const stop = document.createElementNS(NS, 'stop')
      stop.setAttribute('offset', String(at)); stop.setAttribute('stop-color', color); stop.setAttribute('stop-opacity', String(a))
      grad.appendChild(stop)
    }
    root.appendChild(grad)
    const shade = document.createElementNS(NS, 'path')
    shade.setAttribute('fill', `url(#${shadeId})`)
    flapGroup?.appendChild(shade)
    const markEls = partsOf(root, '.fr-m-star')
    // the slot: the sheet's die-cut line where the sticker was, in the paper's own colour
    const paper = flap?.getAttribute('fill') ?? 'currentColor'
    const slot = partsOf(root, '.fr-b-slot')
    for (const el of slot) {
      el.setAttribute('fill', paper); el.setAttribute('fill-opacity', '0.08')
      el.setAttribute('stroke', paper); el.setAttribute('stroke-opacity', '0.6'); el.setAttribute('stroke-width', '0.5')
      el.setAttribute('opacity', '0')
    }
    const glass = glassOf(root)
    const paint = () => {
      const k = v.carry.get(), c = Math.max(0, v.curl.get())
      const up = Math.sin(Math.PI * Math.min(1, Math.max(0, k))) // the carry's arc: off the sheet in the middle
      const dx = LAND.x * k - RAISE * up, dy = LAND.y * k - RAISE * up, rot = LAND.rot * k + v.tilt.get()
      const s = stickerAt(c, place(dx, dy, rot))
      outlineTo(s.glass)
      flap?.setAttribute('d', s.flap)
      shade.setAttribute('d', s.flap)
      grad.setAttribute('x1', f(s.bend.x)); grad.setAttribute('y1', f(s.bend.y)); grad.setAttribute('x2', f(s.tip.x)); grad.setAttribute('y2', f(s.tip.y))
      for (const el of markEls) el.style.transform = `translate(${f(dx)}px,${f(dy)}px) translate(${CX}px,${CY}px) rotate(${f(rot)}deg) translate(${-CX}px,${-CY}px)`
      const peeled = Math.max(0, Math.min(1, c) - REST_CURL) / (1 - REST_CURL) // how far past its resting curl the corner is up
      const shown = Math.min(1, Math.max(peeled * SLOT_SHOW, Math.hypot(dx, dy) / SEP))
      for (const el of slot) el.setAttribute('opacity', f(shown))
      const dark = Math.min(1, peeled * 6)
      if (flapGroup) flapGroup.style.filter = `brightness(${f(1 - (1 - UNDERSIDE) * dark)}) ${shadow}`
      shade.setAttribute('opacity', f(dark))
      glass(AIRBORNE * up + v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // curled all the way back, the corner has pulled the sticker free: that moment lifts it off and carries it
    v.curl.on('change', (c) => {
      if (!st.peeling || c < 1) return
      st.peeling = false
      st.landing = true
      v.curl.jump(1)
      go(v.curl, HANG, OPEN, 0, opts)
      // carried by a hand: an uneven pull, a little sway, not a spring's clean arc
      hand(v.carry, 1 + PAST, OPEN, opts, GRIP_CARRY)
      sway(v.tilt, SWAY, OPEN, opts)
    })
    // the sheet stops the carry: it lands, stuck, with a small press that lays the corner flat
    v.carry.on('change', (k) => {
      const landed = st.landing && k >= 1, home = st.returning && k <= 0
      if (!landed && !home) return
      st.landing = st.returning = false
      v.carry.jump(landed ? 1 : 0)
      go(v.curl, landed ? 0 : REST_CURL, PRESS, 0.3, opts) // stuck down flat; back in its slot, its corner as it was
      knock(v.depth, PRESSED, 0, PRESS, 0.4, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now
  const later = (ms: number, beat: () => void) => { st.timer = setTimeout(beat, ms * o.slow) }
  if (st.timer) { clearTimeout(st.timer); st.timer = 0 }
  if (to !== 'on' && to !== 'press') st.landing = st.peeling = false
  const wasPressed = st.pressed
  st.pressed = to === 'press'

  if (home(to)) {
    st.on = false; st.returning = false
    go(v.curl, REST_CURL, HOME, 0, o); go(v.carry, 0, HOME, 0, o); go(v.depth, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: it peels back up, and is carried back into its slot
      st.on = false
      if (o.now) { v.carry.jump(0); v.curl.jump(FOLD_HOVER / FOLD_BACK); return }
      go(v.curl, HANG, PRESS, 0.2, o)
      later(TIMING.lift, () => { st.returning = true; hand(v.carry, -PAST, OPEN, opts, GRIP_CARRY); sway(v.tilt, SWAY, OPEN, opts) })
      return
    }
    if (wasPressed) return // the hover between a press and the click: hold the corner up for the curl
    if (st.returning || v.carry.get() > 0.01) return // still going home into its slot
    hand(v.curl, FOLD_HOVER / FOLD_BACK, PRESS, o, GRIP_LIFT) // a fingernail picking at the corner
  }
  if (to === 'press') {
    if (st.on) { go(v.depth, GIVE, PRESS, 0, o); return } // stuck down: it gives, and stays
    hand(v.curl, FOLD_PRESS / FOLD_BACK, PRESS, o, GRIP_LIFT)
  }
  if (to === 'on') {
    go(v.depth, 0, OPEN, 0.3, o)
    const was = st.on
    st.on = true
    if (o.now) { st.landing = st.peeling = false; v.carry.jump(1); v.curl.jump(0); return }
    if (was) return // the release of a press on the stuck sticker: it stays where it is
    // the payoff: the corner curls back across the sticker; arriving, it pulls the sticker off (above)
    st.peeling = true
    // the peel: the glue holds, then gives with a tug, and the corner comes back fast
    hand(v.curl, 1 + CURL_PAST, OPEN, o, GRIP_PEEL)
  }
}

const STICKERS: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: stickers,
}

// a die-cut sticker (glass) with a star on it, on its dark backing sheet; the sheet's slot under it
export const icon: Icon = {
  drawing: {
    back: [
      SHEET,
      // the die-cut slot the sticker sits in: unseen until it is peeled away
      { d: box(STICKER.x + SLOT_INSET, STICKER.y + SLOT_INSET, STICKER.w - SLOT_INSET * 2, STICKER.h - SLOT_INSET * 2, STICKER.r - SLOT_INSET), cls: 'slot' },
    ],
    glass: GLASS,
    marks: [
      // the star, cut to the glass, so the part of it on a curled-back corner goes with the corner
      { d: star(), w: STAR.w, solid: true, cls: 'star', clip: true },
      // the curled corner's underside, laid back over the sticker
      { d: AT_REST.flap, cls: 'flap', free: true, light: true },
    ],
  },
  act: STICKERS,
}
