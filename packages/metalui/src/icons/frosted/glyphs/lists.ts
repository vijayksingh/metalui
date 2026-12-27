import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, hand, knock, outlineOf, partsOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * LISTS AND DATA · click = the record found and pulled: a card file
 *
 *   rest     a card file: the dark file of records behind, three tabs along
 *            its top; the glass record in front, its own tab and its lines
 *   hover    the invitation: a finger walks the tabs: they dip one after
 *            another, looking
 *   press    the front record is gripped
 *
 *   click
 *    0–300ms  the record is pulled up out of the file, a little tipped, and
 *             held; the file behind settles as it leaves, taking the knock
 *
 *   selected  the record held up, read
 *   unselect  it slides back into the file
 *   leave     one quick slide home
 *   must not look like: Versions' deck, a folder, a calendar
 *
 * One value pulls the record (`pull`); the glass outline (the card and its
 * tab) is cut where it is every frame; the tabs' walk is one value that
 * dips each tab a beat after the one before.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  walk: 'hover: `walk` 0 → 1 (WALK_MS): each tab dips over its own stretch of it',
  pull: [0, 300], // ms: hand on `pull` (OPEN); arriving, the file's knock (PRESS)
}

/* the drawing (24 grid) */
const FILE = { x: 6, y: 6.2, w: 16, h: 12.4, r: 2.4 } // the dark file of records
const TABS = [{ x: 7.2 }, { x: 11.8 }, { x: 16.4 }] // its tabs, along its top
const TAB = { w: 4, h: 3, r: 1 }
const CARD = { x: 2.4, y: 9.4, w: 15.4, h: 12.2, r: 2 } // the glass record in front
const CARD_TAB = { x: 3.4, w: 5.4, h: 2.4 } // the record's own tab, at its top left
const LINES = [{ y: 13.8, len: 9.6 }, { y: 16.6, len: 7 }] // the record's lines
const PULL = { up: 4.2, tip: -5 } // the record held up out of the file
const DIP = 1.1 // a tab's dip as the finger walks it
const WALK_MS = 420

const f = (n: number) => n.toFixed(3)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** the record and its tab, lifted by up */
const recordAt = (up: number) => {
  const { x, y, w, h, r } = CARD, t = CARD_TAB, top = y - up
  return `M${x + r} ${f(top)}H${x + t.x - CARD.x - 0.2}V${f(top - t.h + 0.8)}Q${x + t.x - CARD.x - 0.2} ${f(top - t.h)} ${x + t.x - CARD.x + 0.8} ${f(top - t.h)}H${x + t.x - CARD.x + t.w - 1}Q${x + t.x - CARD.x + t.w} ${f(top - t.h)} ${x + t.x - CARD.x + t.w} ${f(top - t.h + 1)}V${f(top)}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${f(top + r)}V${f(top + h - r)}A${r} ${r} 0 0 1 ${x + w - r} ${f(top + h)}H${x + r}A${r} ${r} 0 0 1 ${x} ${f(top + h - r)}V${f(top + r)}A${r} ${r} 0 0 1 ${x + r} ${f(top)}Z`
}

function lists(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { pull: M(), walk: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, pulling: false }
    const outlineTo = outlineOf(root, recordAt(0))
    const tabs = TABS.map((_, i) => partsOf(root, `.fr-b-tab${i}`))
    const lines = partsOf(root, '.fr-m-line')
    const glass = glassOf(root)
    const paint = () => {
      const p = v.pull.get(), up = PULL.up * p
      outlineTo(recordAt(up))
      for (const el of lines) el.style.transform = `translate(0px,${f(-up)}px)`
      const w = v.walk.get()
      tabs.forEach((els, i) => {
        const k = clamp((w - i * 0.25) / 0.5)
        for (const el of els) el.style.transform = `translate(0px,${f(DIP * Math.sin(Math.PI * k))}px)`
      })
      glass(v.depth.get() + 0.15 * p)
    }
    for (const x of Object.values(v)) x.on('change', paint)
    v.pull.on('animationComplete', () => {
      if (!st.pulling) return
      st.pulling = false
      knock(v.depth, -0.06, 0, PRESS, 0.4, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // the record stays held up
    go(v.pull, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; go(v.pull, 0, OPEN, 0.2, o); return } // unselect: back into the file
    if (o.now) return
    v.walk.jump(0)
    animate(v.walk, 1, { duration: (WALK_MS / 1000) * o.slow, ease: 'linear' }) // a finger walks the tabs
    return
  }
  if (to === 'press') { if (!st.on) go(v.depth, -0.06, PRESS, 0, o); return }
  if (to === 'on') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) return // the release of a press on the held record
    st.on = true
    if (o.now) { v.pull.jump(1); return }
    st.pulling = true
    hand(v.pull, 1, OPEN, o, { stick: 0.12, tug: 0.15, over: 0.04, vary: 0.1 }) // pulled up out of the file
  }
}

const LISTS: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: lists,
}

// a card file: the dark file with three tabs, the glass record in front with its tab and lines
export const icon: Icon = {
  drawing: {
    back: [
      box(FILE.x, FILE.y, FILE.w, FILE.h, FILE.r),
      ...TABS.map((t, i) => ({ d: box(t.x, FILE.y - TAB.h + 0.6, TAB.w, TAB.h, TAB.r), cls: `tab${i}` })),
    ],
    glass: recordAt(0),
    marks: LINES.map((l) => ({ d: `M${CARD.x + 2.2} ${l.y}H${CARD.x + 2.2 + l.len}`, w: 1.3, cls: 'line' })),
  },
  act: LISTS,
}

void TIMING
