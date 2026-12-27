import { animate } from 'motion'
import { springOf } from '../time'
import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, partsOf, go, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * PLAY — clicking it starts the video
 *
 *   hover     a preview: the play mark leans in, and the glass
 *             brightens a little, like a screen waking
 *   press     the button sinks onto the frame behind: the frame
 *             sharpens through the glass, the shadow tucks in
 *   click     it plays. The play mark splits down the middle into the
 *             two pause bars, because pause is what it now does; a beat
 *             later the film steps on: the frame behind slides out
 *             under the glass and the next one slides in from the right
 *   unselect  the bars close back into the play mark
 *
 * The mark is one shape described both ways as two four-point outlines
 * (the triangle cut in two halves; the two bars), and the rig blends the
 * points itself, so the morph is the same in every browser.
 * ───────────────────────────────────────────────────────── */

type Pt = [number, number]
// optically centred on the card (x 10.25): a triangle sits between its box centre and its centroid, so its
// box centre is half a unit right of the middle (10.75) and its centroid a little left (9.92)
const TRIANGLE: [Pt[], Pt[]] = [
  [[8.25, 10.75], [10.75, 12.25], [10.75, 15.25], [8.25, 16.75]],
  [[10.75, 12.25], [13.25, 13.75], [13.25, 13.75], [10.75, 15.25]],
]
// the bars' cores: the 1.6 stroke that rounds them adds 0.8 a side, so each reads 2.6 wide with a clear 2 between
// centred on the card's middle (x 10.25): the pair reads 6.65–13.85 once stroked
const BARS: [Pt[], Pt[]] = [
  [[7.45, 11.25], [8.45, 11.25], [8.45, 16.25], [7.45, 16.25]],
  [[12.05, 11.25], [13.05, 11.25], [13.05, 16.25], [12.05, 16.25]],
]
const shapeAt = (p: number) =>
  TRIANGLE.map((half, h) => 'M' + half.map(([x, y], i) => `${(x + (BARS[h][i][0] - x) * p).toFixed(3)} ${(y + (BARS[h][i][1] - y) * p).toFixed(3)}`).join('L') + 'Z').join('')

const STEP = 3.2 // how far the film travels for one frame

function play_(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { morph: M(), lean: M(), wake: M(), press: M(1), depth: M(), film: M() }
    const mark = partsOf(root, '.fr-m-tri'), card = partsOf(root, '.fr-glass'), frame = partsOf(root, '.fr-back')
    const face = root.querySelector<SVGElement>('.fr-face')
    const glass = glassOf(root)
    const paint = () => {
      const d = shapeAt(v.morph.get())
      for (const el of mark) { el.setAttribute('d', d); el.style.transform = `translate(${v.lean.get()}px,0px)` }
      for (const el of card) el.style.transform = `translate(10.25px,13.75px) scale(${v.press.get()}) translate(-10.25px,-13.75px)`
      const f = v.film.get()
      for (const el of frame) { el.style.transform = `translate(${f}px,0px)`; el.style.opacity = String(Math.max(0, 1 - (Math.abs(f) / STEP) ** 2)) }
      if (face) face.style.filter = `brightness(${1 + v.wake.get() * 0.1})`
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, playing: false }
  })
  const { v } = r
  const wasPlaying = r.playing
  // a press keeps whatever was playing: clicking a playing icon goes on → press → on → hover
  if (to !== 'press') r.playing = to === 'on'
  if (home(to)) {
    go(v.morph, 0, HOME, 0, o); go(v.lean, 0, HOME, 0, o); go(v.wake, 0, HOME, 0, o); go(v.press, 1, HOME, 0, o); go(v.depth, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') { go(v.morph, 0, OPEN, 0.2, o); go(v.lean, wasPlaying ? 0 : 0.5, OPEN, 0.35, o); go(v.wake, 0.5, OPEN, 0, o); go(v.press, 1, PRESS, 0.3, o); go(v.depth, 0, PRESS, 0.3, o) }
  if (to === 'press') { go(v.press, 0.95, PRESS, 0, o); go(v.depth, -0.15, PRESS, 0, o); go(v.lean, 0.2, PRESS, 0, o) }
  if (to === 'on') {
    go(v.press, 1, OPEN, 0.35, o); go(v.depth, 0, OPEN, 0.3, o); go(v.lean, 0, OPEN, 0.2, o); go(v.wake, 1, OPEN, 0, o)
    go(v.morph, 1, OPEN, 0.2, o)
    if (o.now || wasPlaying) return
    // a beat later the film steps on: out to the left under the glass, the next frame in from the right
    // the next frame starts in while the old one is still on its way out, so the film never stops on an empty gate
    const out = springOf(PRESS, 0)
    animate(v.film, -STEP, { ...out, visualDuration: out.visualDuration * o.slow, delay: (STAGGER / 1000) * o.slow })
    const swap = v.film.on('change', (f) => {
      if (f > -STEP * 0.8) return
      swap()
      v.film.jump(STEP * 0.8)
      go(v.film, 0, OPEN, 0.25, o)
    })
  }
}

const PLAY: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: play_,
}

// play: a frame with the play mark, the next frame waiting behind it
export const icon: Icon = {
  drawing: {
      back: [box(9, 3, 12.5, 11.5, 3)],
      glass: box(3, 6.5, 14.5, 14.5, 3.5),
      marks: [{ d: 'M8.25 10.75L8.25 16.75L13.25 13.75Z', solid: true, w: 1.6, cls: 'tri' }],
    },
  act: PLAY,
}
