/* ─────────────────────────────────────────────────────────
 * TONES — the colours a frosted icon comes in
 *
 * A tone colours only what sits behind and on the glass. The glass itself
 * is the constant: the same silver frost in every tone.
 *
 *   back   the dark shape behind the glass: lighter at the top, deeper
 *          at the bottom (a light from above)
 *   mark   what is printed on the glass: the same hue, a shade deeper
 *
 * Every tone is a set of fixed hex values, so nothing is computed at run
 * time and any tone can be read, copied or tuned by hand.
 *
 *   graphite   the neutral grey the style was first drawn in
 *   cobalt     a strong blue (#103DFF at its middle)
 *   the rest   the same lightness as cobalt at each stop, worked out in
 *              OKLCH (a space where equal steps look equal), so every hue
 *              carries the same weight and none goes muddy as it darkens;
 *              chroma held a little under the most sRGB can show, and
 *              capped where a hue turns loud (iris, rose) or brown (ember)
 *   slate      a quiet blue-grey between graphite and cobalt
 *   poppy      one electric colour behind the glass and the marks in
 *              ink, the deep blue-black: a single pop against a dark
 *              drawing.
 *              Volt is that green; lemon, signal and flamingo are its
 *              siblings. Ink is the dark alone.
 * ───────────────────────────────────────────────────────── */

export type Tone = {
  /** the dark shape behind the glass, top to bottom */
  back: readonly [string, string]
  /** the marks printed on the glass, top to bottom */
  mark: readonly [string, string]
}

export const TONES = {
  graphite: { back: ['#5E5E60', '#2B2B2D'], mark: ['#4B4B4D', '#252526'] },
  slate: { back: ['#5E7690', '#2E445C'], mark: ['#536B85', '#243951'] },
  cobalt: { back: ['#365CFF', '#0B29AD'], mark: ['#1E49FF', '#092394'] },
  iris: { back: ['#7E4BE5', '#4B1D95'], mark: ['#733DD8', '#3F1780'] },
  rose: { back: ['#C72F5E', '#761735'], mark: ['#B52A55', '#65132C'] },
  ember: { back: ['#B94E1D', '#6D2B0C'], mark: ['#A84619', '#5D2309'] },
  moss: { back: ['#2B8842', '#154F23'], mark: ['#267B3B', '#11431D'] },
  spruce: { back: ['#2B8283', '#154B4B'], mark: ['#267676', '#114040'] },
  ink: { back: ['#3A4B57', '#15212A'], mark: ['#2A3B47', '#14202A'] },
  volt: { back: ['#5CFF4A', '#00D41C'], mark: ['#2A3B47', '#14202A'] },
  lemon: { back: ['#FFF25C', '#FFC800'], mark: ['#2A3B47', '#14202A'] },
  signal: { back: ['#FF8A3D', '#FF4A00'], mark: ['#2A3B47', '#14202A'] },
  flamingo: { back: ['#FF6FB5', '#F5157A'], mark: ['#2A3B47', '#14202A'] },
} as const satisfies Record<string, Tone>

export type ToneName = keyof typeof TONES

/** the order tones are shown in: the neutrals, round the colour wheel, then ink and the poppy ones */
export const TONE_NAMES = Object.keys(TONES) as ToneName[]
