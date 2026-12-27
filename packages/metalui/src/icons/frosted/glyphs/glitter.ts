import { OPEN, go } from '../kit'
import { LT0, lineFor, pt, writingTool, type Ctx, type Seg, frame } from './writing-tool'

/* ─────────────────────────────────────────────────────────
 * GLITTER · click = the gel pen writes its letter again, sparkling
 *
 *   rest     a gel pen pointing down-left: its barrel clear (glass) with sparkles printed on it; behind it, dark, its ink
 *            refill down the middle, its grip and its end cap; to its left, dark, the cursive b it has written
 *   its line even and smooth, gel's
 *   must not look like: the Ballpoint (a dark body, a clip, the h), a test tube
 *   its act  as it writes the b again, sparkles pop and twinkle along the line where the pen has passed, and stay
 * ───────────────────────────────────────────────────────── */

const { at, bodyD } = frame(56) // held at 56° (each tool at its own angle)

const TIP = 2 // the cone, from the point to the barrel
const BARREL = { end: 15.2, half: 1.7 } // clear, rounded at its end
const GRIP = { from: 2.2, to: 5.2, half: 1.9 } // dark, under the clear barrel
const CAP = { from: 13, end: 15.5, half: 1.85 } // the end cap, dark
const REFILL = { from: 1.2, to: 13.4, half: 0.7 } // the ink refill down the middle, dark behind the clear barrel (as a mark alone, the barrel had nothing dark behind it and faded)
const WIDTH = 1.6
/** a four-pointed sparkle */
const star = ([x, y]: [number, number], r: number) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`
/** the cursive b: up and round its loop, down the stem, round the bowl, out to the point */
const B: Seg[] = [
  [[2.4, 19.4], [4.8, 18.4], [7, 12], [7.2, 7.4]],
  [[7.2, 7.4], [7.4, 3.6], [3.8, 3.6], [4.4, 7.4]],
  [[4.4, 7.4], [4.8, 11.6], [4.4, 15.8], [4.6, 18]],
  [[4.6, 18], [5.4, 13], [10, 11.8], [9.6, 15.4]],
  [[9.6, 15.4], [9.2, 18.4], [6.4, 18.6], [6.8, 16.8]],
  [[6.8, 16.8], [8.6, 16.4], [10.4, 16.6], LT0],
]

/** where the sparkles sit along its line (as q: piece and share), which side of the line, and their size */
const SPARKS: [number, number, number][] = [[0.5, 1, 0.7], [1.5, -1, 0.55], [2.4, 1, 0.6], [3.3, -1, 0.5], [4.4, 1, 0.65], [5.3, -1, 0.5], [6.4, 1, 0.7]]
const sparkle = (c: Ctx, now: boolean, to: number) => go(c.v.spark!, to, OPEN, 0, { ...c.opts, now })
const backOut = (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 // a pop that overshoots and settles

export const icon = writingTool({
  lean: 56,
  body: [{ d: bodyD(GRIP.from, GRIP.to, GRIP.half) + bodyD(CAP.from, CAP.end, CAP.half) + bodyD(REFILL.from, REFILL.to, REFILL.half), cls: 'body' }],
  glass: `M${pt(at(0, 0))}L${pt(at(TIP, -BARREL.half * 0.75))}L${pt(at(TIP, -BARREL.half))}L${pt(at(BARREL.end, -BARREL.half))}A${BARREL.half} ${BARREL.half} 0 0 1 ${pt(at(BARREL.end, BARREL.half))}L${pt(at(TIP, BARREL.half))}L${pt(at(TIP, BARREL.half * 0.75))}Z`,
  marks: [
    { d: star(at(8, -0.9), 0.6) + star(at(10.6, 0.85), 0.45) + star(at(6.4, 0.9), 0.4) }, // sparkles in the ink
  ],
  width: () => WIDTH,
  letter: B,
  flair: {
    vals: ['spark'],
    marks: SPARKS.map(([q, side, r], i) => {
      const line = lineFor(B), [x, y] = line(q), [x2, y2] = line(q + 0.02), len = Math.hypot(x2 - x, y2 - y) || 1
      const p: [number, number] = [x - ((y2 - y) / len) * side * 1.3, y + ((x2 - x) / len) * side * 1.3]
      return { d: star(p, r), cls: `spark${i}`, free: true, hidden: true }
    }),
    start: (c) => c.v.spark!.jump(1),
    paint: (c) => {
      const on = c.v.spark!.get(), q = c.v.q.get(), line = c.lineAt
      c.root.querySelectorAll<SVGGElement>('[class^="fr-m-spark"]').forEach((g, i) => {
        const [sq, side] = SPARKS[i]!, k = Math.max(0, Math.min(1, (q - sq) / 0.35)) * Math.max(0, Math.min(1, on))
        const [x, y] = line(sq), [x2, y2] = line(sq + 0.02), len = Math.hypot(x2 - x, y2 - y) || 1
        const cx = x - ((y2 - y) / len) * side * 1.3, cy = y + ((x2 - x) / len) * side * 1.3
        g.setAttribute('opacity', k > 0.01 ? '1' : '0')
        g.style.transformBox = 'view-box'
        g.style.transform = `translate(${cx}px,${cy}px) rotate(${(45 * (1 - k)).toFixed(1)}deg) scale(${backOut(k).toFixed(3)}) translate(${-cx}px,${-cy}px)`
      })
    },
    held: (c) => c.v.spark!.jump(1),
    undo: (c, now) => sparkle(c, now, 0),
  },
})
