import { PRESS } from '../kit'
import { LT0, poly, pt, writingTool, type Seg, frame } from './writing-tool'
import { circle } from '../shapes'

/* ─────────────────────────────────────────────────────────
 * BALLPOINT · click = the ball rolls the letter out again, in a thin even line
 *
 *   rest     a slim ballpoint pointing down-left: its body dark, rounded at the end, its clip standing off one side;
 *            its tip glass, a cone with the ball printed at its point and a ring where it meets the body; to its left,
 *            dark, the cursive h it has written, in a thin even line
 *   its line thin and even: a ball rolls the same width whichever way it goes
 *   must not look like: the Pencil (a scalloped cone, a bolder line), a syringe
 *   its act  first the click: its button at the end goes in and out; then it scribbles, fast, the h and a zigzag
 *            under it
 * ───────────────────────────────────────────────────────── */

const { at, bodyD } = frame(60) // held at 60° (each tool at its own angle)

const TIP = { len: 3.8, half: 1.4 } // the cone, from the ball to the body
const BODY = { from: 3, end: 15.8, half: 1.4 } // slim
const CLIP = { from: 9.6, to: 14.4, off: 1.8, w: 0.5 } // the clip, standing off the body's upper side
const WIDTH = 1.15 // a ballpoint's thin line
/** the cursive h: up and round the loop, down the stem, over the hump, out to the point */
const H: Seg[] = [
  [[2.4, 19.4], [4.6, 18.6], [6.6, 12], [6.8, 7.6]],
  [[6.8, 7.6], [7, 3.8], [3.6, 3.8], [4.2, 7.6]],
  [[4.2, 7.6], [4.6, 11.6], [4.4, 15.6], [4.4, 18.2]],
  [[4.4, 18.2], [4.8, 13.4], [9.4, 10.4], [9.4, 14.6]],
  [[9.4, 14.6], [9.4, 16.6], [10.2, 17.4], LT0],
]

/** the scribble under its h: a fast zigzag back to the left */
const SCRIBBLE: Seg = [LT0, [8, 23.4], [6, 15.6], [2.6, 20.6]]
const KNOB = { from: BODY.end + 0.6, to: BODY.end + 1.6, half: 0.7 } // the button, out past the end
const PUSH = 1 // how far the click pushes it in

export const icon = writingTool({
  lean: 60,
  body: [{ d: bodyD(BODY.from, BODY.end, BODY.half) + poly([at(CLIP.from, -CLIP.off), at(CLIP.to, -CLIP.off), at(CLIP.to, -CLIP.off - CLIP.w), at(CLIP.from, -CLIP.off - CLIP.w)]) + poly([at(CLIP.to - 0.5, -BODY.half + 0.2), at(CLIP.to, -BODY.half + 0.2), at(CLIP.to, -CLIP.off), at(CLIP.to - 0.5, -CLIP.off)]), cls: 'body' }],
  glass: `M${pt(at(0, 0))}L${pt(at(TIP.len, -TIP.half))}L${pt(at(TIP.len + 1, -TIP.half))}L${pt(at(TIP.len + 1, TIP.half))}L${pt(at(TIP.len, TIP.half))}Z`,
  marks: [
    { d: circle(...at(0.45, 0), 0.4) }, // the ball
    { d: `M${pt(at(TIP.len - 0.2, -TIP.half + 0.2))}L${pt(at(TIP.len - 0.2, TIP.half - 0.2))}`, w: 0.45 }, // the ring where the tip meets the body
  ],
  width: () => WIDTH,
  letter: H,
  flair: {
    flourish: SCRIBBLE,
    writeSlow: 0.95, // a ballpoint is quick
    vals: ['click'],
    back: [{ d: bodyD(KNOB.from, KNOB.to, KNOB.half), cls: 'knob' }],
    before: async (c) => { await c.keys(c.v.click!, [0, 1, 1, 0], PRESS, 2.2) }, // click: in, and out
    paint: (c) => {
      const k = c.v.click!.get()
      c.root.querySelectorAll<SVGElement>('.fr-b-knob').forEach((el) => {
        el.style.transformBox = 'view-box'
        el.style.transform = `${c.move} translate(${(-k * PUSH * 0.7071).toFixed(3)}px,${(k * PUSH * 0.7071).toFixed(3)}px)`
      })
    },
  },
})
