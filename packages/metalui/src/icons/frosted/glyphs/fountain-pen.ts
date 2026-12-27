import { OPEN, PRESS, go } from '../kit'
import { FLOURISH, LT0, inIcon, pt, writingTool, type Ctx, type Seg, frame } from './writing-tool'
import { circle } from '../shapes'

/* ─────────────────────────────────────────────────────────
 * FOUNTAIN PEN · click = the nib writes on, its line swelling on the downstroke
 *
 *   rest     a fountain pen pointing down-left: its body dark, rounded at the end, a gold band cut across it; its nib
 *            glass, the slit running up from the point to the breather hole printed on it; to its left, dark, the
 *            cursive d it has written, thick where the nib came down and thin where it went up
 *   its line a broad nib held at an angle: wide on the downstrokes, a hairline on the upstrokes and across
 *   must not look like: the Pencil (a straight cone, an even line), a rocket, a spade
 *   its act  after its flourish it flicks: the nib snaps up and a spray of ink drops lands round the flourish's end
 * ───────────────────────────────────────────────────────── */

const { at, bodyD, bandD } = frame(52) // held at 52° (each tool at its own angle)

const NIB = { len: 4.6, half: 1.9, over: 1 } // the nib: its shoulders `len` from the point, reaching `over` onto the body
const BODY = { from: 3.6, end: 15.4, half: 1.85 } // the painted body, from under the nib's shoulders to its rounded end
const BAND = { from: 6.4, to: 6.9 } // the gold band, cut across the body (a cut must stay inside the shape it is cut from, or it fills)
const HOLE = { s: 2.8, r: 0.45 } // the breather hole
const SLIT = [0.4, 2.3] // the slit, from just above the point to just under the hole
/** a broad nib held with its edge at EDGE: the line is widest moving across the edge, a hairline moving along it */
const EDGE: [number, number] = [0.8, -0.6] // the nib's edge, rising to the right (about 37°)
const THIN = 0.65, THICK = 2.6
/** the cursive d it has written: the bowl, the stem up thin and back down thick, out to the point */
const D: Seg[] = [
  [[8, 12.6], [6.6, 11.4], [3.2, 12.4], [3.4, 15.6]], // over the top of the bowl, round to the left
  [[3.4, 15.6], [3.6, 18.6], [7.4, 18.4], [8.6, 15.2]], // under it and up the right side
  [[8.6, 15.2], [9.4, 12], [9.6, 6], [9.2, 3.6]], // the stem, up: a hairline
  [[9.2, 3.6], [9, 8], [8.8, 14.6], [9.6, 16.8]], // and down again over it: full width
  [[9.6, 16.8], [10.2, 17.8], [11, 17.2], LT0], // out to the point
]

/** the ink a flick throws, round the flourish's end (letter space): x, y, radius */
const SPLAT: [number, number, number][] = [[1.6, 19.2, 0.55], [3.6, 18.6, 0.4], [0.9, 21.6, 0.35], [4.6, 20, 0.28], [2.4, 17.6, 0.24]]
const splat = (c: Ctx, now: boolean, to: number) => go(c.v.splat!, to, OPEN, 0.45, { ...c.opts, now })
void FLOURISH

export const icon = writingTool({
  lean: 52,
  body: [{ d: bodyD(BODY.from, BODY.end, BODY.half) + bandD(BAND.from, BAND.to, BODY.half - 0.4), cls: 'body' }],
  glass: `M${pt(at(0, 0))}Q${pt(at(2.1, -NIB.half - 0.2))} ${pt(at(NIB.len, -NIB.half))}L${pt(at(NIB.len + NIB.over, -NIB.half))}L${pt(at(NIB.len + NIB.over, NIB.half))}L${pt(at(NIB.len, NIB.half))}Q${pt(at(2.1, NIB.half + 0.2))} ${pt(at(0, 0))}Z`,
  marks: [
    { d: circle(...at(HOLE.s, 0), HOLE.r) }, // the breather hole
    { d: `M${pt(at(SLIT[0]!, 0))}L${pt(at(SLIT[1]!, 0))}`, w: 0.42 }, // the slit
    { d: `M${pt(at(NIB.len - 0.4, -NIB.half + 0.5))}Q${pt(at(NIB.len - 1.3, 0))} ${pt(at(NIB.len - 0.4, NIB.half - 0.5))}`, w: 0.4 }, // the shoulder's engraving
  ],
  letter: D,
  width: (dx, dy) => THIN + (THICK - THIN) * Math.abs(dx * EDGE[1] - dy * EDGE[0]),
  flair: {
    vals: ['splat'],
    marks: SPLAT.map(([x, y, r], i) => ({ d: circle(...inIcon([x, y]), r), cls: `splat${i}`, free: true, hidden: true })),
    after: async (c) => {
      // the flick: the nib snaps up and back, and the ink flies
      splat(c, false, 1)
      await c.keys(c.v.tilt, [0, -16, 7, 0], PRESS, 3)
    },
    paint: (c) => {
      const k = c.v.splat!.get()
      c.root.querySelectorAll<SVGGElement>('[class^="fr-m-splat"]').forEach((g, i) => {
        const s = Math.max(0, Math.min(1.3, k * 2.2 - i * 0.28))
        const [x, y] = inIcon([SPLAT[i]![0], SPLAT[i]![1]])
        g.setAttribute('opacity', String(Math.min(1, s * 3)))
        g.style.transformBox = 'view-box'
        g.style.transform = `translate(${x}px,${y}px) scale(${s}) translate(${-x}px,${-y}px)`
      })
    },
    held: (c) => c.v.splat!.jump(1),
    undo: (c, now) => splat(c, now, 0),
  },
})
