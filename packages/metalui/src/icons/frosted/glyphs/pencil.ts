import { OPEN, PRESS, TURN, go } from '../kit'
import { L, LT0, inIcon, poly, pt, writingTool, type Ctx, type Seg, frame } from './writing-tool'
import { circle } from '../shapes'

/* ─────────────────────────────────────────────────────────
 * PENCIL · click = the pencil writes on, and its line is there because the point touched
 *
 *   rest     a pencil pointing down-left: its painted body dark, rounded at the eraser end; its sharpened wood glass, the
 *            scalloped edge and graphite point printed on it; to its left, dark, the cursive l it has written, running
 *            out to its point.
 *   its line an even graphite line, the same width whichever way it goes
 *   must not look like: Try it (a pen over a sheet), the generic edit icon, a rocket
 *   its act  after the l it writes a wrong stroke, lifts, flips end over end so its eraser comes down on the mistake,
 *            rubs it out side to side (crumbs fall), flips back and lifts: a pencil is the one pen you can undo
 * ───────────────────────────────────────────────────────── */

const { at, bodyD } = frame(45) // held at 45° (each tool at its own angle)

const BODY = { cone: 4.4, end: 15.2, half: 1.85 } // the sharpened wood ends at `cone`; the painted body runs to `end`, capped by the eraser
const LEAD = 1.4 // the graphite point's length
const LEAD_W = (BODY.half * LEAD) / BODY.cone // the point is the cone's own tip, in graphite
const WIDTH = 2 // bold, so the written line is a plane, not a hairline

/** the wrong stroke it writes after its l, which it then rubs out */
const MISTAKE: Seg = [LT0, [13.4, 13.6], [12, 19.6], [14.8, 16.2]]
/** eraser crumbs, where it rubbed (letter space): x, y, radius */
const CRUMBS: [number, number, number][] = [[13.4, 18.6, 0.42], [15.2, 17.6, 0.34], [12.2, 19.4, 0.3], [14.6, 19.6, 0.36]]
const crumb = (c: Ctx, now: boolean, to: number) => go(c.v.crumbs!, to, OPEN, 0, { ...c.opts, now })

export const icon = writingTool({
  lean: 45,
  body: [{ d: bodyD(BODY.cone - 1.2, BODY.end, BODY.half), cls: 'body' }], // from under the wood to the eraser
  glass: `M${pt(at(0, 0))}L${pt(at(BODY.cone + 1.4, -BODY.half))}L${pt(at(BODY.cone + 1.4, BODY.half))}Z`, // the sharpened wood, reaching a little over the body
  marks: [
    { d: `M${pt(at(BODY.cone, -BODY.half))}Q${pt(at(BODY.cone - 0.8, -BODY.half / 2))} ${pt(at(BODY.cone, 0))}T${pt(at(BODY.cone, BODY.half))}`, w: 0.5 }, // the scalloped edge where the paint was cut away
    { d: poly([at(0.2, 0), at(LEAD, -LEAD_W), at(LEAD, LEAD_W)]) }, // the graphite point
  ],
  width: () => WIDTH,
  letter: L,
  flair: {
    flourish: MISTAKE,
    mid: BODY.end / 2, // spun half a turn about its middle, the eraser lands where the point was
    vals: ['crumbs'],
    marks: CRUMBS.map(([x, y, r], i) => ({ d: circle(...inIcon([x, y]), r), cls: `crumb${i}`, free: true, hidden: true })),
    after: async (c) => {
      c.st.stay = true
      await c.to(c.v.lift, 1.6, PRESS) // off the paper
      await c.to(c.v.spin, 180, TURN, 0.12) // end over end: the eraser comes down
      await c.to(c.v.lift, -0.2, PRESS)
      // it rubs the mistake out, side to side, working back along it; crumbs fall
      crumb(c, false, 1)
      await Promise.all([c.keys(c.v.rub, [0, 0.9, -0.9, 0.9, -0.9, 0.7, -0.4, 0], OPEN, 2.6), c.to(c.v.q, c.REST_Q, TURN)])
      await c.to(c.v.lift, 1.4, PRESS)
      await c.to(c.v.spin, 0, TURN, 0.12) // and back, point down
    },
    paint: (c) => {
      const k = Math.max(0, Math.min(1, c.v.crumbs!.get()))
      c.root.querySelectorAll('[class^="fr-m-crumb"]').forEach((g, i) => g.setAttribute('opacity', String(Math.max(0, Math.min(1, k * 4 - i * 0.7)))))
    },
    held: (c) => { c.st.returning = false; c.v.q.jump(c.REST_Q); c.v.crumbs!.jump(1) },
    undo: (c, now) => crumb(c, now, 0),
  },
})
