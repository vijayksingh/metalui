import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, STAGGER, glassOf, go, knock, partsOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * HOME · click = knock, knock, and the door opens: someone's home
 *
 *   rest     a glass house on a dark hill, its chimney peeking over the roof;
 *            a dark door, two dark windows
 *   hover    the invitation: the windows light up (someone's in)
 *   press    a cursor arrives at the door
 *
 *   click
 *    0ms      the cursor knocks: one tap
 *   +STAGGER  and another
 *    caught   the second knock is answered: the door swings open, and warm
 *             light spills out of the doorway onto the hill; the cursor
 *             fades as if it stepped inside
 *
 *   selected  the door open, the light on the hill, the windows lit
 *   unselect  the door swings shut, the spill goes; the windows stay lit
 *             while the pointer is there
 *   leave     the windows go dark
 *   must not look like: Close's cabinet doors, a shop, a generic home glyph
 *
 * The door is driven by the knocks: the second knock's rebound (caught, never
 * timed) is what opens it, and the spill is the door's opening (`open`), so
 * the light comes out exactly as far as the door lets it.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  lit: 'hover: `lit` 0 → 1 (OPEN)',
  knocks: '0 and STAGGER × 3: two taps (knock on `tap`, PRESS); the house answers each (depth knock)',
  door: 'STAGGER × 3 after the second tap (caught): `open` 0 → 1 (OPEN, a little bounce): the door swings in, the light spills; the cursor steps in and fades',
}

/* the drawing (24 grid) */
const f = (n: number) => +n.toFixed(3)
/** a polygon whose corners are rounded by r: each corner cut back along both sides and joined by a curve through it */
const rounded = (pts: [number, number][], r: number) => {
  const n = pts.length
  let d = ''
  pts.forEach((p, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n]
    const toward = (q: [number, number]) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), k = Math.min(r, l / 2) / l; return [f(p[0] + dx * k), f(p[1] + dy * k)] }
    const [x1, y1] = toward(a), [x2, y2] = toward(b)
    d += `${i ? 'L' : 'M'}${x1} ${y1}Q${p[0]} ${p[1]} ${x2} ${y2}`
  })
  return d + 'Z'
}
const WALL = { l: 5.2, r: 18.8, eave: 10.8, foot: 19.6 }
const PEAK = { x: 12, y: 3.2 }
const OVERHANG = 1.8
const HOUSE = rounded([[PEAK.x, PEAK.y], [WALL.r + OVERHANG, WALL.eave], [WALL.r, WALL.eave], [WALL.r, WALL.foot], [WALL.l, WALL.foot], [WALL.l, WALL.eave], [WALL.l - OVERHANG, WALL.eave]], 0.9)
const CHIMNEY = box(15.2, 4.4, 2.6, 5.2, 0.6) // dark, peeking over the roof's right slope
const HILL = 'M2 22V19.4C5.6 17.2 9 16.4 12 16.5C15.2 16.6 18.6 17.4 22 19.6V22Z' // the dark hill the house sits on
const DOOR = { l: 10.3, r: 13.7, top: 14, foot: WALL.foot }
const doorway = () => { const r = (DOOR.r - DOOR.l) / 2; return `M${DOOR.l} ${DOOR.foot}V${DOOR.top + r}A${r} ${r} 0 0 1 ${DOOR.r} ${DOOR.top + r}V${DOOR.foot}Z` }
const WINDOWS = box(6.6, 12.4, 2.4, 2.4, 0.5) + box(15, 12.4, 2.4, 2.4, 0.5)
const SPILL = `M${DOOR.l + 0.2} ${DOOR.foot}H${DOOR.r - 0.2}L${DOOR.r + 2.6} 22H${DOOR.l - 2.6}Z` // the light out of the doorway, onto the hill
const TIP = { x: 15, y: 14.2 } // the cursor's tip, at the door's edge, its body on the glass wall (ink on the dark hill would vanish)
const CURSOR = `M${TIP.x} ${TIP.y}v4.4l1.1-1l0.8 1.7l0.8-0.35l-0.8-1.7h1.5Z`

const AJAR = 0.16 // the door, fully open, seen edge-on: this much of its width
const TAP = 0.7 // how far a tap moves the cursor into the door

function homeRig(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { lit: M(), show: M(), tap: M(), open: M(), depth: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, run: 0 }
    const lit = root.querySelector<SVGGElement>('.fr-m-lit')
    const door = partsOf(root, '.fr-m-door')
    const spillG = root.querySelector<SVGGElement>('.fr-m-spill'), spill = spillG ? partsOf(spillG, 'path') : []
    const cursorG = root.querySelector<SVGGElement>('.fr-m-cursor'), cursor = cursorG ? partsOf(cursorG, 'path') : []
    const glass = glassOf(root)
    const paint = () => {
      const k = Math.min(1.1, Math.max(0, v.open.get()))
      lit?.setAttribute('opacity', String(Math.min(1, Math.max(0, v.lit.get()))))
      // the door swings in about its hinge (its left edge): seen face-on it narrows
      for (const el of door) el.style.transform = `translate(${DOOR.l}px,0px) scale(${f(1 - (1 - AJAR) * k)},1) translate(${-DOOR.l}px,0px)`
      // the light comes out as far as the door lets it, falling down the hill
      spillG?.setAttribute('opacity', String(f(Math.min(1, k * 1.4))))
      for (const el of spill) el.style.transform = `translate(0px,${DOOR.foot}px) scale(1,${f(Math.min(1, k))}) translate(0px,${-DOOR.foot}px)`
      // the cursor: in on press, a tap toward the door, then in through the doorway as it opens, fading
      const s = Math.min(1, Math.max(0, v.show.get())), t = v.tap.get()
      cursorG?.setAttribute('opacity', String(f(s * (1 - Math.min(1, k * 1.2)))))
      for (const el of cursor) el.style.transform = `translate(${f(-TAP * t - 2 * k)}px,${f(-0.3 * t - 1.2 * k)}px)`
      glass(v.depth.get())
    }
    for (const x of Object.values(v)) x.on('change', paint)
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow; opts.now = o.now

  if (home(to)) {
    go(v.depth, 0, HOME, 0, o)
    if (st.on) return // left open, the light on: someone's home
    go(v.lit, 0, HOME, 0, o); go(v.show, 0, HOME, 0, o)
    return
  }
  if (to === 'hover') {
    go(v.depth, 0, PRESS, 0.3, o)
    if (st.on) { st.on = false; ++st.run; go(v.open, 0, OPEN, 0.2, o); v.show.jump(0); return } // unselect: the door swings shut, the windows stay lit
    go(v.lit, 1, OPEN, 0, o) // the windows light up: someone's in
    return
  }
  if (to === 'press') { if (!st.on) { go(v.show, 1, PRESS, 0, o); go(v.lit, 1, PRESS, 0, o) }; return }
  if (to === 'on') {
    if (st.on) return // the release of a press on the open door
    st.on = true
    const me = ++st.run
    if (o.now) { v.lit.jump(1); v.open.jump(1); v.show.jump(0); return }
    go(v.lit, 1, PRESS, 0, o); v.show.jump(1)
    const tap = () => { knock(v.tap, 1, 0, PRESS, 0, opts); knock(v.depth, -0.05, 0, PRESS, 0.4, opts) } // knock: the house answers
    tap()
    setTimeout(() => { if (st.run === me) tap() }, STAGGER * 3 * o.slow)
    setTimeout(() => { if (st.run === me) go(v.open, 1, OPEN, 0.3, opts) }, STAGGER * 6 * o.slow) // answered: the door swings open
  }
}

const HOME_ACT: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: homeRig,
}

export const icon: Icon = {
  drawing: {
    back: [HILL, { d: CHIMNEY, cls: 'chimney' }],
    glass: HOUSE,
    marks: [
      { d: WINDOWS, cls: 'windows' },
      { d: WINDOWS, cls: 'lit', light: true, hidden: true },
      { d: doorway(), cls: 'doorway', light: true },
      { d: doorway(), cls: 'door' },
      { d: SPILL, cls: 'spill', free: true, light: true, hidden: true },
      { d: CURSOR, cls: 'cursor', free: true, solid: true, w: 0.5, hidden: true },
    ],
  },
  act: HOME_ACT,
}

void TIMING
