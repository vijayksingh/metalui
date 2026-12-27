import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, partsOf, go, outlineOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * TRANSITION · click = the same element becomes the next screen
 *
 * Good transitions keep continuity: one thing on this screen grows into
 * the next screen, with no cut (a shared-element, or hero, transition).
 * One shape is the thumbnail and the hero: its rectangle and its corner
 * radius are drawn from one driver, rebuilt every frame (never scaled:
 * its corners would distort). The rows leaving and the title arriving
 * are worked out from that same driver, never their own timers.
 *
 * rest     a screen (glass) with a short list; the first row has a dark
 *          thumbnail. A darker screen sits behind the glass, so the glass
 *          has something to frost (glass needs the dark)
 * hover    the thumbnail lifts a little toward you
 * press    it gives under the finger
 *
 * click
 *    0ms   the rows below begin to slide away and fade
 *   60ms   the thumbnail grows and moves up, its corners rounding into
 *          the hero's
 *  360ms   it lands as the next screen's hero, filling the top; its
 *          title line (the row's own line) arrives under it
 *
 * selected  the next screen: the hero on top, a title, a line
 * press while selected  the glass gives; the next screen stays
 * unselect  the hero shrinks back into its row; the rows return
 * leave     one quick slide home
 *
 * must not look like: one screen sliding over another; a fade
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  rows: 0, // ms: the rows start leaving on the click (the driver's first motion)
  hero: 60, // ms: the thumbnail starts to grow: HERO_FROM of the driver, a beat behind the rows
  land: 360, // ms: the hero lands: the driver's OPEN spring (11 f) arriving
}

const G = { x: 3.5, y: 2.5, w: 13, h: 17.5, r: 3 } // the screen: the glass, a phone's proportions
const BEHIND = { dx: 3.5, dy: 2 } // the darker screen behind, down and to the right, so the glass sits on it
const MID = { x: G.x + G.w / 2, y: G.y + G.h / 2 } // the glass's middle, about which it gives

type Rect = { x: number; y: number; w: number; h: number; r: number }
const THUMB: Rect = { x: 5.6, y: 7.8, w: 3.6, h: 3.6, r: 0.9 } // the first row's thumbnail
const HERO: Rect = { x: 5.1, y: 4.3, w: 9.8, h: 7, r: G.r - 1.6 } // the next screen's hero: the top of the glass, 1.6 in, its corners concentric with the glass's
const LINE_W = 1.5 // every text line's weight
const ROW_LINE = { x1: 11.3, x2: 14.6, y: THUMB.y + THUMB.h / 2 } // the first row's line, beside its thumbnail
const TITLE = { x1: 5.9, x2: 13.4, y: 13.9 } // the same line as the next screen's title, under the hero
const BODY = { x1: 5.9, x2: 10.6, y: 16.9 } // the next screen's line of text
const ROWS = [{ x2: 14.4, y: 13.8 }, { x2: 12.2, y: 17.4 }] // the rows below, plain lines from x 5.9

const LIFT = 0.55 // hover: the thumbnail grows this much on every side, coming toward you…
const LIFT_UP = 0.5 // …and rises this much
const SHADOW = 0.9 // its shadow's drop and softness when lifted
const GIVE = 0.4 // press: the thumbnail shrinks this much on every side under the finger
const SINK = -0.15 // press: the glass pressed down onto the screen behind (sharper through it)
const GLASS_GIVE = 0.4 // press while selected: the glass's outline drawn this far in on every side
const HERO_FROM = 0.08 // the hero's progress starts this far through the driver: a beat behind the rows
const ROWS_GONE = 0.45 // the rows are gone by this far through the driver: out of the hero's way before it lands
const ROW_DROP = 3 // how far the rows slide down as they leave
const TITLE_DROP = 0.4 // the title has dropped below the hero by this far through the hero's growth, before it slides under it
const BODY_FROM = 0.6 // the next screen's line starts to arrive this far through the driver
const FLIGHT = 0.35 // the glass's depth at the height of the flight: the hero passing up under it lifts it
const LAND_BOUNCE = 0.35 // the hero lands with a small settle

const clamp = (t: number) => Math.min(1, Math.max(0, t))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** a rectangle as a path, corners at radius r (never more than half its shorter side) */
const rectPath = ({ x, y, w, h, r }: Rect) => box(x, y, Math.max(0.01, w), Math.max(0.01, h), Math.max(0, Math.min(r, w / 2, h / 2)))
const linePath = (x1: number, x2: number, y: number) => `M${x1.toFixed(3)} ${y.toFixed(3)}H${x2.toFixed(3)}`
const GLASS = rectPath(G)

function transition(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { t: M(), lift: M(), give: M(), sink: M(), glassGive: M() }
    const st = { on: false }
    const outline = outlineOf(root, GLASS)
    const hero = partsOf(root, '.fr-m-hero'), title = partsOf(root, '.fr-m-title')
    const rows = partsOf(root, '.fr-m-row'), body = partsOf(root, '.fr-m-body')
    const bodyPath = body.map((g) => g.querySelector('path'))
    const glass = glassOf(root)
    const paint = () => {
      const t = v.t.get()
      // the hero's own progress: the driver, a beat later (not clamped above 1, so the landing's settle shows)
      const h = Math.max(0, (t - HERO_FROM) / (1 - HERO_FROM))
      const hc = clamp(h)
      // the thumbnail, lifted toward you or giving under the finger; the lift and give fade as it becomes the hero
      const grow = (v.lift.get() * LIFT - v.give.get() * GIVE) * (1 - hc)
      const thumb: Rect = { x: THUMB.x - grow, y: THUMB.y - grow - v.lift.get() * LIFT_UP * (1 - hc), w: THUMB.w + 2 * grow, h: THUMB.h + 2 * grow, r: THUMB.r + grow / 2 }
      const shape: Rect = { x: lerp(thumb.x, HERO.x, h), y: lerp(thumb.y, HERO.y, h), w: lerp(thumb.w, HERO.w, h), h: lerp(thumb.h, HERO.h, h), r: lerp(thumb.r, HERO.r, hc) }
      // the glass gives while selected: its outline drawn in, everything on it with it
      const gi = v.glassGive.get()
      outline(box(G.x + gi, G.y + gi, G.w - 2 * gi, G.h - 2 * gi, G.r))
      const s = (G.w - 2 * gi) / G.w
      const dip = `translate(${MID.x}px,${MID.y}px) scale(${s}) translate(${-MID.x}px,${-MID.y}px)`
      const lifted = v.lift.get() * (1 - hc)
      for (const el of hero) {
        el.setAttribute('d', rectPath(shape))
        el.style.transform = dip
        el.style.filter = lifted > 0.01 ? `drop-shadow(0 ${(lifted * SHADOW).toFixed(3)}px ${(lifted * SHADOW).toFixed(3)}px rgba(0,0,0,.3))` : ''
      }
      // the row's own line travels with its thumbnail and becomes the title under the hero
      // it drops below the hero first, then slides under it, so the growing hero never runs into it
      const down = clamp(h / TITLE_DROP), dn = down * (2 - down)
      const tl = { x1: lerp(ROW_LINE.x1, TITLE.x1, hc), x2: lerp(ROW_LINE.x2, TITLE.x2, hc), y: lerp(ROW_LINE.y, TITLE.y, dn) }
      for (const el of title) { el.setAttribute('d', linePath(tl.x1, tl.x2, tl.y)); el.style.transform = dip }
      // the rows below make way for it: down and out, gone before it lands
      const out = clamp(t / ROWS_GONE)
      const ease = out * out * (3 - 2 * out)
      for (const el of rows) { el.style.transform = `translate(0px,${(ease * ROW_DROP).toFixed(3)}px) ${dip}`; el.style.opacity = String(1 - ease) }
      // the next screen's line arrives as the hero lands
      const b = clamp((t - BODY_FROM) / (1 - BODY_FROM))
      for (const el of body) { el.style.opacity = String(b); el.style.transform = dip }
      for (const p of bodyPath) p?.setAttribute('d', linePath(BODY.x1, lerp(BODY.x1 + 0.01, BODY.x2, b), BODY.y))
      glass(Math.sin(Math.PI * hc) * FLIGHT + v.sink.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    paint()
    return { v, st }
  })
  const { v, st } = r
  const release = (t = OPEN) => { go(v.give, 0, t, 0.3, o); go(v.sink, 0, t, 0.3, o); go(v.glassGive, 0, t, 0.3, o) }
  if (home(to)) {
    // leave: one quick slide home (leaving while selected never gets here: the icon stays on)
    st.on = false
    go(v.t, 0, HOME, 0, o); go(v.lift, 0, HOME, 0, o); release(HOME)
    return
  }
  if (to === 'hover') {
    if (st.on) {
      // unselect: the hero shrinks back into its row; the rows return as it reaches it
      st.on = false
      release(); go(v.lift, 0, OPEN, 0, o); go(v.t, 0, OPEN, 0, o)
      return
    }
    if (v.give.get() > 0.05) return // the hover between a press and the click: hold the press for the click
    go(v.lift, 1, OPEN, 0.3, o)
  }
  if (to === 'press') {
    // selected, only the glass gives and the next screen stays; otherwise the thumbnail gives under the finger
    if (st.on) { go(v.glassGive, GLASS_GIVE, PRESS, 0, o); go(v.sink, SINK, PRESS, 0, o); return }
    go(v.give, 1, PRESS, 0, o); go(v.lift, 0, PRESS, 0, o); go(v.sink, SINK, PRESS, 0, o)
  }
  if (to === 'on') {
    release()
    if (st.on) return // already the next screen (on arrives again after a press on it)
    st.on = true
    go(v.lift, 0, OPEN, 0, o)
    go(v.t, 1, OPEN, LAND_BOUNCE, o)
  }
}

const TRANSITION: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: transition,
}

// a screen (the glass) with a list on it, the first row's thumbnail dark; a darker screen behind
export const icon: Icon = {
  drawing: {
    back: [box(G.x + BEHIND.dx, G.y + BEHIND.dy, G.w, G.h - 0.5, G.r)],
    glass: GLASS,
    marks: [
      // the rows below, which make way
      ...ROWS.map((row) => ({ d: linePath(5.9, row.x2, row.y), w: LINE_W, cls: 'row' })),
      // the next screen's line, hidden until the hero lands
      { d: linePath(BODY.x1, BODY.x2, BODY.y), w: LINE_W, cls: 'body', hidden: true },
      // the first row's line, which becomes the title
      { d: linePath(ROW_LINE.x1, ROW_LINE.x2, ROW_LINE.y), w: LINE_W, cls: 'title' },
      // the thumbnail, which becomes the hero: on top, so it passes over the lines as it grows
      { d: rectPath(THUMB), cls: 'hero' },
    ],
  },
  act: TRANSITION,
}

void TIMING
