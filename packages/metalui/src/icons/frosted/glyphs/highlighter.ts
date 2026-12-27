import { OPEN, go } from '../kit'
import { LT0, inIcon, pt, writingTool, type Ctx, type Seg, frame } from './writing-tool'

/* ─────────────────────────────────────────────────────────
 * HIGHLIGHTER · click = it sweeps its band along the line again, then down onto the next line, and the words light up
 *
 *   rest     a long fat highlighter pointing down-left: its body dark, rounded, a band cut round it where the cap sits;
 *            its chisel tip and collar glass, the chisel's flat face printed on it; to its left, three lines of words:
 *            the middle one under its broad flat band (dark), its words showing pale through it; the others in ink.
 *            A highlighter does not write: it marks what is written (so it has no letter, unlike the other pens)
 *   its act  the band fades, the highlighter goes back to the line's start and sweeps it again, then swings down onto
 *            the next line and sweeps that too, its words turning pale as the band passes over them
 *   must not look like: Neon (a bullet tip, a letter), a chisel, a stick of butter
 * ───────────────────────────────────────────────────────── */

const { at, bodyD, bandD } = frame(24) // held at 24° (each tool at its own angle)

const CHISEL = { len: 2.6, half: 1.6 } // the chisel, cut at a slant
const COLLAR = { to: 4, half: 2 }
const BODY = { from: 3.4, end: 11.4, half: 2.4 } // fat, and held low, so shorter to stay on the grid
const CAP = { from: 7.4, to: 7.9 }
const WIDTH = 3.4 // the band
/** the band along the middle line, out to the chisel (letter space) */
const ROW_BAND: Seg[] = [[[2.2, 16.2], [5.2, 16.3], [8.6, 16.1], LT0]]
/** then down onto the next line and back along it */
const NEXT: Seg = [LT0, [13.6, 17.4], [12.6, 20.4], [2.4, 20.4]]
/** the words: three lines (letter space y), each a few words (x from, x to) */
const ROWS = { above: 12.2, marked: 16.2, next: 20.4 }
const WORDS: [number, number][] = [[2.6, 5], [5.8, 8.2], [9, 11]]
const word = (y: number, [a, b]: [number, number]) => `M${pt(inIcon([a, y]))}L${pt(inIcon([b, y]))}`
const W = 0.75 // a word's weight
const lit = (c: Ctx, now: boolean, to: number) => go(c.v.lit!, to, OPEN, 0, { ...c.opts, now })

export const icon = writingTool({
  lean: 24,
  body: [{ d: bodyD(BODY.from, BODY.end, BODY.half) + bandD(CAP.from, CAP.to, BODY.half - 0.4), cls: 'body' }],
  glass: `M${pt(at(-0.25, 1.2))}L${pt(at(0.4, -1.35))}L${pt(at(CHISEL.len, -CHISEL.half))}L${pt(at(CHISEL.len, -COLLAR.half))}L${pt(at(COLLAR.to, -COLLAR.half))}L${pt(at(COLLAR.to, COLLAR.half))}L${pt(at(CHISEL.len, COLLAR.half))}L${pt(at(CHISEL.len, CHISEL.half))}Z`,
  marks: [
    { d: `M${pt(at(0.15, 1.05))}L${pt(at(0.75, -1.1))}L${pt(at(1.6, -1.25))}L${pt(at(1.1, 1.2))}Z` }, // the chisel's flat face
    { d: `M${pt(at(CHISEL.len + 0.1, -COLLAR.half + 0.2))}L${pt(at(CHISEL.len + 0.1, COLLAR.half - 0.2))}`, w: 0.45 }, // the collar's lip
  ],
  width: () => WIDTH,
  letter: ROW_BAND,
  flair: {
    flourish: NEXT,
    vals: ['lit'],
    marks: [
      { d: WORDS.map((w) => word(ROWS.above, w)).join(''), w: W, free: true }, // the line above, in ink
      { d: WORDS.map((w) => word(ROWS.marked, w)).join(''), w: W, free: true, light: true }, // the marked line, pale through the band
      ...WORDS.map((w, i) => ({ d: word(ROWS.next, w), w: W, free: true, cls: `ink${i}` })), // the next line, in ink
      ...WORDS.map((w, i) => ({ d: word(ROWS.next, w), w: W, free: true, light: true, hidden: true, cls: `pale${i}` })), // and pale, once marked
    ],
    start: (c) => c.v.lit!.jump(1),
    paint: (c) => {
      // on the next line, each word turns pale once the band has passed over it
      const q = c.v.q.get(), on = Math.max(0, Math.min(1, c.v.lit!.get()))
      const head = q > c.REST_Q ? c.lineAt(q)[0] : Infinity // the band's head, moving left along the next line
      WORDS.forEach(([, b], i) => {
        const x = inIcon([b, ROWS.next])[0]
        const k = q > c.REST_Q + 0.2 ? Math.max(0, Math.min(1, (x - head) / 1.2 + 0.2)) * on : 0
        c.root.querySelector(`.fr-m-pale${i}`)?.setAttribute('opacity', String(k))
        c.root.querySelector(`.fr-m-ink${i}`)?.setAttribute('opacity', String(1 - k))
      })
    },
    held: (c) => c.v.lit!.jump(1),
    undo: (c, now) => lit(c, now, 0),
  },
})
