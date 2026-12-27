import { animate } from 'motion'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, go, knock, partsOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * TEXT AND EDITING · click = clack, clack, clack, ding: a typewriter
 *
 *   rest     a typewriter: its dark body and its roller, a glass sheet
 *            rolled into it with a line already typed and a second begun
 *   hover    the invitation: a type arm rises from behind the roller, ready
 *            to strike
 *   press    the key half down: the arm higher
 *
 *   click
 *    0–330ms  three letters strike the sheet, clack clack clack: each lands
 *             at the strike point and the sheet steps left with the carriage
 *    330ms    the line is full: the little bell rings (a spark at the
 *             body's corner)
 *    +60ms    the carriage slides home to the right, and the sheet feeds up
 *             a line, ready for the next
 *
 *   selected  the line typed, the sheet fed up, the carriage home
 *   unselect  the sheet rolls back down a line and the new letters fade
 *   leave     one quick slide home
 *   must not look like: a keyboard, a printer, a document
 *
 * One value types (`typed`, 0 → 3 letters, a strike a third of the way);
 * the carriage steps by whole letters, so the sheet moves because a letter
 * was struck. The line's end (caught, never timed) rings the bell, and the
 * bell sends the carriage home.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  strikes: [0, 330], // ms: `typed` 0 → 3 (TYPE_MS, linear: a strike every 110 ms)
  bell: 330, // ms: caught at the line's end: the spark (`ding` knocked, OPEN)
  return: 390, // ms: the carriage home (`ret` OPEN, a little bounce): the sheet slides right and feeds up a line
}

/* the drawing (24 grid) */
const BODY = { x: 1.4, y: 15.2, w: 21.2, h: 7, r: 3 } // the dark typewriter body
const ROLLER = { x: 2.6, y: 12.2, w: 15.6, h: 3.6, r: 1.8 } // the dark roller: the carriage, which moves with the sheet
const SHEET = { x: 4.6, y: 1.6, w: 12, h: 12.8, r: 1.1 } // the glass sheet rolled into it
const STRIKE = { x: 12.4, y: 10.4 } // where a letter lands
const LINE = 3 // a line's height: the feed
const STEP = 1.8 // a letter's width: the carriage's step
const LETTERS = 3
const TYPED = [{ y: STRIKE.y - LINE, x0: 6.8, n: 5 }] // the line already typed
const BEGUN = 2 // letters already on the line being typed, left of the strike point
const GLYPH = { w: 1.1, h: 1.7 } // a letter
const SPARK = { x: 19.8, y: 12.6 } // where the bell rings, at the body's top right
const ARM = { x: STRIKE.x, from: 16.4, rest: 13.4, ready: 11.8 } // the type arm, pale, rising from behind the roller
const TYPE_MS = 330

const f = (n: number) => n.toFixed(3)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const glyph = (x: number, y: number) => box(+f(x - GLYPH.w / 2), +f(y - GLYPH.h / 2), GLYPH.w, GLYPH.h, 0.3)
/** the line being typed, in the sheet's own frame: the letters begun, then those struck so far (a letter lands when the arm
 *  reaches the sheet, a third of the way into its strike; the carriage steps after) */
const lineAt = (n: number) => {
  let d = ''
  for (let i = -BEGUN; i < Math.min(LETTERS, Math.floor(n + 0.64)); i++) d += glyph(STRIKE.x + i * STEP, STRIKE.y)
  return d
}
const sparkAt = (k: number) => [-90, -45, 0, -135, 45].map((deg) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a); return `M${f(SPARK.x + c * 0.9)} ${f(SPARK.y + n * 0.9)}L${f(SPARK.x + c * (0.9 + 1.6 * k))} ${f(SPARK.y + n * (0.9 + 1.6 * k))}` }).join('') // the bell's ring: rays all round

function textEditing(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { typed: M(), ret: M(), feed: M(), ding: M(), arm: M(), fade: M(1), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, typing: false }
    const carriage = partsOf(root, '.fr-glass, .fr-b-roller')
    const line = [...root.querySelectorAll<SVGPathElement>('.fr-m-line')]
    const text = [...root.querySelectorAll<SVGPathElement>('.fr-m-line, .fr-m-typed')] // the feed moves the type up the sheet, not the sheet off its roller
    const sparkG = root.querySelector<SVGGElement>('.fr-m-spark'), spark = sparkG?.querySelector('path')
    const armG = root.querySelector<SVGGElement>('.fr-m-arm'), arm = armG?.querySelector('path')
    const glass = glassOf(root)
    const paint = () => {
      const t = Math.max(0, v.typed.get()), ret = v.ret.get()
      // the carriage: stepped left by each letter struck, slid home by the return; the sheet fed up by the return
      const struck = Math.min(LETTERS, Math.floor(t + 1e-6)) + clamp((t % 1) * 4 - 3) // a step happens at the end of each strike
      const x = -STEP * struck * (1 - clamp(ret)), y = -LINE * v.feed.get()
      for (const el of carriage) el.style.transform = `translate(${f(x)}px,0px)`
      for (const el of text) el.style.transform = `translate(0px,${f(y)}px)`
      for (const e of line) { e.setAttribute('d', lineAt(t)); e.setAttribute('opacity', f(clamp(v.fade.get()))) }
      // a strike: the arm up to the strike point and back, once per letter
      const phase = t >= LETTERS ? 0 : Math.sin(Math.PI * clamp((t % 1) * 1.4))
      const a = Math.max(v.arm.get(), phase)
      armG?.setAttribute('opacity', f(clamp(a * 3)))
      arm?.setAttribute('d', `M${ARM.x} ${ARM.from}V${f(ARM.rest - (ARM.rest - STRIKE.y - 0.8) * a)}`)
      const k = clamp(v.ding.get())
      sparkG?.setAttribute('opacity', f(k)); spark?.setAttribute('d', sparkAt(k))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o); go(v.arm, 0, HOME, 0, o)
    if (st.on) return // typed stays typed
    st.typing = false
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) {
      // unselect: the sheet rolls back down a line, the new letters fade
      st.on = false; st.typing = false
      go(v.fade, 0, OPEN, 0, o)
      go(v.feed, 0, OPEN, 0.2, o)
      setTimeout(() => { if (!st.on) { v.typed.jump(0); v.ret.jump(0); v.feed.jump(0); v.fade.jump(1) } }, 260 * o.slow)
      return
    }
    if (st.typing) return
    go(v.arm, 0.55, OPEN, 0.3, o) // a type arm rises, ready
    return
  }
  if (to === 'press') { if (!st.on) go(v.arm, 0.8, PRESS, 0, o); return }
  if (to === 'on') {
    if (st.on) return // the release of a press after the line
    st.on = true
    if (o.now) { v.typed.jump(LETTERS); v.ret.jump(1); v.feed.jump(1); return }
    st.typing = true
    go(v.arm, 0, PRESS, 0, o)
    v.ret.jump(0); v.feed.jump(0); v.fade.jump(1)
    animate(v.typed, LETTERS, { duration: (TYPE_MS / 1000) * o.slow, ease: 'linear' }).then(() => {
      if (!st.typing) return
      st.typing = false
      knock(v.ding, 1, 0, OPEN, 0, opts) // ding: the line is full
      setTimeout(() => { if (st.on) { go(v.ret, 1, OPEN, 0.3, opts); go(v.feed, 1, OPEN, 0.2, opts); knock(v.depth, -0.06, 0, PRESS, 0.4, opts) } }, 60 * o.slow) // the carriage home, the sheet fed up a line
    })
  }
}

const TEXT_EDITING: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: textEditing,
}

// a typewriter: the dark body and roller, a glass sheet with a typed line and one begun; the arm and the bell's spark (brought in by the act)
export const icon: Icon = {
  drawing: {
    back: [box(BODY.x, BODY.y, BODY.w, BODY.h, BODY.r), { d: box(ROLLER.x, ROLLER.y, ROLLER.w, ROLLER.h, ROLLER.r), cls: 'roller' }],
    glass: box(SHEET.x, SHEET.y, SHEET.w, SHEET.h, SHEET.r),
    marks: [
      { d: TYPED.map((l) => Array.from({ length: l.n }, (_, i) => glyph(l.x0 + i * STEP, l.y)).join('')).join(''), cls: 'typed' },
      { d: lineAt(0), cls: 'line' },
      { d: `M${ARM.x} ${ARM.from}V${ARM.rest}`, w: 1.3, cls: 'arm', free: true, light: true, hidden: true },
      { d: sparkAt(1), w: 1.1, cls: 'spark', free: true, light: true, hidden: true },
    ],
  },
  act: TEXT_EDITING,
}

void TIMING
