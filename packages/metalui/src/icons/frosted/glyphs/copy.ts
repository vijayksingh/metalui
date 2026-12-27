import { animate } from 'motion'
import { springOf } from '../time'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, partsOf, go, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * COPY — clicking it puts a duplicate on the clipboard
 *
 *   hover     a preview: a glass duplicate of the card, carrying the same
 *             lines, peels off it and lifts a little toward the card
 *             behind (the clipboard)
 *   press     the card sinks; the duplicate waits, lifted
 *   click     the duplicate flies over to the card behind on a short
 *             arc and lands on it: it sinks into it, and the card behind
 *             takes the hit with a squash. Then the lines on the front
 *             fold away and a check draws itself in their place: copied
 *   unselect  the check goes, the lines come back
 * ───────────────────────────────────────────────────────── */

const CLIPBOARD = { x: 6.5, y: -4.5 } // from the card to the card behind
const LANDED = 0.92 // how far through its flight the duplicate is when it touches down

function copy(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { peel: M(), fly: M(), sink: M(), hit: M(1), check: M(), press: M(1) }
    const card = partsOf(root, '.fr-glass'), back = partsOf(root, '.fr-back'), ghost = partsOf(root, '.fr-ghost')
    const lines = partsOf(root, '.fr-m-lines'), check = root.querySelector<SVGGElement>('.fr-m-check')
    const tick = check?.querySelector('path')
    tick?.setAttribute('pathLength', '1')
    if (tick) tick.style.strokeDasharray = '1'
    const glass = glassOf(root)
    const st = { landed: false }
    const paint = () => {
      const peel = v.peel.get(), fly = v.fly.get(), sink = v.sink.get()
      // lifted off a little, then carried over on an arc, then sunk into the card behind
      const x = peel * 0.9 + fly * (CLIPBOARD.x - 0.9)
      const y = -peel * 0.9 + fly * (CLIPBOARD.y + 0.9) - Math.sin(Math.PI * fly) * 1.6
      for (const el of ghost) {
        el.style.transform = `translate(${x}px,${y}px) translate(8.75px,14.25px) scale(${(1 + peel * 0.04) * (1 - sink * 0.12)}) translate(-8.75px,-14.25px)`
        el.style.opacity = String(Math.min(1, peel * 1.2) * (1 - sink))
      }
      for (const el of card) el.style.transform = `translate(8.75px,14.25px) scale(${v.press.get()}) translate(-8.75px,-14.25px)`
      for (const el of back) el.style.transform = `translate(15.25px,9.75px) scale(${2 - v.hit.get()},${v.hit.get()}) translate(-15.25px,-9.75px)`
      const c = v.check.get()
      for (const el of lines) { el.style.opacity = String(1 - Math.min(1, c * 2)); el.style.transform = `translate(6.6px,14px) scale(${1 - c * 0.4},1) translate(-6.6px,-14px)` }
      if (check) check.setAttribute('opacity', c > 0 ? '1' : '0')
      if (tick) tick.style.strokeDashoffset = String(1 - c)
      glass(peel * 0.15 + (v.press.get() - 1) * 3)
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // touchdown: the duplicate sinks in, the card behind takes the hit, then the check
    v.fly.on('change', (f) => {
      if (st.landed || f < LANDED) return
      st.landed = true
      go(v.sink, 1, PRESS, 0, opts)
      animate(v.hit, [0.9, 1], { type: 'spring', visualDuration: springOf(OPEN, 0.45).visualDuration * opts.slow, bounce: 0.45 })
      go(v.check, 1, OPEN, 0, { ...opts, now: false })
    })
    const opts: Opts = { slow: o.slow, now: false }
    return { v, st, opts }
  })
  const { v, st } = r
  r.opts.slow = o.slow
  if (to !== 'on') { st.landed = false; v.fly.jump(0); v.sink.jump(0) }
  if (home(to)) { go(v.peel, 0, HOME, 0, o); go(v.check, 0, HOME, 0, o); go(v.press, 1, HOME, 0, o); return }
  if (to === 'hover') { go(v.peel, 1, OPEN, 0.3, o); go(v.check, 0, PRESS, 0, o); go(v.press, 1, PRESS, 0.3, o) }
  if (to === 'press') { go(v.press, 0.96, PRESS, 0, o) }
  if (to === 'on') {
    go(v.press, 1, OPEN, 0.3, o)
    if (o.now) { v.peel.jump(1); v.fly.jump(1); v.sink.jump(1); v.check.jump(1); st.landed = true; return }
    go(v.peel, 1, PRESS, 0, o)
    go(v.fly, 1, OPEN, 0, o)
  }
}

const COPY: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: copy,
}

// copy: a card, and its copy behind it
export const icon: Icon = {
  drawing: {
      back: [box(9.5, 3, 11.5, 13.5, 3.5)],
      glass: box(3, 7.5, 11.5, 13.5, 3.5),
      marks: [
        { d: 'M6.6 12.4H11', w: 1.7, cls: 'lines' },
        { d: 'M6.6 15.6H8.8', w: 1.7, cls: 'lines' },
        // copied: the check the lines turn into
        { d: 'M6.3 14.4L8.2 16.3L11.4 12.4', w: 1.8, cls: 'check', hidden: true },
      ],
      ghost: true,
    },
  act: COPY,
}
