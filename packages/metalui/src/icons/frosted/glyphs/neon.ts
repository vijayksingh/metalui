import { OPEN, TURN, go } from '../kit'
import { LT0, pt, writingTool, type Ctx, type Seg, frame } from './writing-tool'

/* ─────────────────────────────────────────────────────────
 * NEON · click = the marker draws its letter again in one bright even line
 *
 *   rest     a chunky marker pointing down-left: its body dark and rounded, a band cut round it where the cap sits; its
 *            felt bullet tip and the collar holding it glass, the felt's seam printed on it; to its left, dark, the
 *            cursive e it has drawn, one bold even line
 *   its line bold and even, the felt the same width whichever way it goes
 *   must not look like: the Highlighter (a chisel, a broad band), a lipstick, a bullet
 *   its act  once its e is drawn the tube switches on: it flickers, catches, and holds a glow
 * ───────────────────────────────────────────────────────── */

const { at, bodyD, bandD } = frame(36) // held at 36° (each tool at its own angle)

const FELT = { len: 2.2, half: 0.95 } // the felt bullet, round at its point
const COLLAR = { to: 4, half: 1.6 } // the collar it sits in
const BODY = { from: 3.4, end: 13, half: 2.2 } // chunky
const CAP = { from: 7.8, to: 8.3 } // where the cap sits, a band cut round the body
const WIDTH = 1.9
/** the cursive e: up into its eye, round it, down and out to the point */
const E: Seg[] = [
  [[2.4, 18.6], [5.8, 17.6], [9.8, 13.4], [8.6, 10.6]],
  [[8.6, 10.6], [7.4, 8], [3, 9.8], [3.6, 14.2]],
  [[3.6, 14.2], [4.2, 18.8], [9.4, 18.6], LT0],
]

const glow = (c: Ctx, now: boolean, to: number) => go(c.v.glow!, to, OPEN, 0, { ...c.opts, now })

export const icon = writingTool({
  lean: 36,
  body: [{ d: bodyD(BODY.from, BODY.end, BODY.half) + bandD(CAP.from, CAP.to, BODY.half - 0.4), cls: 'body' }],
  glass: `M${pt(at(0, -0.5))}Q${pt(at(-0.15, 0))} ${pt(at(0, 0.5))}L${pt(at(FELT.len, FELT.half))}L${pt(at(FELT.len, COLLAR.half))}L${pt(at(COLLAR.to, COLLAR.half))}L${pt(at(COLLAR.to, -COLLAR.half))}L${pt(at(FELT.len, -COLLAR.half))}L${pt(at(FELT.len, -FELT.half))}Z`,
  marks: [
    { d: `M${pt(at(0.4, 0))}L${pt(at(FELT.len - 0.2, 0))}`, w: 0.4 }, // the felt's seam
    { d: `M${pt(at(FELT.len + 0.1, -COLLAR.half + 0.2))}L${pt(at(FELT.len + 0.1, COLLAR.half - 0.2))}`, w: 0.45 }, // the collar's lip
  ],
  width: () => WIDTH,
  letter: E,
  flair: {
    vals: ['glow'],
    after: async (c) => { await c.keys(c.v.glow!, [0, 1, 0.1, 0.9, 0.2, 1, 0.55, 1], TURN, 1.4) }, // flicker, catch, hold
    paint: (c) => {
      const g = Math.max(0, c.v.glow!.get())
      c.root.querySelectorAll<SVGElement>('.fr-b-line').forEach((el) => {
        if (!(el.getAttribute('fill') ?? '').startsWith('url(')) return // the coloured letter only: lit, the texture over it turned the letter black
        el.style.filter = g > 0.01 ? `brightness(${(1 + 0.6 * g).toFixed(2)}) drop-shadow(0 0 ${(1.4 * g).toFixed(2)}px rgba(255,255,255,${(0.95 * g).toFixed(2)}))` : ''
      })
    },
    held: (c) => c.v.glow!.jump(1),
    undo: (c, now) => glow(c, now, 0),
  },
})
