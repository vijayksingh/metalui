import { animate, type MotionValue } from 'motion'
import { springOf } from '../time'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, TURN, glassOf, go, hand, rigOf, M, home } from '../kit'
import { circle } from '../shapes'
import type { Icon, Ink, Shape } from '../types'

/* ─────────────────────────────────────────────────────────
 * WRITING TOOLS · what every pen shares.
 *
 *   the frame  every pen lies on one axis, point down-left at T0, beside the letter it has written (its own: a pencil's
 *              l, a fountain pen's d), which runs out to its point. Its painted body is dark; the part of it that touches the paper is glass. A pen gives only
 *              what is its own: the glass tip and its marks, the body (with any bands cut into it), and the kind of
 *              line it lays (its width along the stroke)
 *   hover      the invitation: the pen lifts well off the page and tilts back, and a bead of its ink gathers at the
 *              point
 *   press      the pen comes down hard on the page: the bead squashes into a blot under the point
 *   click
 *    0ms       the letter fades to a ghost of itself while the pen flies, lifted, in an arc back to its first stroke
 *    →TURN     the pen writes the whole letter again at a hand's pace: dark ink comes back only under its point (the
 *              contact makes the line), in the pen's own kind of line
 *    then      it sweeps a flourish back under the letter, lifts off its end and glides back to its place beside the
 *              letter, held up off the page (OPEN, a little bounce): ending on the flourish, it lay across the letter
 *   selected   the letter with its flourish under it, the pen held up off the page beside it
 *   press on selected   the glass gives; the letter holds
 *   unselect   the flourish is rubbed back from its end while the pen, held beside the letter, leans back
 *   leave      one quick slide home (a selected pen keeps its flourish)
 *
 * Values: `q`, how far the pen has written along its line (the letter, then the flourish); `fly`, its flight back to
 * the start; `ink`, how dark the old letter still is while it fades; `lift` and `tilt`, the pen off the page; `bead`,
 * the ink at its point; `depth`, the glass's standoff.
 * ───────────────────────────────────────────────────────── */

export const TIMING = {
  fly: OPEN, // the letter fades and the pen flies back to the start, by hand
  write: TURN, // the whole letter and its flourish, by hand, TURN stretched WRITE_SLOW times (slowness is the meaning)
  lift: OPEN, // caught: the pen lifts off the flourish's end, bounce LIFT_BOUNCE
}

export type P = [number, number]
export const f = (n: number) => +n.toFixed(3)

/* the frame (24 grid) */
export const AX: P = [0.7071, -0.7071] // along the pen, from the point toward its end
export const PERP: P = [0.7071, 0.7071] // across it
/* The letters are drawn in their own space, ending at LT0, and set into the icon a little smaller (FIT) so the pens can
 * be long and slender, as the real objects are. */
export const LT0: P = [11.6, 16.2] // where every letter runs out, in letter space
const FIT = { k: 0.8, at: [2, 20] as P } // letters scaled by k about their lower-left corner
const fit = (p: P): P => [f(FIT.at[0] + (p[0] - FIT.at[0]) * FIT.k), f(FIT.at[1] + (p[1] - FIT.at[1]) * FIT.k)]
export const T0: P = fit(LT0) // the point, at rest, where its letter runs out
/** a point `s` along the pen from its point and `w` across it */
export const at = (s: number, w: number, o: P = T0): P => [f(o[0] + s * AX[0] + w * PERP[0]), f(o[1] + s * AX[1] + w * PERP[1])]
export const pt = (p: P) => `${p[0]} ${p[1]}`
export const poly = (pts: P[]) => `M${pts.map(pt).join('L')}Z`
/** A pen's own frame: its axis at `lean` degrees above the horizontal, from its point toward its end. Each tool is held at
 *  its own angle (a brush near upright, a highlighter low): with one angle for all, the long pens' darks read alike at
 *  24 px . */
export function frame(lean = 45) {
  const r = (lean * Math.PI) / 180
  const ax: P = [Math.cos(r), -Math.sin(r)], pp: P = [Math.sin(r), Math.cos(r)]
  const atL = (s: number, w: number, o: P = T0): P => [f(o[0] + s * ax[0] + w * pp[0]), f(o[1] + s * ax[1] + w * pp[1])]
  return {
    lean, ax, at: atL,
    bodyD: (from: number, end: number, half: number) => `M${pt(atL(from, -half))}L${pt(atL(end, -half))}A${half} ${half} 0 0 1 ${pt(atL(end, half))}L${pt(atL(from, half))}Z`,
    bandD: (from: number, to: number, half: number) => poly([atL(from, -half), atL(from, half), atL(to, half), atL(to, -half)]),
  }
}
/** a pen's painted body: from `from` along the axis to its rounded end at `end`, `half` wide each side */
export const bodyD = (from: number, end: number, half: number) =>
  `M${pt(at(from, -half))}L${pt(at(end, -half))}A${half} ${half} 0 0 1 ${pt(at(end, half))}L${pt(at(from, half))}Z`
/** a band across the body, cut in as a hole (it winds the other way to the body) */
export const bandD = (from: number, to: number, half: number) => poly([at(from, -half), at(from, half), at(to, half), at(to, -half)])

/* the line: the letter it has written (pieces ending at the point), then the stroke it writes on a click. Each pen
 * writes its own letter: with one letter for all, every pen's dark was the same at 24 px. */
export type Seg = [P, P, P, P]
/** the Pencil's cursive l */
export const L: Seg[] = [
  [[2.4, 19.8], [5.4, 19], [8.4, 12.8], [8.9, 8.4]], // the upstroke, leaning right
  [[8.9, 8.4], [9.5, 3.8], [4.3, 3.8], [5.1, 8.4]], // round the top of the loop, open in the middle
  [[5.1, 8.4], [5.5, 12.2], [6.8, 16.8], [9, 17.7]], // the downstroke, crossing the upstroke
  [[9, 17.7], [9.9, 18], [10.8, 17.3], LT0], // out to the point
]
/** the flourish, after the letter: from the point it sweeps back under the letter, to the left */
const FLOURISH: Seg = [LT0, [11.4, 19.6], [6.8, 21], [2.6, 20.9]]
const TAPER = 0.3 // every line starts thin over this much of its first piece

const bez = ([p0, c1, c2, p3]: Seg, t: number): P => {
  const u = 1 - t
  return [u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1]]
}
/** a pen's whole line: its letter, then the flourish. Its centre at q: piece i covers q from i to i + 1 */
const lineOf = (letter: Seg[], flourish: Seg = FLOURISH) => {
  const segs = [...letter, flourish].map((g) => g.map(fit) as Seg)
  return (q: number): P => { const i = Math.min(segs.length - 1, Math.max(0, Math.floor(q))); return bez(segs[i]!, Math.min(1, Math.max(0, q - i))) }
}
type Line = ReturnType<typeof lineOf>
/** a point in letter space, set into the icon (for a pen's own marks placed by its letter) */
export const inIcon = fit
/** a pen's line, for placing its own marks along it */
export const lineFor = lineOf
export { FLOURISH }
const N = 24 // points per piece, at fixed places along the line: what is already written never moves
/** How wide a pen's line is where it heads (dx, dy): a pencil's is even, a nib's swells on the downstrokes. */
export type Width = (dx: number, dy: number) => number
/** the line drawn from its start up to q, as a filled ribbon (a back shape takes no stroke) */
function ribbon(lineAt: Line, q: number, width: Width) {
  if (q <= 0.002) return ''
  const qs: number[] = []
  for (let k = 0; k / N < q; k++) qs.push(k / N)
  qs.push(q)
  const left: P[] = [], right: P[] = []
  for (const u of qs) {
    const p = lineAt(u), a = lineAt(Math.max(0, u - 0.02)), b = lineAt(u + 0.02) // the heading, from the curve itself
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1
    const w = ((width(dx / len, dy / len) * FIT.k) / 2) * Math.min(1, (u / TAPER) * 0.75 + 0.25)
    left.push([f(p[0] - (dy / len) * w), f(p[1] + (dx / len) * w)]); right.push([f(p[0] + (dy / len) * w), f(p[1] - (dx / len) * w)])
  }
  return poly([...left, ...right.reverse()])
}

/* the poses */
const HOVER = { lift: 2.6, tilt: -9 } // hover: lifted well off the page (along its axis) and tilted back (degrees, about the point)
const PRESSED = -0.8 // press: pushed down into the page
const FLY_LIFT = 3.4 // how high it arcs on its way back to the start
const END_LIFT = 2 // selected: lifted clear of the flourish's end
const LIFT_BOUNCE = 0.35
const BEAD = { r: 1.1, drop: 0.8 } // the bead of ink at the point, and how far below the point it hangs
const BLOT = { along: 2.3, across: 0.6 } // pressed, the bead squashes flat into a blot
const GHOST = 0.2 // how faint the old letter goes while the pen goes back to write it
const GRIP = { stick: 0.1, tug: 0.12, over: 0.02, vary: 0.1 } // a hand writing: barely strains, then runs
/** writing the letter is the meaning, so it is given time: TURN stretched this much (on TURN alone it took a third of a
 *  second and could not be followed) */
const WRITE_SLOW = 1.6

/* ─────────────────────────────────────────────────────────
 * A PEN'S OWN ACT. The frame above is shared; on top of it a pen may bring a flair, so no two pens do the same thing:
 *   start    when the pen starts writing its letter again (after its flight back)
 *   before   a moment before the flight (the ballpoint's click)
 *   after    a moment after it has written, before it glides home (the pencil's eraser, the brush's drips, the fountain
 *            pen's splatter, neon flickering on); it may leave the pen where it is (`stay`)
 *   paint    its own parts, every frame
 *   held     the selected pose at once (held states on the review strip)
 *   undo     unselected or left: its parts go back to rest, so the rest pose is the drawing
 * plus extra marks and back shapes, its own values (`vals`), its own flourish and pace.
 * ───────────────────────────────────────────────────────── */
type Values = Record<'q' | 'fly' | 'back' | 'ink' | 'lift' | 'tilt' | 'bead' | 'blot' | 'depth' | 'spin' | 'rub', MotionValue<number>>
export type Ctx = {
  root: Element
  v: Values & Record<string, MotionValue<number>>
  opts: Opts
  st: { on: boolean; run: number; flying: boolean; returning: boolean; erasing: boolean; stay: boolean }
  lineAt: Line
  REST_Q: number
  END_Q: number
  /** the pen's transform this frame (for a part that rides with the pen) */
  move: string
  /** still this click's act (not unselected or clicked again since) */
  alive: () => boolean
  /** a value to a target on a kit spring; resolves when it lands */
  to: (v: MotionValue<number>, target: number, t: typeof OPEN, bounce?: number) => Promise<void>
  /** keyframes on a value over a kit timing (times `stretch`) */
  keys: (v: MotionValue<number>, frames: number[], t: typeof OPEN, stretch?: number) => Promise<void>
}
export type Flair = {
  marks?: Ink[]
  back?: Shape[]
  vals?: string[]
  flourish?: Seg
  /** TURN stretched this much for the letter (writing is the meaning; a ballpoint scribbles faster) */
  writeSlow?: number
  /** how see-through the line is (a highlighter's band lets the words show) */
  lineAlpha?: number
  /** the pen's middle, along its axis: the pencil spins about it to bring its eraser down */
  mid?: number
  before?: (c: Ctx) => Promise<unknown> | void
  start?: (c: Ctx) => void
  after?: (c: Ctx) => Promise<unknown> | void
  paint?: (c: Ctx) => void
  held?: (c: Ctx) => void
  undo?: (c: Ctx, now: boolean) => void
}

function rigFor(lineAt: Line, REST_Q: number, width: Width, fl: Flair, lean: number) {
  const START = lineAt(0), END_Q = REST_Q + 1
  const F = frame(lean), AX = F.ax
  const MID = fl.mid ?? 7.5, PIVOT = F.at(MID, 0)
  const ALPHA = fl.lineAlpha ?? 1
  return function write(root: Element, to: IconState, o: Opts) {
    const r = rigOf(root, () => {
      const base = { q: M(REST_Q), fly: M(), back: M(), ink: M(1), lift: M(), tilt: M(), bead: M(), blot: M(), depth: M(), spin: M(), rub: M() }
      const v = { ...base, ...Object.fromEntries((fl.vals ?? []).map((k) => [k, M()])) } as Ctx['v']
      const opts: Opts = { slow: o.slow, now: false }
      const st = { on: false, run: 0, flying: false, returning: false, erasing: false, stay: false }
      let from: P = T0 // where the glide home starts
      const glass = glassOf(root)
      const pen = [...root.querySelectorAll<SVGElement>('.fr-glass, .fr-b-body')] // the pen: its glass and its painted body
      const line = [...root.querySelectorAll<SVGPathElement>('.fr-b-line')]
      const ghost = [...root.querySelectorAll<SVGPathElement>('.fr-b-ghost')]
      const bead = root.querySelector<SVGGElement>('.fr-m-bead')
      for (const el of [...pen, ...(bead ? [bead] : [])]) el.style.transformBox = 'view-box'
      const c: Ctx = {
        root, v, opts, st, lineAt, REST_Q, END_Q, move: '',
        alive: () => false,
        to: (x, target, t, bounce = 0) => Promise.resolve(go(x, target, t, bounce, opts)).then(() => undefined),
        keys: (x, frames, t, stretch = 1) => {
          if (opts.now) { x.jump(frames[frames.length - 1]!); return Promise.resolve() }
          return animate(x, frames, { duration: springOf(t, 0).visualDuration * stretch * opts.slow, ease: 'easeInOut' }).then(() => undefined)
        },
      }
      const paint = () => {
        const q = v.q.get(), l = v.lift.get(), flv = v.fly.get()
        // where the point is: on its flight back to the start, gliding home, or on the line where it is writing
        let tip: P
        const bk = v.back.get()
        if (st.flying) tip = [T0[0] + (START[0] - T0[0]) * flv, T0[1] + (START[1] - T0[1]) * flv]
        else if (st.returning) tip = [from[0] + (T0[0] - from[0]) * bk, from[1] + (T0[1] - from[1]) * bk]
        else tip = lineAt(q)
        const arc = st.flying ? flv : st.returning ? bk : 0
        const up = l + (st.flying || st.returning ? FLY_LIFT * Math.sin(Math.PI * Math.min(1, Math.max(0, arc))) : 0)
        const rub = v.rub.get()
        const x = tip[0] + up * AX[0] + rub, y = tip[1] + up * AX[1] // rubbing goes side to side
        const move = `translate(${(x - T0[0]).toFixed(3)}px,${(y - T0[1]).toFixed(3)}px) translate(${T0[0]}px,${T0[1]}px) rotate(${v.tilt.get().toFixed(2)}deg) translate(${-T0[0]}px,${-T0[1]}px) translate(${PIVOT[0]}px,${PIVOT[1]}px) rotate(${v.spin.get().toFixed(2)}deg) translate(${-PIVOT[0]}px,${-PIVOT[1]}px)`
        for (const el of pen) el.style.transform = move
        c.move = move
        const d = ribbon(lineAt, st.flying ? REST_Q : q, width)
        for (const el of line) { el.setAttribute('d', d); el.style.opacity = String(ALPHA * (st.flying ? Math.max(0, v.ink.get()) : 1)) }
        for (const el of ghost) el.style.opacity = String(ALPHA * (st.flying || q < REST_Q - 0.01 ? GHOST : 1))
        if (bead) {
          const b = Math.max(0, v.bead.get()), k = v.blot.get()
          bead.setAttribute('opacity', String(Math.min(1, b)))
          // the bead hangs under the point; squashed, it lies flat on the page
          bead.style.transform = `translate(${(x - T0[0]).toFixed(3)}px,${(y - T0[1] + BEAD.drop * (1 - k)).toFixed(3)}px) translate(${T0[0]}px,${T0[1]}px) scale(${(b * (1 + (BLOT.along - 1) * k)).toFixed(3)},${(b * (1 + (BLOT.across - 1) * k)).toFixed(3)}) translate(${-T0[0]}px,${-T0[1]}px)`
        }
        fl.paint?.(c)
        glass(v.depth.get())
      }
      for (const x of Object.values(v)) x.on('change', paint)
      return { v, st, opts, paint, c, setFrom: (p: P) => { from = p } }
    })
    const { v, st, opts, paint, c, setFrom } = r
    opts.slow = o.slow; opts.now = o.now

    if (home(to)) {
      go(v.depth, 0, HOME, 0, o); go(v.tilt, 0, HOME, 0, o); go(v.bead, 0, HOME, 0, o); go(v.blot, 0, HOME, 0, o)
      if (st.on) return // what it wrote stays written, the pen lifted at its end
      go(v.lift, 0, HOME, 0, o)
      return
    }
    if (to === 'hover') {
      go(v.depth, 0.15, OPEN, 0.3, o); go(v.blot, 0, PRESS, 0, o)
      if (st.on) {
        // unselect: the flourish is taken back while the pen, held beside the letter, leans back; its own marks go
        st.on = false; ++st.run; st.flying = false; st.erasing = false
        go(v.q, REST_Q, OPEN, 0, o); go(v.lift, HOVER.lift, OPEN, 0.2, o); go(v.tilt, HOVER.tilt, OPEN, 0.2, o); go(v.spin, 0, OPEN, 0, o); go(v.rub, 0, OPEN, 0, o)
        fl.undo?.(c, o.now)
        return
      }
      if (st.flying || v.q.get() < REST_Q - 0.01) return // mid-act
      go(v.lift, HOVER.lift, OPEN, 0.3, o); go(v.tilt, HOVER.tilt, OPEN, 0.3, o) // lifted off the page, leaning back
      go(v.bead, 1, OPEN, 0.4, o) // a bead of ink gathers at the point
      return
    }
    if (to === 'press') {
      go(v.depth, -0.15, PRESS, 0, o)
      if (st.on) return
      go(v.lift, PRESSED, PRESS, 0, o); go(v.tilt, 0, PRESS, 0, o) // down hard onto the page
      go(v.bead, 1, PRESS, 0, o); go(v.blot, 1, PRESS, 0, o) // the bead squashes into a blot
      return
    }
    if (to === 'on') {
      go(v.depth, 0.1, OPEN, 0.3, o)
      if (st.on) return // already written (a press on the selected pen let go)
      st.on = true; const me = ++st.run
      c.alive = () => st.on && st.run === me
      if (o.now) {
        st.flying = false; st.returning = true; setFrom(lineAt(END_Q)); v.back.jump(1); v.q.jump(END_Q); v.lift.jump(END_LIFT); v.tilt.jump(0); v.bead.jump(0); v.blot.jump(0); v.spin.jump(0); v.rub.jump(0)
        fl.held?.(c); paint(); return
      }
      st.flying = false; st.returning = false; st.stay = false; v.fly.jump(0); v.back.jump(0); v.ink.jump(1)
      go(v.bead, 0, PRESS, 0, opts); go(v.blot, 0, PRESS, 0, opts); go(v.tilt, 0, OPEN, 0, opts)
      Promise.resolve(fl.before?.(c))
        .then(() => {
          if (!c.alive()) return
          // the letter fades to a ghost, and the pen flies back to the start
          st.flying = true; paint()
          go(v.lift, 0, OPEN, 0, opts); go(v.ink, 0, OPEN, 0, opts)
          return hand(v.fly, 1, OPEN, opts, { stick: 0, tug: 0.1, over: 0.02, vary: 0.08 })
        })
        .then(() => {
          if (!c.alive()) return
          // it writes the whole letter again, then its flourish
          st.flying = false; v.q.jump(0); fl.start?.(c)
          return hand(v.q, END_Q, TURN, { ...opts, slow: opts.slow * (fl.writeSlow ?? WRITE_SLOW) }, GRIP)
        })
        .then(() => (c.alive() ? fl.after?.(c) : undefined))
        .then(() => {
          if (!c.alive()) return
          go(v.lift, END_LIFT, OPEN, LIFT_BOUNCE, opts)
          if (st.stay) return
          // it lifts off and glides back to its place beside the letter, held up
          setFrom(lineAt(v.q.get())); st.returning = true; v.back.jump(0)
          return hand(v.back, 1, OPEN, opts, { stick: 0, tug: 0.1, over: 0.02, vary: 0.08 })
        })
    }
  }
}

/** One pen: what is its own, set in the shared frame. */
export function writingTool(t: { body: Shape[]; glass: string; marks: Ink[]; width: Width; letter: Seg[]; flair?: Flair; lean?: number }): Icon {
  const fl = t.flair ?? {}
  const lineAt = lineOf(t.letter, fl.flourish), REST_Q = t.letter.length // the line at rest is the letter; the click writes it again, then the flourish
  const act: Act = { parts: {}, hover: {}, press: {}, on: {}, rig: rigFor(lineAt, REST_Q, t.width, fl, t.lean ?? 45) }
  const letter = ribbon(lineAt, REST_Q, t.width)
  return {
    drawing: {
      // the ghost lies exactly under the letter at rest, so it only shows while the letter is being written again
      back: [...t.body, ...(fl.back ?? []), { d: letter, cls: 'ghost' }, { d: letter, cls: 'line' }],
      glass: t.glass,
      marks: [...t.marks, ...(fl.marks ?? []), { d: circle(T0[0], T0[1], BEAD.r), cls: 'bead', free: true, hidden: true }],
    },
    act,
  }
}

/** the line's ribbon, for a pen that redraws it in its own way */
export { ribbon as ribbonOf }
