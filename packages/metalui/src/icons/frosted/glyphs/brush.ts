import { TURN, go } from '../kit'
import { LT0, inIcon, pt, writingTool, type Ctx, type Seg, frame } from './writing-tool'
import { circle } from '../shapes'

/* ─────────────────────────────────────────────────────────
 * BRUSH · click = the bristles lay the letter down again, fat where they press and thin where they lift
 *
 *   rest     a brush pointing down-left: its long thin handle dark; its tuft of bristles and the metal ferrule that holds
 *            them glass, the ferrule's crimps and a parting in the bristles printed on it; to its left, dark, the
 *            cursive s it has painted, fat on the way down and thin on the way up
 *   its line pressure: full on every downstroke, a hairline going up
 *   must not look like: the Fountain pen (a nib, a gold band), a feather, a torch
 *   its act  the paint is wet: when it has laid the s and its flourish, drips run down from the bottom of the stroke
 * ───────────────────────────────────────────────────────── */

const { at, bodyD } = frame(72) // held at 72° (each tool at its own angle)

const TUFT = { len: 4.6, half: 1.8 } // the bristles, swelling from the point to the ferrule
const FERRULE = { to: 6.6, half: 1.45 } // the metal band, from the tuft to the handle
const HANDLE = { from: 6, end: 15.2, half: 0.95 } // long and thin, rounded at its end
const THIN = 0.7, FULL = 3.3
/** the cursive s: up its back, over the top and down the curve, round the bottom, out to the point */
const S: Seg[] = [
  [[2.6, 19.2], [4.6, 17.2], [6.6, 12.4], [7.2, 7.6]],
  [[7.2, 7.6], [8.6, 10.2], [10.4, 13.2], [9.2, 15.9]],
  [[9.2, 15.9], [8.2, 18.6], [4.4, 18.6], [4.2, 16.4]],
  [[4.2, 16.4], [6, 19], [9.6, 18.6], LT0],
]

/** where paint drips from (letter space): x, y at the stroke, and how far it runs */
const DRIPS: [number, number, number][] = [[5.4, 18.8, 2.4], [8.8, 18.7, 1.6], [3.6, 21.1, 1.2]]
const drip = ([x, y, l]: [number, number, number]) => {
  const [a, b] = inIcon([x, y]), len = l * 0.8
  return `M${a - 0.32} ${b}Q${a - 0.36} ${b + len - 0.4} ${a} ${b + len}Q${a + 0.36} ${b + len - 0.4} ${a + 0.32} ${b}Z` + circle(a, b + len, 0.5)
}
const run = (c: Ctx, now: boolean, to: number) => go(c.v.drip!, to, TURN, 0, { ...c.opts, now })

export const icon = writingTool({
  lean: 72,
  body: [{ d: bodyD(HANDLE.from, HANDLE.end, HANDLE.half), cls: 'body' }],
  glass: `M${pt(at(0, 0))}C${pt(at(1.3, -TUFT.half - 0.3))} ${pt(at(3.2, -TUFT.half))} ${pt(at(TUFT.len, -FERRULE.half))}L${pt(at(FERRULE.to, -FERRULE.half))}L${pt(at(FERRULE.to, FERRULE.half))}L${pt(at(TUFT.len, FERRULE.half))}C${pt(at(3.2, TUFT.half))} ${pt(at(1.3, TUFT.half + 0.3))} ${pt(at(0, 0))}Z`,
  marks: [
    { d: [5.3, 5.9].map((s) => `M${pt(at(s, -FERRULE.half + 0.15))}L${pt(at(s, FERRULE.half - 0.15))}`).join(''), w: 0.4 }, // the ferrule's crimps
    { d: `M${pt(at(1, 0.1))}Q${pt(at(2.5, -0.4))} ${pt(at(4.1, 0.15))}`, w: 0.4 }, // a parting in the bristles
  ],
  width: (_dx, dy) => THIN + (FULL - THIN) * Math.max(0, dy), // pressed on the way down
  letter: S,
  flair: {
    vals: ['drip'],
    marks: DRIPS.map((d, i) => ({ d: drip(d), cls: `drip${i}`, free: true, hidden: true })),
    after: (c) => { run(c, false, 1) },
    paint: (c) => {
      const k = c.v.drip!.get()
      c.root.querySelectorAll<SVGGElement>('[class^="fr-m-drip"]').forEach((g, i) => {
        const s = Math.max(0, Math.min(1, k * 1.6 - i * 0.3))
        const [x, y] = inIcon([DRIPS[i]![0], DRIPS[i]![1]])
        g.setAttribute('opacity', s > 0.01 ? '1' : '0')
        g.style.transformBox = 'view-box'
        g.style.transform = `translate(${x}px,${y}px) scale(1,${s}) translate(${-x}px,${-y}px)` // it runs down from the stroke
      })
    },
    held: (c) => c.v.drip!.jump(1),
    undo: (c, now) => run(c, now, 0),
  },
})
