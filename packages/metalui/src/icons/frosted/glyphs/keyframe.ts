import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, glassOf, partsOf, go, follow, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * KEYFRAME · click = play to the end, and set a keyframe there
 *
 *   object    a film frame (the glass) on a timeline: behind it a strip
 *             of film peeks out below, its frames showing as windows; a
 *             playhead stands on the frame
 *   driver    only time is driven: how far through the clip the playhead
 *             is (0 at the start, 1 at the end). Everything else follows.
 *   hover     a preview: the playhead scrubs forward and holds partway;
 *             the film behind is pulled through under it, the way film
 *             runs through a gate: as the head goes on, the frames run
 *             back, lagging a little like a thing being dragged
 *   press     the frame gives under the finger: it sinks onto the film
 *             (the film sharpens through it) and the head is pushed on
 *   click     it plays to the end; the film has run one whole frame on.
 *             The moment the head reaches the end it sets a keyframe on
 *             the film beneath it: that frame's window turns a quarter
 *             and grows into a diamond, on a lively spring (contact, not
 *             a timer)
 *   selected  the played-through result, held: the head at the end over
 *             the keyframe, the film one frame on (so it reads as the
 *             same film, advanced)
 *   unselect  pressed again, the frame only gives; let go, the head
 *             slides back to its preview and the keyframe turns back
 *             into a frame
 *   leave     one quick slide home; the keyframe rides the film back as
 *             it turns back into a frame
 *   glass     lifts off the film with the scrub's speed (moving fast,
 *             the film blurs more behind it), sinks when pressed
 *
 * The film is one shape, a band with its frames cut out as windows. The
 * band holds still and only the windows run, re-cut every frame and
 * clipped at the band's ends, so frames slide in and out of the strip
 * and the still drawing (before any rig) is already right.
 * ───────────────────────────────────────────────────────── */

const PITCH = 3.4 // frame to frame along the film; a full play runs the film on by exactly one
const HEAD_FROM = 12 - PITCH // the playhead's x at the start: over a frame of the film
const HEAD_TO = 12 + PITCH // and at the end, over a frame again: symmetric about the frame's middle (12)
const PEEK = 0.375 // hover: how far through the clip the scrub holds
const PUSH = 0.45 // press: the head pushed on a little further
const BAND = { x: 3, y: 13, w: 18, h: 7.5, r: 2.5 } // the film, narrower than the frame so it sits behind it: the glass covers it down to 16.5, so 4 show below
const WIN = { cy: 18.5, side: 2.2, round: 0.25 } // each frame's window: a square on the part below the glass; round is how much of each side its corners take
const WINDOWS = [-3, -2, -1, 0, 1, 2, 3] // frames either side of the middle (x 12); the outer two wait past the ends
const GATE = { lo: 4, hi: 20 } // windows are cut only inside this, so a frame shrinks away at one end and grows in at the other
const KEY_FRAME = 2 // the frame that ends up under the head once the film has run on one: the one that becomes the keyframe
const KEY_TURN = 45 // degrees: a square window turned this far is a keyframe's diamond
const KEY_GROW = 0.18 // and it grows this much, so the diamond's points stand out from the frames beside it
const KEY_AT = 0.97 // how far through the clip the head is when it touches the end and sets the keyframe
const KEY_BOUNCE = 0.5 // the keyframe pops: a lively spring, the turn overshoots and settles
const GIVE = 0.96 // press: the frame's scale under the finger
const SINK = -0.15 // press: the glass's depth, down onto the film
const LIFT_PER_SPEED = 0.09 // glass depth per unit of scrub speed (clips per second)
const LIFT_MAX = 0.3 // the most the scrub lifts the glass
const FRAME_MID = { x: 12, y: 10 } // the glass's centre, about which it gives

const f = (n: number) => n.toFixed(3)

/** a polygon with softly rounded corners; k is how much of each side a corner takes */
const rounded = (P: number[][], k: number) => {
  const at = (a: number[], b: number[]) => `${f(a[0] + (b[0] - a[0]) * k)} ${f(a[1] + (b[1] - a[1]) * k)}`
  return P.map((p, i) => `${i ? 'L' : 'M'}${at(p, P[(i + P.length - 1) % P.length])}Q${f(p[0])} ${f(p[1])} ${at(p, P[(i + 1) % P.length])}`).join('') + 'Z'
}

/** a frame's window, cut counterclockwise so it is a hole in the band: a square from x a to b (clipped at
 *  the band's ends), or, being set as a keyframe (k > 0), turned by k quarter-turns-of-a-diamond and grown */
const window_ = (c: number, a: number, b: number, k: number) => {
  const h = WIN.side / 2
  if (k <= 0.001) return rounded([[a, WIN.cy - h], [a, WIN.cy + h], [b, WIN.cy + h], [b, WIN.cy - h]], WIN.round)
  const t = (KEY_TURN * k * Math.PI) / 180, g = h * (1 + KEY_GROW * k)
  const turn = ([x, y]: number[]) => [c + x * Math.cos(t) - y * Math.sin(t), WIN.cy + x * Math.sin(t) + y * Math.cos(t)]
  return rounded([[-g, -g], [-g, g], [g, g], [g, -g]].map(turn), WIN.round)
}

/** the film with its windows run on by `s` (negative: toward the left), and its keyframe set by `key` */
const filmAt = (s: number, key = 0) =>
  box(BAND.x, BAND.y, BAND.w, BAND.h, BAND.r) +
  WINDOWS.map((n) => {
    const c = 12 + n * PITCH + s
    const a = Math.max(GATE.lo, c - WIN.side / 2), b = Math.min(GATE.hi, c + WIN.side / 2)
    return b - a > 0.05 ? window_(c, a, b, n === KEY_FRAME ? key : 0) : ''
  }).join('')

function volumeII(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { time: M(), film: M(), lift: M(), give: M(1), sink: M(), key: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const head = partsOf(root, '.fr-m-head'), frame = partsOf(root, '.fr-glass')
    const film = [...root.querySelectorAll<SVGPathElement>('.fr-b-film')]
    const glass = glassOf(root)
    const st = { playing: false, keyed: false, last: 'rest' as IconState }
    const paint = () => {
      for (const el of head) el.style.transform = `translate(${(HEAD_TO - HEAD_FROM) * v.time.get()}px,0px)`
      const d = filmAt(v.film.get(), v.key.get())
      for (const el of film) el.setAttribute('d', d)
      for (const el of frame) el.style.transform = `translate(${FRAME_MID.x}px,${FRAME_MID.y}px) scale(${v.give.get()}) translate(${-FRAME_MID.x}px,${-FRAME_MID.y}px)`
      glass(v.lift.get() + v.sink.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    // the film is dragged by the head: it runs back one frame over the clip, lagging a little behind
    follow(v.time, v.film, (t) => -PITCH * t, PRESS, 0, opts)
    // the glass lifts off the film with the scrub's speed
    follow(v.time, v.lift, (_, speed) => Math.min(LIFT_MAX, Math.abs(speed) * LIFT_PER_SPEED), PRESS, 0, opts)
    // contact: the head reaching the end sets the keyframe on the frame beneath it
    v.time.on('change', (t) => {
      if (!st.playing || st.keyed || t < KEY_AT) return
      st.keyed = true
      go(v.key, 1, OPEN, KEY_BOUNCE, opts)
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  // a press on the played-through icon (to unselect it) only gives: the clip stays played until it lets go
  const holding = to === 'press' && (st.last === 'on' || (st.last === 'press' && st.keyed))
  st.last = to
  st.playing = to === 'on'
  if (to !== 'on' && !holding) { st.keyed = false; go(v.key, 0, HOME, 0, o) }
  if (home(to)) { go(v.time, 0, HOME, 0, o); go(v.give, 1, HOME, 0, o); go(v.sink, 0, HOME, 0, o) }
  if (to === 'hover') { go(v.time, PEEK, OPEN, 0, o); go(v.give, 1, PRESS, 0.3, o); go(v.sink, 0, PRESS, 0.3, o) }
  if (to === 'press') { if (!holding) go(v.time, PUSH, PRESS, 0, o); go(v.give, GIVE, PRESS, 0, o); go(v.sink, SINK, PRESS, 0, o) }
  if (to === 'on') {
    go(v.give, 1, OPEN, 0.3, o); go(v.sink, 0, OPEN, 0.3, o)
    if (o.now) { v.time.jump(1); st.keyed = true; v.key.jump(1) }
    // plays to the end, given a gesture's room, without overshooting the end of the clip
    else go(v.time, 1, TURN, 0, o)
  }
  // a held state: the followers land at once too
  if (o.now) { v.film.jump(-PITCH * v.time.get()); v.lift.jump(0) }
}

const VOLUME_II: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: volumeII,
}

// a film frame (the glass) on a timeline: the film behind with its frames as windows, a playhead on the frame
export const icon: Icon = {
  drawing: {
    back: [{ d: filmAt(0), cls: 'film' }],
    glass: box(2.5, 3.5, 19, 13, 3.5),
    marks: [
      // the playhead: a head coming to a point, and its line down the frame toward the film
      { d: `M${f(HEAD_FROM - 1.4)} 5.8H${f(HEAD_FROM + 1.4)}V6.6L${f(HEAD_FROM)} 8.4L${f(HEAD_FROM - 1.4)} 6.6Z`, solid: true, w: 0.8, cls: 'head' },
      { d: `M${f(HEAD_FROM)} 8.6V14.2`, w: 1.1, cls: 'head' },
    ],
  },
  act: VOLUME_II,
}
