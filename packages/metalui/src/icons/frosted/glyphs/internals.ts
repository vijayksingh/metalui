import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, STAGGER, glassOf, go, knock, outlineOf, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * INTERNALS · click = unscrew the back, and see what's inside
 *
 *   object   a glass back panel held by four ink screws, a dark circuit
 *            board behind it, its traces and chip blurred through the glass
 *   driver   the screws, only. The last one coming out is what lets the
 *            panel swing off; the board bared is what lights its traces.
 *            Without the screws it would be a card sliding off another (the
 *            look-alike to avoid: Close's doors, Cards)
 *
 * rest     the panel on its four screws, the board peeking out at the top
 *          right, its traces blurred through the glass
 * hover    the top-left screw turns a quarter and backs out a hair
 * press    the panel is pressed down and sharpens
 *
 * click
 *    0ms   the screws turn out one after another, a beat apart, each
 *          spinning and lifting off, shrinking to a dot that fades
 *  last    as the last screw leaves, the panel swings down on its
 *          bottom-left corner and drops aside, smaller
 *  then    the board is bare: its pale traces and chip light up
 *
 * selected  the panel aside, the board's insides shown and lit
 * press on selected  the chip pulses once
 * unselect (lands on hover)  the light goes, the panel swings back on, the
 *          screws drop back in
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  screw: OPEN, // each screw turning out: long enough to see it spin (a press's 4 frames was a blur)
  swing: TURN, // the panel swinging off, and back on
  light: OPEN, // the traces lighting up
}

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const PANEL = { x: 2.4, y: 4.4, w: 15.6, h: 17.6, r: 2 } // the glass back panel
const PIVOT: P = [PANEL.x, PANEL.y + PANEL.h] // it swings off on its bottom-left corner
const SWING = { turn: -30, shrink: 0.42 } // off: how far it turns, and how much smaller it is when it lies aside
const BOARD = { x: 6, y: 2.4, w: 15.6, h: 17.6, r: 1.6 } // the dark circuit board behind, peeking out above and right
const SCREWS: P[] = [[4.8, 6.8], [15.6, 6.8], [15.6, 19.6], [4.8, 19.6]] // the panel's four screws, in the order they come out
const HEAD = { r: 0.95, slot: 0.55, w: 0.35, lift: 1.4, spins: 2 } // a screw head: its size, its slot, how far it lifts and how many turns it takes coming out
const NUDGE = 0.1 // hover: how far the first screw backs out
const TRACES: [number, number, number, number][] = [ // the board's traces, cut through it so they blur through the glass: x, y, w, h
  [8.6, 5.8, 4.8, 0.5], [12.9, 5.8, 0.5, 3.8], [18.6, 5.2, 0.5, 6.6], [15.6, 11.3, 3.5, 0.5],
  [8.6, 16.2, 3.8, 0.5], [11.9, 13.6, 0.5, 3.1], [15.6, 17.2, 3.4, 0.5],
]
const CHIP = { x: 11.2, y: 9.2, s: 6, gap: 0.8 } // the chip: a dark square in a pale frame
const PULSE = 0.12 // a press on the bared board: the chip swells this much and settles
const PRESS_DEPTH = -0.1

/** a rounded box wound the other way: a hole when cut from a shape box() draws */
const hole = (x: number, y: number, w: number, h: number, r: number) => {
  const rr = Math.min(r, w / 2, h / 2)
  return `M${f(x + rr)} ${y}a${rr} ${rr} 0 0 0 ${-rr} ${rr}v${f(h - 2 * rr)}a${rr} ${rr} 0 0 0 ${rr} ${rr}h${f(w - 2 * rr)}a${rr} ${rr} 0 0 0 ${rr} ${-rr}v${f(-(h - 2 * rr))}a${rr} ${rr} 0 0 0 ${-rr} ${-rr}z`
}
const boardD = box(BOARD.x, BOARD.y, BOARD.w, BOARD.h, BOARD.r)
  + TRACES.map(([x, y, w, h]) => hole(x, y, w, h, 0.25)).join('')
  + hole(CHIP.x, CHIP.y, CHIP.s, CHIP.s, 0.8) + box(CHIP.x + CHIP.gap, CHIP.y + CHIP.gap, CHIP.s - 2 * CHIP.gap, CHIP.s - 2 * CHIP.gap, 0.5)
/** the same traces and chip as pale lines, lit once the board is bare */
const glowD = TRACES.map(([x, y, w, h]) => (w > h ? `M${x} ${f(y + h / 2)}H${f(x + w)}` : `M${f(x + w / 2)} ${y}V${f(y + h)}`)).join('')
const chipD = box(CHIP.x + 0.4, CHIP.y + 0.4, CHIP.s - 0.8, CHIP.s - 0.8, 0.6)

/** the panel, swung off by s (0 on, 1 lying aside) */
const panelD = (s: number) => {
  const t = (SWING.turn * s * Math.PI) / 180, c = Math.cos(t), sn = Math.sin(t), k = 1 - SWING.shrink * s
  const q = ([x, y]: P) => { const dx = (x - PIVOT[0]) * k, dy = (y - PIVOT[1]) * k; return `${f(PIVOT[0] + dx * c - dy * sn)} ${f(PIVOT[1] + dx * sn + dy * c)}` }
  const { x, y, w, h } = PANEL, r = PANEL.r * k
  const a = (pt: P) => `A${f(r)} ${f(r)} 0 0 1 ${q(pt)}`
  const R = PANEL.r
  return `M${q([x + R, y])}L${q([x + w - R, y])}${a([x + w, y + R])}L${q([x + w, y + h - R])}${a([x + w - R, y + h])}L${q([x + R, y + h])}${a([x, y + h - R])}L${q([x, y + R])}${a([x + R, y])}Z`
}
/** a screw coming out by s: lifted, turned, shrinking */
const headD = ([x, y]: P, s: number) => circle(x, f(y - HEAD.lift * s), f(HEAD.r * (1 - 0.55 * s)))
const slotD = ([x, y]: P, s: number, turn: number) => {
  const a = ((45 + 360 * HEAD.spins * s + turn) * Math.PI) / 180, l = HEAD.slot * (1 - 0.55 * s), cy = y - HEAD.lift * s
  return `M${f(x - Math.cos(a) * l)} ${f(cy - Math.sin(a) * l)}L${f(x + Math.cos(a) * l)} ${f(cy + Math.sin(a) * l)}`
}

function making(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { s: SCREWS.map(() => M()), turn: M(), swing: M(), glow: M(), pulse: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, timers: [] as number[] }
    const outline = outlineOf(root, panelD(0))
    const paths = (cls: string) => [...root.querySelectorAll<SVGPathElement>(`.fr-m-${cls} path, path.fr-m-${cls}`)]
    const heads = SCREWS.map((_, i) => paths(`head${i}`)), slots = SCREWS.map((_, i) => paths(`slot${i}`))
    const glow = paths('glow'), chip = paths('chip')
    const glowG = root.querySelector<SVGGElement>('.fr-m-glow'), chipG = root.querySelector<SVGGElement>('.fr-m-chip')
    const glass = glassOf(root)
    const paint = () => {
      outline(panelD(v.swing.get()))
      SCREWS.forEach((p, i) => {
        const s = v.s[i].get(), o = String(f(Math.max(0, 1 - s * s)))
        for (const h of heads[i]) { h.setAttribute('d', headD(p, s)); h.style.opacity = o }
        for (const l of slots[i]) { l.setAttribute('d', slotD(p, s, i === 0 ? v.turn.get() : 0)); l.style.opacity = o }
      })
      const g = String(f(v.glow.get()))
      if (glowG) glowG.setAttribute('opacity', g)
      if (chipG) chipG.setAttribute('opacity', g)
      const k = 1 + v.pulse.get(), cx = CHIP.x + CHIP.s / 2, cy = CHIP.y + CHIP.s / 2
      for (const c of chip) c.setAttribute('transform', `translate(${cx} ${cy}) scale(${f(k)}) translate(${-cx} ${-cy})`)
      for (const l of glow) l.style.opacity = '1'
      glass(v.depth.get())
    }
    for (const x of [...v.s, v.turn, v.swing, v.glow, v.pulse, v.depth]) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const later = (ms: number, fn: () => void) => st.timers.push(window.setTimeout(fn, ms * opts.slow))
  const stop = () => { st.timers.forEach(clearTimeout); st.timers = [] }
  if (home(to)) {
    stop(); st.on = false
    for (const x of [...v.s, v.turn, v.swing, v.glow, v.pulse, v.depth]) go(x, 0, HOME, 0, opts)
    return
  }
  if (to === 'hover') {
    if (st.on) { // unselect: the light goes, the panel swings back on, the screws drop back in
      stop(); st.on = false
      go(v.glow, 0, PRESS, 0, opts)
      go(v.swing, 0, TIMING.swing, 0.2, opts)
      v.s.forEach((x, i) => later(STAGGER * 3 + i * STAGGER, () => go(x, 0, PRESS, 0.3, opts)))
      later(STAGGER * 7, () => { go(v.turn, 90, TIMING.screw, 0.3, opts); go(v.s[0], NUDGE, TIMING.screw, 0.3, opts) })
      return
    }
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    go(v.turn, 90, TIMING.screw, 0.3, opts); go(v.s[0], NUDGE, TIMING.screw, 0.3, opts) // the first screw turns a quarter, backing out
  }
  if (to === 'press') {
    if (st.on) { knock(v.pulse, PULSE, 0, OPEN, 0.5, opts); return } // the bared chip pulses
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.s.forEach((x) => x.jump(1)); v.swing.jump(1); v.glow.jump(1); return }
    v.s.forEach((x, i) => later(i * STAGGER * 2, () => go(x, 1, TIMING.screw, 0, opts))) // the screws turn out, one after another
    const last = v.s[v.s.length - 1]
    later(STAGGER * 2 * (v.s.length - 1), () => {
      const done = last.on('animationComplete', () => { // the last is out: the panel swings off
        done()
        if (!st.on) return
        go(v.swing, 1, TIMING.swing, 0.2, opts)
        const bare = v.swing.on('change', (s) => { if (s < 0.6) return; bare(); if (st.on) go(v.glow, 1, TIMING.light, 0, opts) }) // and the board lights up
      })
    })
  }
}

const MAKING: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: making,
}

export const icon: Icon = {
  drawing: {
    back: [boardD],
    glass: panelD(0),
    marks: [
      ...SCREWS.flatMap((p, i) => [
        { d: headD(p, 0), cls: `head${i}` },
        { d: slotD(p, 0, 0), w: HEAD.w, cls: `slot${i}`, light: true, free: true },
      ]),
      { d: glowD, w: 0.5, cls: 'glow', light: true, free: true, hidden: true },
      { d: chipD, w: 0.6, cls: 'chip', light: true, free: true, hidden: true },
    ],
  },
  act: MAKING,
}
