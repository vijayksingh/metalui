/* ─────────────────────────────────────────────────────────
 * TIME — how long the icons' moves take, said as what is moving, never
 * as a number typed by feel. A UI icon keeps UI time: a press is as quick
 * as a press, an opening as long as a layout move.
 *
 * Frames at 30 fps. The frosted acts were timed on these numbers, so they
 * ride their own springs rather than the --mu-spring-* tokens.
 * ───────────────────────────────────────────────────────── */

export const FPS = 30

/** entrance and exit, in frames, for each kind of UI element */
export const uiMotion = {
  /** press, toggle, small feedback: 120 ms in, 100 out */
  micro: { in: 4, out: 3 },
  /** tooltip: 150 in, 100 out */
  tooltip: { in: 5, out: 3 },
  /** popover, menu, toast: 250 in, 150 out */
  popover: { in: 8, out: 5 },
  /** a layout move: 360 ms */
  layout: { in: 11, out: 11 },
  /** a spring finishing a gesture: up to 500 ms, since it starts at the finger's speed */
  gesture: { in: 15, out: 15 },
} as const
export type UiElement = keyof typeof uiMotion

export type Timing = { ui: UiElement; phase: 'in' | 'out' }

export const framesOf = (t: Timing): number => uiMotion[t.ui][t.phase]

/** A spring that arrives in the timing's frames. With a velocity it is given as stiffness and damping, so the velocity carries. */
export function springOf(t: Timing, bounce?: number): { type: 'spring'; visualDuration: number; bounce: number }
export function springOf(t: Timing, bounce: number, velocity: number | undefined): { type: 'spring'; stiffness: number; damping: number; mass: number; velocity?: number } | { type: 'spring'; visualDuration: number; bounce: number }
export function springOf(t: Timing, bounce = 0, velocity?: number) {
  const visual = framesOf(t) / FPS
  if (velocity === undefined) return { type: 'spring' as const, visualDuration: visual, bounce }
  // Motion drops the starting velocity of a visualDuration spring; this is its own conversion (mass 1), so the arrival is the same and the speed carries
  const root = (2 * Math.PI) / (visual * 1.2)
  const stiffness = root * root
  const damping = 2 * Math.min(1, Math.max(0.05, 1 - bounce)) * Math.sqrt(stiffness)
  return { type: 'spring' as const, stiffness, damping, mass: 1, velocity }
}

/** The same duration as a tween, for a move whose value is time itself (a sweep, a line drawing) */
export function tweenOf(t: Timing, ease: 'linear' | 'easeOut' | 'easeIn' | [number, number, number, number] = 'linear') {
  return { type: 'tween' as const, duration: framesOf(t) / FPS, ease }
}
