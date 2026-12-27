import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * NAVIGATION AND WAYFINDING · click = the next tab, and the page comes with it
 *
 *   rest     a glass card: a row of three tabs along its top, an indicator
 *            under the first; the first tab's page below (a picture and a
 *            line); a dark card behind
 *   hover    the invitation: the indicator's leading edge stretches toward
 *            the second tab
 *   press    held
 *
 *   click
 *    0–300ms  the indicator goes: its leading edge first, its tail running
 *             after it; as it travels the page slides across under it, the
 *             first page out to the left, the second in from the right
 *
 *   selected  the second tab: its indicator, its page
 *   unselect  back to the first, the same way
 *   leave     one quick slide home
 *   must not look like: Patterns' switch, a carousel, Versions' deck
 *
 * The indicator is two edges on their own springs (the leading one
 * quicker); where its middle is, between the tabs, is how far across the
 * pages have slid, so the indicator carries the page.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  lead: 'go on the leading edge (PRESS, a little bounce)',
  tail: 'go on the trailing edge (OPEN, a little bounce): it runs after',
}

/* the drawing (24 grid) */
const CARD = { x: 2.8, y: 6.4, w: 15, h: 14.6, r: 3.2 } // the glass card
const DARK_TAB = { w: 3.6, top: 2.8, h: 6.4, r: 1.4 } // the dark is the row of tabs themselves, standing up behind the page's top edge
const TABS = [6.6, 10.4, 14.2] // the tabs' middles
const TAB = { y: 9.2, len: 2.2, w: 1.2 } // a tab's label
const IND = { y: 11.2, half: 1.6, w: 1 } // the indicator under a tab
const PAGE = { x: CARD.x + 2, y: 13.4, w: CARD.w - 4 } // the page area
const SLIDE = CARD.w // how far a page slides to leave
const LEAN = 0.9 // hover: the leading edge stretches this far toward the next tab

const f = (n: number) => n.toFixed(3)
/** the two pages, slid by p (0: the first in place, 1: the second) */
const pagesAt = (p: number) => {
  const a = -SLIDE * p, b = SLIDE * (1 - p)
  return {
    first: box(+f(PAGE.x + a), PAGE.y, PAGE.w, 3.6, 1) + `M${f(PAGE.x + a)} ${PAGE.y + 5.4}H${f(PAGE.x + a + 6.4)}`,
    second: `M${f(PAGE.x + b)} ${PAGE.y + 0.6}H${f(PAGE.x + b + 8.6)}M${f(PAGE.x + b)} ${PAGE.y + 3}H${f(PAGE.x + b + 5.6)}` + `M${f(PAGE.x + b)} ${PAGE.y + 5.4}H${f(PAGE.x + b + 7.4)}`,
  }
}

function navigation(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { l: M(TABS[0] - IND.half), r: M(TABS[0] + IND.half), depth: M() }
    const st = { on: false }
    const ind = [...root.querySelectorAll<SVGPathElement>('.fr-m-ind')]
    const first = [...root.querySelectorAll<SVGPathElement>('.fr-m-first')]
    const second = [...root.querySelectorAll<SVGPathElement>('.fr-m-second')]
    const glass = glassOf(root)
    const paint = () => {
      const l = v.l.get(), rr = v.r.get()
      for (const e of ind) e.setAttribute('d', `M${f(l)} ${IND.y}H${f(Math.max(l + 0.01, rr))}`)
      const p = Math.min(1.1, Math.max(-0.1, ((l + rr) / 2 - TABS[0]) / (TABS[1] - TABS[0])))
      const pg = pagesAt(p)
      for (const e of first) e.setAttribute('d', pg.first)
      for (const e of second) e.setAttribute('d', pg.second)
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st }
  })
  const { v, st } = r
  const at = (i: number, lead: 'l' | 'r') => {
    const L = TABS[i] - IND.half, R = TABS[i] + IND.half
    // the leading edge (the one toward where it is going) is quicker; the tail runs after it
    if (lead === 'r') { go(v.r, R, PRESS, 0.3, o); go(v.l, L, OPEN, 0.3, o) } else { go(v.l, L, PRESS, 0.3, o); go(v.r, R, OPEN, 0.3, o) }
  }

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // the second tab stays
    go(v.l, TABS[0] - IND.half, HOME, 0, o); go(v.r, TABS[0] + IND.half, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; at(0, 'l'); return } // unselect: back to the first tab, leading with its left edge
    go(v.r, TABS[0] + IND.half + LEAN, OPEN, 0.3, o); go(v.l, TABS[0] - IND.half, PRESS, 0.3, o) // stretching toward the next
    return
  }
  if (to === 'press') { go(v.depth, -0.05, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) return // the release of a press on the second tab
    st.on = true
    if (o.now) { v.l.jump(TABS[1] - IND.half); v.r.jump(TABS[1] + IND.half); return }
    at(1, 'r')
  }
}

const NAVIGATION: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: navigation,
}

// a glass card: three tabs, the indicator under the first, its page below (cut to the card); a dark card behind
export const icon: Icon = {
  drawing: {
    back: [TABS.map((x) => box(+f(x - DARK_TAB.w / 2), DARK_TAB.top, DARK_TAB.w, DARK_TAB.h, DARK_TAB.r)).join('')],
    glass: box(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r),
    marks: [
      ...TABS.map((x) => ({ d: `M${f(x - TAB.len / 2)} ${TAB.y}H${f(x + TAB.len / 2)}`, w: TAB.w })),
      { d: `M${f(TABS[0] - IND.half)} ${IND.y}H${f(TABS[0] + IND.half)}`, w: IND.w, cls: 'ind' },
      { d: pagesAt(0).first, w: 1.2, cls: 'first', clip: true },
      { d: pagesAt(0).second, w: 1.2, cls: 'second', clip: true },
    ],
  },
  act: NAVIGATION,
}

void TIMING
