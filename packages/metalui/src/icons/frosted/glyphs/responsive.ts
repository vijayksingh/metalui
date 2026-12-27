import { type IconState, type Act, type Opts, OPEN, PRESS, HOME, glassOf, partsOf, go, knock, rigOf, M, home, hand, sway, type Grip } from '../kit'
import { box, circle } from '../shapes'
import type { Icon } from '../types'

/* ─────────────────────────────────────────────────────────
 * RESPONSIVE · click = the component goes from the web to the phone
 *
 *   object    a browser window (glass) with a component on it, and a
 *             phone behind the window, peeking out at the bottom right
 *   driver    only the component's journey is driven: 0 on the window,
 *             1 on the phone. Its size follows from where it is (it
 *             re-fits the screen it is on), its arc from how far along
 *             it is; the landing knocks the phone
 *   hover     the component lifts off the window toward you
 *   press     it gives under the finger
 *   click     it travels over to the phone on an arc, shrinking to fit
 *             the smaller screen as it goes, carried by a hand (`hand`:
 *             picked up, an uneven pull, a small sway); the phone takes the landing
 *             and the component settles into place
 *   selected  it sits on the phone
 *   unselect  it travels back and grows to fit the window again
 *   leave     one quick slide home
 * ───────────────────────────────────────────────────────── */

const ON_WINDOW = { x: 5, y: 9, w: 8, h: 4.4 } // the component on the window
const ON_PHONE = { x: 15.4, y: 16.9, w: 5.2, h: 3 } // and re-fitted on the phone's screen
const ARC = 2.2 // how high it arcs on the way over
const LIFT = 0.7 // hover: lifted toward you (up)
const SWELL = 1.06 // hover: and a little bigger, nearer the eye
const GIVE = 0.95 // press
const LANDED = 0.94 // how far along its journey it touches down
const CARRY: Grip = { stick: 0.12, tug: 0.12, over: 0.03, vary: 0.12 } // picked up with a hint of a pull, then carried unevenly
const SWAY = 5 // deg: the carried component turns a little and swings back
const PHONE = { cx: 18, base: 21.5 } // the phone squashes on its base when the component lands

function volumeI(root: Element, to: IconState, o: Opts) {
  const r = rigOf(root, () => {
    const v = { t: M(), lift: M(), size: M(1), settle: M(1), phone: M(1), tilt: M() }
    const opts: Opts = { slow: o.slow, now: false }
    const st = { landed: false }
    const comp = partsOf(root, '.fr-m-comp'), phone = partsOf(root, '.fr-back')
    const glass = glassOf(root)
    const paint = () => {
      const t = v.t.get()
      const lerp = (a: number, b: number) => a + (b - a) * t
      const x = lerp(ON_WINDOW.x, ON_PHONE.x), y = lerp(ON_WINDOW.y, ON_PHONE.y) - Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * ARC - v.lift.get()
      const k = v.size.get() * v.settle.get()
      const sx = (lerp(ON_WINDOW.w, ON_PHONE.w) / ON_WINDOW.w) * k, sy = (lerp(ON_WINDOW.h, ON_PHONE.h) / ON_WINDOW.h) * k
      // scaled about its own middle, so a swell or a settle stays centred on where it is
      const mx = ON_WINDOW.x + ON_WINDOW.w / 2, my = ON_WINDOW.y + ON_WINDOW.h / 2
      for (const el of comp) el.style.transform = `translate(${x - ON_WINDOW.x}px,${y - ON_WINDOW.y}px) translate(${mx}px,${my}px) rotate(${v.tilt.get()}deg) scale(${sx},${sy}) translate(${-mx}px,${-my}px)`
      for (const el of phone) el.style.transform = `translate(${PHONE.cx}px,${PHONE.base}px) scale(${2 - v.phone.get()},${v.phone.get()}) translate(${-PHONE.cx}px,${-PHONE.base}px)`
      // the window stands off a little while its component is lifted or away
      glass(v.lift.get() * 0.2 + Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 0.25)
    }
    for (const x of Object.values(v)) x.on('change', paint)
    v.t.on('change', (t) => {
      if (st.landed || t < LANDED) return
      st.landed = true
      knock(v.phone, 0.93, 1, OPEN, 0.45, opts)
      knock(v.settle, 0.9, 1, OPEN, 0.5, opts)
    })
    return { v, opts, st }
  })
  const { v, opts, st } = r
  opts.slow = o.slow
  opts.now = o.now
  if (home(to)) {
    go(v.lift, 0, HOME, 0, o); go(v.size, 1, HOME, 0, o)
    // leaving while it is on the phone changes nothing: it stays where it was put
    return
  }
  if (to === 'hover') {
    // unselected (or just pointed at): it is on the window, lifted toward you
    if (v.t.get() > 0.5 && !o.now) { st.landed = false; hand(v.t, 0, OPEN, o, CARRY); sway(v.tilt, -SWAY, OPEN, o) } else if (o.now) v.t.jump(0)
    go(v.lift, LIFT, OPEN, 0.3, o); go(v.size, SWELL, OPEN, 0.3, o)
  }
  if (to === 'press') { go(v.size, v.t.get() > 0.5 ? GIVE : SWELL * GIVE, PRESS, 0, o) }
  if (to === 'on') {
    go(v.lift, 0, OPEN, 0.3, o); go(v.size, 1, OPEN, 0.3, o)
    if (o.now) { v.t.jump(1); st.landed = true; return }
    if (v.t.get() < 0.5) { st.landed = false; hand(v.t, 1, OPEN, o, CARRY); sway(v.tilt, SWAY, OPEN, o) }
  }
}

const VOLUME_I: Act = {
  parts: {}, hover: {}, press: {}, on: {},
  rig: volumeI,
}

// a browser window, a phone behind it, and one component crafted for both
export const icon: Icon = {
  drawing: {
    // the phone, behind the window, peeking out at the bottom right
    back: [box(14.5, 8, 7, 14, 2.2)],
    glass: box(2.5, 3.5, 15.5, 12.5, 2.6),
    marks: [
      // the window's three dots, top left
      { d: circle(4.7, 5.8, 0.6) + circle(6.5, 5.8, 0.6) + circle(8.3, 5.8, 0.6) },
      // the rest of the page, still
      { d: 'M5 15.1H11', w: 1.2 },
      // the component: a light card with a line of text, free so it can leave the window for the phone
      { d: box(ON_WINDOW.x, ON_WINDOW.y, ON_WINDOW.w, ON_WINDOW.h, 1.3), cls: 'comp', light: true, free: true },
      { d: `M${ON_WINDOW.x + 1.4} ${ON_WINDOW.y + ON_WINDOW.h / 2}H${ON_WINDOW.x + 5.4}`, w: 1.3, cls: 'comp', free: true },
    ],
  },
  act: VOLUME_I,
}
