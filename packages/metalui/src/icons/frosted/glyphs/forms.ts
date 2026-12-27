import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, hand, knock, rigOf, M, home } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * FORMS AND VALIDATION · click = checked and approved: a stamp on the form
 *
 *   rest     a clipboard: the dark board (the plane the form sits on), its
 *            pale clip at the top, the glass form on it with its fields
 *   hover    the invitation: a stamp comes over the form, tipped, held up
 *            ready to come down
 *   press    lowered nearer
 *
 *   click
 *    0–140ms  the stamp comes down onto the form
 *     140ms   it presses: it squashes, the board and the form take the
 *             knock, and when it lifts it has left its mark: a ring with a
 *             check in it: approved
 *    +60ms    the stamp lifts away
 *
 *   selected  the form approved: the mark on it
 *   unselect  the mark fades; the stamp comes back over the form (the hover)
 *   leave     one quick slide home
 *   must not look like: Copy's check, a stamp collection, a seal
 *
 * One value brings the stamp down (`down`, 0 held up, 1 on the paper); its
 * landing (caught, never timed) is what presses it and leaves the mark.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  down: [0, 140], // ms: hand on `down` (PRESS-length, aimed past the paper)
  press: 140, // ms: caught on the paper: the squash (knock), the board's knock, the mark (PRESS)
  lift: 200, // ms: the stamp lifts away (OPEN)
}

/* the drawing (24 grid) */
const BOARD = { x: 4.6, y: 2.6, w: 17.2, h: 19.4, r: 2.4 } // the dark clipboard: the plane the form sits on
const CLIP = { x: 10.2, y: 1.2, w: 6, h: 3.4, r: 1.2 } // its clip, pale metal, at the top
const FORM = { x: 2.4, y: 5.4, w: 15.4, h: 16.4, r: 1.8 } // the glass form on it
const FIELDS = [{ y: 9.2, len: 9.8 }, { y: 12.4, len: 7 }] // the form's fields
const MARK = { x: 11.6, y: 16.6, r: 2.7, w: 0.85 } // where the stamp lands: its mark, a ring with a check
const STAMP = { base: 6.6, baseH: 1.6, neck: 1.6, neckH: 2.2, knob: 1.6 } // the stamp: its base, its neck, its knob
const HELD = { up: 5.2, tip: -12 } // hover: held this far above the mark, tipped
const NEAR = 0.45 // press: lowered this share of the way
const SQUASH = 0.3

const f = (n: number) => n.toFixed(3)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** the stamp standing on (x, y) (its base's foot), squashed by s */
const stampAt = (x: number, y: number, s: number) => {
  const bh = STAMP.baseH * (1 - s), bw = STAMP.base * (1 + s * 0.3)
  const nb = y - bh, nt = nb - STAMP.neckH, kc = nt - STAMP.knob * 0.8
  return box(+f(x - bw / 2), +f(nb), +f(bw), +f(bh), 0.5) + box(+f(x - STAMP.neck / 2), +f(nt), STAMP.neck, +f(STAMP.neckH + 0.2), 0.3) + circle(+f(x), +f(kc), STAMP.knob)
}
const MARK_PATH = circle(MARK.x, MARK.y, MARK.r) + `M${f(MARK.x - 1.3)} ${f(MARK.y + 0.1)}L${f(MARK.x - 0.2)} ${f(MARK.y + 1.2)}L${f(MARK.x + 1.5)} ${f(MARK.y - 1)}`

function forms(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { down: M(), shown: M(), squash: M(), mark: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, pressing: false }
    const stampG = root.querySelector<SVGGElement>('.fr-m-stamp'), stamp = stampG?.querySelector('path')
    const markG = root.querySelector<SVGGElement>('.fr-m-mark')
    const glass = glassOf(root)
    const paint = () => {
      const d = clamp(v.down.get(), 0, 1.1)
      const foot = { x: MARK.x, y: MARK.y + MARK.r - HELD.up * (1 - d) }
      const tip = HELD.tip * (1 - clamp(d))
      stamp?.setAttribute('d', stampAt(foot.x, foot.y, v.squash.get()))
      if (stampG) { stampG.setAttribute('opacity', f(clamp(v.shown.get()))); stampG.style.transform = `translate(${foot.x}px,${foot.y}px) rotate(${f(tip)}deg) translate(${-foot.x}px,${-foot.y}px)` }
      markG?.setAttribute('opacity', f(clamp(v.mark.get())))
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the stamp meets the paper: it presses, the clipboard takes the knock, it leaves its mark, it lifts away
    v.down.on('change', (d) => {
      if (!st.pressing || d < 1) return
      st.pressing = false
      v.down.jump(1)
      knock(v.squash, SQUASH, 0, PRESS, 0.4, opts)
      knock(v.depth, -0.1, 0, PRESS, 0.4, opts)
      go(v.mark, 1, PRESS, 0, opts)
      setTimeout(() => { if (st.on) { go(v.down, 0, OPEN, 0, opts); go(v.shown, 0, OPEN, 0, opts) } }, STAGGER * o.slow)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o); go(v.shown, 0, HOME, 0, o)
    if (st.on) return // approved stays approved
    st.pressing = false
    go(v.down, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; go(v.mark, 0, OPEN, 0, o) } // unselect: the mark fades
    if (st.pressing) return
    go(v.shown, 1, PRESS, 0, o); hand(v.down, 0, OPEN, o, { stick: 0.1, tug: 0.15, over: 0, vary: 0.1 }) // the stamp over the form, ready
    return
  }
  if (to === 'press') { if (!st.on) hand(v.down, NEAR, PRESS, o, { stick: 0.05, tug: 0.1, over: 0, vary: 0.1 }); return }
  if (to === 'on') {
    if (st.on) return // the release of a press on the approved form
    st.on = true
    if (o.now) { v.mark.jump(1); v.down.jump(0); v.shown.jump(0); return }
    st.pressing = true
    v.shown.jump(1)
    hand(v.down, 1.08, PRESS, o, { stick: 0.02, tug: 0.05, over: 0, vary: 0.08 }) // down onto the paper, aimed past it
  }
}

const FORMS: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: forms,
}

// a clipboard: the dark board, its pale clip, the glass form with its fields; the stamp and its mark (brought in by the act)
export const icon: Icon = {
  drawing: {
    back: [box(BOARD.x, BOARD.y, BOARD.w, BOARD.h, BOARD.r), { d: box(CLIP.x, CLIP.y, CLIP.w, CLIP.h, CLIP.r), cls: 'clip', paper: true }],
    glass: box(FORM.x, FORM.y, FORM.w, FORM.h, FORM.r),
    marks: [
      ...FIELDS.map((fl) => ({ d: `M${FORM.x + 2.2} ${fl.y}H${FORM.x + 2.2 + fl.len}`, w: 1.3 })),
      { d: MARK_PATH, w: MARK.w, cls: 'mark', hidden: true },
      { d: stampAt(MARK.x, MARK.y + MARK.r - HELD.up, 0), cls: 'stamp', free: true, hidden: true },
    ],
  },
  act: FORMS,
}

void TIMING
