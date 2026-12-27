import { type IconState, type Act, type Opts, OPEN, PRESS, TURN, HOME, STAGGER, glassOf, go, hand, outlineOf, rigOf, M, home } from '../kit'
import { box } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * STRUCTURE · click = pull a block out, and the tower holds
 *
 *   object   a glass tower of stacked blocks on a dark table, a dark block
 *            through its middle row, its end sticking out of the side
 *   driver   the dark block, pulled out by a hand. Its coming free is what
 *            jostles the stories above it: each its own piece of glass,
 *            shifting and tilting its own way, a beat apart; the tower
 *            standing after it, crooked, is the payoff: it holds. Without
 *            the stories moving apart it reads as one solid slab
 *
 * rest     the tower, the dark block through it, sticking out at the right
 * hover    the dark block slides out a little
 * press    it is gripped: the glass sharpens
 *
 * click
 *    0ms   a hand pulls the dark block out, straining, then giving
 *  out     as it comes free, the stories above it jostle: each slides and
 *          tilts by its own small, slightly random amount, a beat after the
 *          one below, and the whole tower sways once
 *  hold    they settle out of line, the tower a little crooked, standing:
 *          the structure holds
 *
 * selected  the block out to the side, the tower standing crooked
 * press on selected  the tower sways once, the stories keeping their places
 * unselect (lands on hover)  the block slides back in and the stories
 *          square up
 * leave    one slide home
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  pull: OPEN, // the pull, as a hand does it (hand() runs it 1.6 times longer)
  slide: OPEN, // the block sliding back in, or out a little on hover
  jostle: OPEN, // each story shifting to its new place (with a bounce: blocks knock into each other)
  sway: TURN, // the whole tower's sway, settling
}
const GRIP = { stick: 0.35, tug: 0.12, over: 0.02 } // a tight block: a long strain, then it gives

const f = (n: number) => +n.toFixed(3)
type P = [number, number]
const TOWER = { x: 3.6, y: 2.2, w: 10.6, h: 17.8, r: 1 } // the glass tower, standing on the table
const ROWS = 5 // its stories, counted from the top
const ROW = TOWER.h / ROWS
const STORY_R = 0.5 // a story's corners: small, so the stack meets as one silhouette at rest
const ENDS = [1, 3] // the stories laid crosswise, seen end on: three blocks each
const BLOCK = { row: 2, x: 8.4, w: 8.4, inset: 0.5, out: 5.4 } // the dark block: in the middle story, from inside the tower to past its right side; how far it is pulled
const TEASE = 0.15 // hover: how far it slides out
const BASE: P = [TOWER.x + TOWER.w / 2, TOWER.y + TOWER.h] // the tower sways on the middle of its foot
const JOSTLE = { shift: 1.1, tilt: 6, keep: 0.45, gap: 0.45 } // a story's jostle at most: sideways, in degrees, how much the lower ones keep of it (the top story moves most), and the gap that opens between loose stories (overlapping, they merged back into one slab)
const LOOSE = BLOCK.row + 1 // the stories from the top down to the block's own: these jostle
const KICK = 26 // the sway's start, in degrees a second
const FREE = 0.85 // the pull this far along, the block comes free
const TABLE = box(1.8, 18.6, 20.4, 3.4, 1.2) // the dark table it stands on
const PRESS_DEPTH = -0.1

/** a story's own move (shift, tilt about its middle), then the whole tower's sway about its foot */
const place = (i: number, dx: number, deg: number, sway: number) => {
  const cx = TOWER.x + TOWER.w / 2, cy = TOWER.y + ROW * (i + 0.5)
  const a = (deg * Math.PI) / 180, b = (sway * Math.PI) / 180
  return ([x, y]: P): string => {
    const x1 = cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a) + dx, y1 = cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)
    return `${f(BASE[0] + (x1 - BASE[0]) * Math.cos(b) - (y1 - BASE[1]) * Math.sin(b))} ${f(BASE[1] + (x1 - BASE[0]) * Math.sin(b) + (y1 - BASE[1]) * Math.cos(b))}`
  }
}
type Pose = { dx: number; deg: number }[]
const STILL: Pose = Array.from({ length: ROWS }, () => ({ dx: 0, deg: 0 }))
/** the glass: each story its own piece, all of them one shape (they meet edge to edge at rest) */
const towerD = (pose: Pose, sway: number, loose = 0) => pose.map(({ dx, deg }, i) => {
  const g = JOSTLE.gap * loose / 2, q = place(i, dx, deg, sway), x = TOWER.x, y = TOWER.y + ROW * i + (i === 0 ? 0 : g), w = TOWER.w, h = ROW - (i === 0 ? g : i === ROWS - 1 ? g : 2 * g)
  const top = i === 0 ? TOWER.r : STORY_R, bottom = i === ROWS - 1 ? TOWER.r : STORY_R
  return `M${q([x + top, y])}L${q([x + w - top, y])}A${top} ${top} 0 0 1 ${q([x + w, y + top])}L${q([x + w, y + h - bottom])}A${bottom} ${bottom} 0 0 1 ${q([x + w - bottom, y + h])}L${q([x + bottom, y + h])}A${bottom} ${bottom} 0 0 1 ${q([x, y + h - bottom])}L${q([x, y + top])}A${top} ${top} 0 0 1 ${q([x + top, y])}Z`
}).join('')
/** each story's seam along its foot, and the crosswise stories' block ends, in ink, moving with their story */
const seamsD = (pose: Pose, sway: number) => pose.map(({ dx, deg }, i) => {
  const q = place(i, dx, deg, sway), y = TOWER.y + ROW * i
  const seam = i < ROWS - 1 ? `M${q([TOWER.x + 0.6, y + ROW])}L${q([TOWER.x + TOWER.w - 0.6, y + ROW])}` : ''
  const ends = ENDS.includes(i) ? [1, 2].map((k) => { const x = TOWER.x + (TOWER.w * k) / 3; return `M${q([x, y + 0.6])}L${q([x, y + ROW - 0.6])}` }).join('') : ''
  return seam + ends
}).join('')
const blockD = (k: number) => {
  const y = TOWER.y + ROW * BLOCK.row + BLOCK.inset
  return box(f(BLOCK.x + BLOCK.out * k), f(y), BLOCK.w, f(ROW - 2 * BLOCK.inset), 0.5)
}
/** a random amount between half of n and n, either way: never so small it looks like nothing moved */
const jitter = (n: number) => n * (0.5 + Math.random() * 0.5) * (Math.random() < 0.5 ? -1 : 1)

function structure(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { out: M(), sway: M(), loose: M(), depth: M(), dx: STILL.map(() => M()), deg: STILL.map(() => M()) }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { on: false, freed: false, timers: [] as number[] }
    const outline = outlineOf(root, towerD(STILL, 0))
    const seams = [...root.querySelectorAll<SVGPathElement>('.fr-m-seams path, path.fr-m-seams')]
    const block = root.querySelectorAll<SVGPathElement>('.fr-b-block')
    const glass = glassOf(root)
    const paint = () => {
      const pose = v.dx.map((x, i) => ({ dx: x.get(), deg: v.deg[i].get() })), sway = v.sway.get()
      outline(towerD(pose, sway, v.loose.get()))
      for (const p of seams) p.setAttribute('d', seamsD(pose, sway))
      for (const p of block) p.setAttribute('d', blockD(v.out.get()))
      glass(v.depth.get())
    }
    for (const x of [v.out, v.sway, v.loose, v.depth, ...v.dx, ...v.deg]) x.on('change', paint)
    // the block comes free: the stories above it jostle, each its own way, from the block's story up; the tower sways once
    v.out.on('change', (k) => {
      if (!st.on || st.freed || k < FREE) return
      st.freed = true
      go(v.loose, 1, PRESS, 0, opts) // the stories come loose from each other
      for (let i = LOOSE - 1; i >= 0; i--) {
        const weight = 1 - (i / LOOSE) * (1 - JOSTLE.keep) // the top story moves most
        const dx = jitter(JOSTLE.shift) * weight, deg = jitter(JOSTLE.tilt) * weight
        st.timers.push(window.setTimeout(() => {
          if (!st.on) return
          go(v.dx[i], f(dx), TIMING.jostle, 0.55, opts); go(v.deg[i], f(deg), TIMING.jostle, 0.55, opts)
        }, (LOOSE - 1 - i) * STAGGER * opts.slow))
      }
      go(v.sway, 0, TIMING.sway, 0.7, opts, KICK * (Math.random() < 0.5 ? -1 : 1))
    })
    return { v, st, opts }
  })
  const { v, st, opts } = r
  opts.slow = o.slow
  opts.now = o.now
  const square = (t = TIMING.jostle) => [...v.dx, ...v.deg, v.loose].forEach((x) => go(x, 0, t, 0.3, opts))
  const stop = () => { st.timers.forEach(clearTimeout); st.timers = [] }
  if (home(to)) {
    stop(); st.on = false
    for (const x of [v.out, v.sway, v.depth]) go(x, 0, HOME, 0, opts)
    square(HOME)
    return
  }
  if (to === 'hover') {
    if (st.on) { stop(); st.on = false; go(v.out, TEASE, TIMING.slide, 0.2, opts); square(); return } // unselect: the block slides back in, the stories square up
    if (v.depth.get() < 0) return // the hover between a press and the click: hold
    go(v.out, TEASE, TIMING.slide, 0.3, opts)
  }
  if (to === 'press') {
    if (st.on) { go(v.sway, 0, TIMING.sway, 0.7, opts, KICK * 0.6); return } // the tower sways once, the stories keep their places
    go(v.depth, PRESS_DEPTH, PRESS, 0, opts)
  }
  if (to === 'on') {
    if (st.on) return
    st.on = true; st.freed = false
    go(v.depth, 0, OPEN, 0.3, opts)
    if (o.now) { v.out.jump(1); v.loose.jump(1); return }
    hand(v.out, 1, TIMING.pull, opts, GRIP) // pulled out by hand
  }
}

const STRUCTURE: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: structure,
}

export const icon: Icon = {
  drawing: {
    back: [TABLE, { d: blockD(0), cls: 'block' }],
    glass: towerD(STILL, 0),
    marks: [{ d: seamsD(STILL, 0), w: 0.5, cls: 'seams' }],
  },
  act: STRUCTURE,
}
