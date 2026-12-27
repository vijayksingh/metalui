import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, knock, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * MENUS AND COMMANDS · click = an item chosen from a menu
 *
 *   rest     a glass menu (a popover: its tail points up at what opened
 *            it) with three items, a pale highlight on the first; above it, the
 *            dark button that opened it
 *   hover    the invitation: the highlight slides down to the middle
 *            item, following the pointer, stretching as it goes
 *   press    the highlighted item presses in
 *
 *   click
 *    0–120ms  the item springs back up, chosen: the menu takes the knock
 *    +60ms    a check draws itself beside it
 *
 *   selected  the middle item highlighted and checked
 *   unselect  the check undraws; the highlight stays where the pointer is
 *   leave     the highlight goes back to the first item
 *   must not look like: Scroll's list, Copy's check, a to-do list
 *
 * One value places the highlight (`at`, an item's index), on a spring that
 * stretches it by its speed (a highlight dragged, not teleported); the
 * check is one value drawn along its own length.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  follow: 'hover: go on `at` (OPEN, a little bounce); the highlight stretches by its speed',
  choose: [0, 120], // ms: pressed in (PRESS), released: it springs back, the menu's knock (knock)
  check: 60, // ms after: the check draws (OPEN)
}

/* the drawing (24 grid) */
const CARD = { x: 2.8, y: 7, w: 15, h: 14, r: 3.2 } // the glass menu card
const TAIL = { x: 7.2, w: 3.2, h: 1.8 } // the popover's tail at its top, pointing back up at what opened it: a menu, not a list
const BUTTON = { x: 3.6, y: 1.8, w: 9.6, h: 4, r: 2 } // the dark is the button that opened the menu, above the popover's tail
const ITEMS = [{ y: 10.6, len: 7 }, { y: 14.2, len: 5.6 }, { y: 17.8, len: 6.4 }] // the items' text
const TEXT_X = CARD.x + 2.4
const HI = { x: CARD.x + 1, w: CARD.w - 2, h: 3, r: 1.5 } // the highlight
const CHECK = { x: CARD.x + CARD.w - 3.6, w: 1.2 } // the check beside the chosen item
const CHOSEN = 1 // the middle item
const STRETCH = 0.25 // the highlight grows this much taller per unit of speed (items a second)
const SINK = 0.35 // press: the item presses in

const f = (n: number) => n.toFixed(3)
/** the menu card with its tail: a rounded box whose top edge rises into a point over the tail's middle */
const menuCard = () => {
  const { x, y, w, h, r } = CARD, t = TAIL
  return `M${x + r} ${y}H${t.x - t.w / 2}L${t.x} ${y - t.h}L${t.x + t.w / 2} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
}
const hiAt = (at: number, speed: number, sink: number) => {
  const y = ITEMS[0].y + (ITEMS[1].y - ITEMS[0].y) * at
  const h = HI.h + Math.min(2.4, Math.abs(speed) * STRETCH)
  return box(HI.x + sink, +f(y - h / 2 + sink * 0.4), +f(HI.w - sink * 2), +f(h - sink * 0.8), HI.r)
}
const checkPath = () => {
  const y = ITEMS[CHOSEN].y, x = CHECK.x
  return `M${f(x - 1.1)} ${f(y)}L${f(x - 0.2)} ${f(y + 0.9)}L${f(x + 1.4)} ${f(y - 1)}`
}

function menus(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { at: M(), sink: M(), check: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false }
    const hi = root.querySelector<SVGGElement>('.fr-m-hi')?.querySelector('path')
    const checkG = root.querySelector<SVGGElement>('.fr-m-check'), checkEl = checkG?.querySelector('path') // hidden until chosen: the class is on its wrapper
    checkEl?.setAttribute('pathLength', '1')
    if (checkEl) checkEl.style.strokeDasharray = '1'
    const glass = glassOf(root)
    const paint = () => {
      hi?.setAttribute('d', hiAt(v.at.get(), v.at.getVelocity(), v.sink.get()))
      const c = Math.max(0, Math.min(1, v.check.get()))
      checkG?.setAttribute('opacity', c > 0.02 ? '1' : '0')
      if (checkEl) checkEl.style.strokeDashoffset = f(1 - c)
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o); go(v.sink, 0, HOME, 0, o)
    if (st.on) return // the choice stays
    go(v.at, 0, HOME, 0, o) // back to the first item
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o); go(v.sink, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; go(v.check, 0, PRESS, 0, o); return } // unselect: the check undraws
    go(v.at, CHOSEN, OPEN, 0.3, o) // following the pointer down
    return
  }
  if (to === 'press') { go(v.sink, SINK, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.sink, 0, PRESS, 0.4, o) // springs back up: chosen
    if (st.on) return // the release of a press on the chosen item
    st.on = true
    if (o.now) { v.at.jump(CHOSEN); v.check.jump(1); return }
    go(v.at, CHOSEN, OPEN, 0.3, o)
    knock(v.depth, -0.08, 0, PRESS, 0.4, o)
    setTimeout(() => { if (st.on) go(v.check, 1, OPEN, 0, opts) }, 60 * o.slow)
  }
}

const MENUS: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: menus,
}

// a glass menu card: three items, a pale highlight on the first; the check (drawn on the choice)
export const icon: Icon = {
  drawing: {
    back: [box(BUTTON.x, BUTTON.y, BUTTON.w, BUTTON.h, BUTTON.r)],
    glass: menuCard(),
    marks: [
      { d: hiAt(0, 0, 0), cls: 'hi', light: true },
      ...ITEMS.map((it) => ({ d: `M${TEXT_X} ${it.y}H${TEXT_X + it.len}`, w: 1.3 })),
      { d: checkPath(), w: CHECK.w, cls: 'check', hidden: true },
    ],
  },
  act: MENUS,
}

void TIMING
