import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import { tweenOf } from '../time'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * PREVIOUS AND NEXT · click = shove this page off, the next one comes
 *
 *   object   a glass arrow in front of a dark page that peeks out above it
 *   driver   the arrow's thrust, only. Its tip shoving the page is what
 *            tips the page off; the page leaving is what lets the next one
 *            slide in. Without the page going it would be an arrow
 *            nudging (the look-alike to avoid: a plain arrow button)
 *
 * rest     the arrow in front of the page
 * hover    the arrow draws back a little, winding up
 * press    it draws back further; the glass sharpens
 *
 * click
 *    0ms   the arrow thrusts forward past its rest
 *  hit     its tip shoves the page: it tips over on its far bottom corner
 *          and falls off, shrinking away
 *  then    the next page slides in from behind the arrow's tail to the
 *          page's place, landing with a small knock
 *
 * selected  the same picture as rest: the page has been replaced
 * press on selected  it pushes again: another page goes, another comes
 * unselect (lands on hover)  nothing moves back: a turned page stays
 *          turned; the arrow only draws back, as on hover
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  wind: OPEN, // drawing back, on hover or press
  thrust: PRESS, // the shove: quick
  tip: TURN, // the page tipping off: a tween that eases in, as a fall gathers speed
  slide: OPEN, // the next page sliding in
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const ARROW: P[] = [[2.6, 9.6], [11.4, 9.6], [11.4, 5], [21.2, 12.5], [11.4, 20], [11.4, 15.4], [2.6, 15.4]] // the glass arrow, pointing right: its shaft, then its head
const PAGE = { x: 9.6, y: 2.6, w: 11.6, h: 15.6, r: 1.4 } // the dark page behind, peeking out above and right of the arrow's head
const PIVOT: P = [PAGE.x + PAGE.w, PAGE.y + PAGE.h] // the page tips over on its far bottom corner
const WIND = -1.2 // hover: how far the arrow draws back
const COCK = -2 // press: further
const THRUST = 1.6 // the shove: this far past rest
const HIT = 0.8 // the shove reaching here is the tip meeting the page
const FALL = { turn: 70, shrink: 0.6 } // the page tipping off: how far it turns and how much it shrinks as it goes
const ENTER = 9 // the next page starts this far back, behind the arrow's tail
const LAND = 0.5 // its knock as it lands
const BEGIN = 0.45 // the falling page this far gone, the next one starts in
const PRESS_DEPTH = -0.1

function makePager(dir: 1 | -1) {
  /** Next is drawn as is; Previous is its mirror about the middle */
  const X = (x: number) => (dir === 1 ? x : 24 - x)
  const arrowD = (dx: number) => `M${ARROW.map(([x, y]) => `${f(X(x + dx))} ${y}`).join('L')}Z`
  const pageD = box(dir === 1 ? PAGE.x : 24 - PAGE.x - PAGE.w, PAGE.y, PAGE.w, PAGE.h, PAGE.r)
  const pivot: P = [X(PIVOT[0]), PIVOT[1]]

  function pager(root: Element, to: IconState, o: Opts) {
    const r = rigOf(root, () => {
      const v = { dx: M(), fall: M(), enter: M(), land: M(), depth: M() }
      const opts: Opts = { slow: o.slow, now: false }
      const st = { busy: false, hit: false, next: false }
      const outline = outlineOf(root, arrowD(0))
      const page = root.querySelectorAll<SVGPathElement>('.fr-b-page'), incoming = root.querySelectorAll<SVGPathElement>('.fr-b-incoming')
      const glass = glassOf(root)
      const paint = () => {
        outline(arrowD(v.dx.get()))
        const k = v.fall.get(), s = 1 - FALL.shrink * k
        for (const p of page) {
          p.setAttribute('transform', `translate(${pivot[0]} ${pivot[1]}) rotate(${f(FALL.turn * k * dir)}) scale(${f(s)}) translate(${-pivot[0]} ${-pivot[1]})`)
          p.style.opacity = String(f(1 - k * k))
        }
        const e = v.enter.get()
        for (const p of incoming) {
          p.setAttribute('d', st.next ? pageD : '')
          p.setAttribute('transform', `translate(${f(-ENTER * (1 - e) * dir)} ${f(v.land.get())})`)
          p.style.opacity = String(f(Math.min(1, e * 3))) // it comes in from behind the arrow, never appears at once
        }
        glass(v.depth.get())
      }
      for (const x of Object.values(v)) x.on('change', paint)
      // the tip meets the page: it tips off, and the next one follows it in
      v.dx.on('change', (dx) => {
        if (!st.busy || st.hit || dx < HIT) return
        st.hit = true
        go(v.dx, 0, OPEN, 0.4, opts) // the arrow comes back to rest
        const { duration } = tweenOf(TIMING.tip, 'easeIn')
        animate(v.fall, 1, { duration: duration * opts.slow, ease: 'easeIn' })
        const follow = v.fall.on('change', (k) => {
          if (k < BEGIN) return
          follow()
          st.next = true; v.enter.jump(0)
          go(v.enter, 1, TIMING.slide, 0, opts)
          const landed = v.enter.on('animationComplete', () => {
            landed()
            knock(v.land, LAND, 0, PRESS, 0.5, opts)
            // the new page is the page now: swap them where they stand
            v.fall.jump(0); st.next = false; v.enter.jump(0); st.busy = false
          })
        })
      })
      return { v, st, opts }
    })
    const { v, st, opts } = r
    opts.slow = o.slow
    opts.now = o.now
    if (home(to)) {
      for (const x of [v.dx, v.depth]) go(x, 0, HOME, 0, opts)
      return
    }
    if (to === 'hover') {
      if (v.depth.get() < 0 && !st.busy) return // the hover between a press and the click: hold it cocked
      if (!st.busy) go(v.dx, WIND, TIMING.wind, 0.3, opts)
    }
    if (to === 'press') {
      if (!st.busy) go(v.dx, COCK, PRESS, 0, opts)
      go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
    }
    if (to === 'on') {
      go(v.depth, 0, OPEN, 0.3, opts)
      if (o.now) { v.dx.jump(0); return } // held still, it looks as it rests: the page has been replaced
      if (st.busy) return
      st.busy = true; st.hit = false
      go(v.dx, THRUST, TIMING.thrust, 0, opts) // the shove
    }
  }

  const act: Act = {
    parts: {}, hover: {}, press: {}, on: {},
    rig: pager,
  }
  const icon: Icon = {
    drawing: {
      back: [{ d: pageD, cls: 'page' }, { d: '', cls: 'incoming' }],
      glass: arrowD(0),
      marks: [],
    },
    act,
  }
  return icon
}

export const next = makePager(1)
export const previous = makePager(-1)
