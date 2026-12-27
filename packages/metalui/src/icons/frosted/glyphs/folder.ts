import { animate, motionValue, type MotionValue } from 'motion'
import { springOf, type Timing } from '../time'
import { type IconState, type Act, OPEN, PRESS, HOME, glassOf } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * FOLDER — a rig: the parts act on each other, and the glass responds
 *
 *   driver    only the page is driven. Everything else follows from it.
 *   contact   rising, the page presses on the front and tips it open:
 *             the front's opening is worked out from the page's height,
 *             never timed on its own. Sinking, the front rides down on it.
 *   squeeze   a press squashes the folder down on its base, which
 *             squeezes the page up, which pushes the front wider.
 *   release   selected, the page lifts clear of the front's lip; with
 *             nothing holding it, the front falls shut on a bouncy
 *             spring, and the folder jolts when it lands.
 *   material  the further the front tips out: the folder behind blurs
 *             more through the glass (it is further away), the glass's
 *             shadow drops and spreads, and its top edge catches more
 *             light (it now faces up, toward the light).
 * ───────────────────────────────────────────────────────── */


const PAGE_REST = 0
const PAGE_PEEK = -3 // hover: the page peeks over the front
const PAGE_SQUEEZED = -4 // press: squeezed up by the folder's squash
const PAGE_OUT = -5.8 // selected: lifted out
const CLEAR = -5.2 // above this the page is past the front's lip
const TOUCH = 0.6 // the page touches the front once it has risen this far
const PUSH = 0.075 // how far the front tips per unit the page rises past touching
const SHUT_BOUNCE = 0.5 // the front falling shut, with nothing holding it

type FolderRig = { page: MotionValue<number>; front: MotionValue<number>; squeeze: MotionValue<number>; jolt: MotionValue<number>; held: boolean; falling: boolean }
const folders = new WeakMap<Element, FolderRig>()

/** the front's opening while the page presses on it: 1 is shut */
const pushedOpen = (page: number) => Math.max(0.55, Math.min(1, 1 - PUSH * Math.max(0, -page - TOUCH)))

function folderRig(root: Element): FolderRig {
  const had = folders.get(root)
  if (had) return had
  const r: FolderRig = { page: motionValue(PAGE_REST), front: motionValue(1), squeeze: motionValue(1), jolt: motionValue(1), held: true, falling: false }
  const frontEls = [...root.querySelectorAll<SVGElement>('.fr-glass')]
  const pageEls = [...root.querySelectorAll<SVGElement>('.fr-sheet')]
  const backEls = [...root.querySelectorAll<SVGElement>('.fr-back')]
  const glass = glassOf(root)
  for (const el of [...frontEls, ...pageEls, ...backEls]) el.style.transformBox = 'view-box'
  const base = (sy: number) => `translate(12px,21px) scale(1,${sy}) translate(-12px,-21px)`
  const paint = () => {
    const s = r.squeeze.get()
    const a = r.front.get()
    const open = 1 - a
    for (const el of frontEls) el.style.transform = base(a * s)
    for (const el of pageEls) el.style.transform = `${base(s)} translate(0px,${r.page.get()}px)`
    for (const el of backEls) el.style.transform = base(s * r.jolt.get())
    glass(open)
  }
  r.page.on('change', (p) => {
    if (!r.held && p > -TOUCH) r.held = true // back inside the folder: the front rests on it again
    if (r.held && !r.falling) r.front.jump(pushedOpen(p))
    paint()
  })
  r.front.on('change', (a) => {
    // the front lands: the folder takes the knock
    if (r.falling && a > 0.995) { r.falling = false; animate(r.jolt, [0.95, 1], { type: 'spring', visualDuration: 0.25, bounce: 0.4 }) }
    paint()
  })
  r.squeeze.on('change', paint)
  r.jolt.on('change', paint)
  folders.set(root, r)
  return r
}

function folder(root: Element, to: IconState, { slow, now }: { slow: number; now: boolean }) {
  const r = folderRig(root)
  const go = (v: MotionValue<number>, target: number, t: Timing, bounce = 0) => {
    if (now) return v.jump(target)
    const sp = springOf(t, bounce)
    animate(v, target, { ...sp, visualDuration: sp.visualDuration * slow })
  }
  if (to === 'on') {
    go(r.squeeze, 1, OPEN, 0.3)
    if (now) { r.held = false; r.page.jump(PAGE_OUT); r.front.jump(1); return }
    const sp = springOf(OPEN, 0.35)
    animate(r.page, PAGE_OUT, { ...sp, visualDuration: sp.visualDuration * slow })
    // the moment the page clears the lip, the front has nothing holding it and falls shut
    const off = r.page.on('change', (p) => {
      if (p > CLEAR || !r.held) return
      off()
      r.held = false
      r.falling = true
      go(r.front, 1, PRESS, SHUT_BOUNCE)
    })
    return
  }
  const page = to === 'hover' ? PAGE_PEEK : to === 'press' ? PAGE_SQUEEZED : PAGE_REST
  go(r.squeeze, to === 'press' ? 0.95 : 1, PRESS, to === 'press' ? 0 : 0.3)
  go(r.page, page, to === 'rest' || to === 'off' ? HOME : to === 'press' ? PRESS : OPEN, to === 'hover' ? 0.3 : 0)
  if (now) { r.held = true; r.front.jump(pushedOpen(page)) }
}

const FOLDER: Act = {
  parts: {},
  hover: {},
  press: {},
  on: {},
  rig: folder,
}

// a folder: the dark back with its tab, the glass front
export const icon: Icon = {
  drawing: {
      back: ['M3 7a2.5 2.5 0 0 1 2.5-2.5H9a1.5 1.5 0 0 1 1.15.55L11.4 6.5H18.5A2.5 2.5 0 0 1 21 9V15H3Z'],
      glass: box(3, 9, 18, 12, 3),
      marks: [],
      // the page inside, tucked behind the glass front until the folder opens
      sheet: { d: box(5.5, 9.5, 13, 10.5, 1.5), lines: ['M8 12.5H16', 'M8 15H13.5'] },
    },
  act: FOLDER,
}
