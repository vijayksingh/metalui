import * as React from 'react'
import type { Drawing as Mark, Icon, Ink } from './types'
import type { Tone } from './tones'

/* ─────────────────────────────────────────────────────────
 * FROSTED — icons in two layers: a dark shape peeking out from behind a
 * sheet of frosted glass.
 *
 *   build    filled shapes lit by light. No outlines, no grain on the glass.
 *   grid     24 × 24, live 2–22: drawn in viewBox "0 0 24 24", and
 *            allowed to overflow it (a part that travels or lifts).
 *   back     solid, in the tone's back: a little lighter at the top,
 *            deeper at the bottom. It only peeks out: a bar, a corner, a head.
 *            Its finish is metal, with a very fine, faint noise over it.
 *   colour   a tone (./tones) colours the back and the marks; the glass is
 *            the same silver in every tone.
 *   glass    the icon's body. The back shows through it, blurred, so the
 *            glass darkens where the back sits; a silver frost lighter at
 *            the top left (#F8F8F9 → #C9C9CD, 75 % opaque); a bright line
 *            along the top edge; a faint shadow under it.
 *   marks    printed on the glass: solid, rounded, the ink a shade deeper.
 *   ground   the surface the icon sits on, seen blurred through the glass.
 *            A pale grey unless the host passes its own.
 *   icons    each icon is its own file in ./glyphs (its drawing and its
 *            act); this file only draws them. The drawing holds still.
 * ───────────────────────────────────────────────────────── */

/** the system's numbers */
export const FROST = {
  grid: 24,
  live: [2, 22] as const,
  blur: 1.6,
  opacity: 0.75,
  lift: 0.75,
} as const

/** the noise on the back's metal: how fine it is (per grid unit: at 192 px about one pixel, smaller icons average it away) and how much of it shows */
export const SURFACE = { grain: 4.5, noise: 0.42 } as const

/** What the glass blurs when no surface is given: a pale grey, on a dark page too. Over a dark ground the frost turns the
 *  grey of concrete, and the pale one keeps it glass. */
export const GROUND = '#E4E5E9'

function Defs({ t, uid }: { t: Tone; uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-dark`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={t.back[0]} />
        <stop offset="1" stopColor={t.back[1]} />
      </linearGradient>
      <linearGradient id={`${uid}-ink`} gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="0" y2="20">
        <stop offset="0" stopColor={t.mark[0]} />
        <stop offset="1" stopColor={t.mark[1]} />
      </linearGradient>
      {/* the whole grid and a margin, so a back that travels or blurs far is never cut off in a hard line */}
      <filter id={`${uid}-blur`} filterUnits="userSpaceOnUse" x={-6} y={-6} width={36} height={36}>
        <feGaussianBlur className="fr-blur" stdDeviation={FROST.blur} />
      </filter>
      <filter id={`${uid}-drop`} x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation={0.8} />
      </filter>
      {/* the noise on the back's metal: specks of its own deeper blue, kept inside the shape */}
      <filter id={`${uid}-grain`} x="0" y="0" width="1" height="1">
        <feTurbulence type="fractalNoise" baseFrequency={SURFACE.grain} numOctaves={2} stitchTiles="stitch" seed={4} />
        {/* the noise picks where specks fall; each speck is the tone's own deeper back, so the noise only ever adds blue (grey in soft light washed it whitish) */}
        <feColorMatrix type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${SURFACE.noise * 3} 0 0 0 ${-SURFACE.noise * 1.35}`} result="specks" />
        <feFlood floodColor={t.back[1]} />
        <feComposite operator="in" in2="specks" />
        <feComposite operator="in" in2="SourceGraphic" />
      </filter>
      {/* the frost: silver, lighter at the top left */}
      <linearGradient id={`${uid}-g`} x1="0.2" y1="0" x2="0.5" y2="1">
        <stop offset="0" stopColor="#F8F8F9" stopOpacity={FROST.opacity} />
        <stop offset="1" stopColor="#C9C9CD" stopOpacity={FROST.opacity} />
      </linearGradient>
      {/* the bright line along the top edge */}
      <linearGradient id={`${uid}-lit`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity={1} />
        <stop offset="0.35" stopColor="#fff" stopOpacity={0} />
      </linearGradient>
    </defs>
  )
}

/** the pale paper of an empty back shape: a shade under the ground, so it reads as a well in it */
const PAPER = '#CDD0D6'

/** A back shape and, when it is the sharp one, its noise: it lies on a copy of the
 *  same path with the same class, so a rig that rewrites or moves `.fr-b-<cls>` carries them along. */
function BackShape({ d, cls, paper, shade, uid, surface }: { d: string; cls?: string; paper?: boolean; shade?: number; uid: string; surface: boolean }) {
  const className = cls ? `fr-b-${cls}` : undefined
  const style = shade ? { filter: `brightness(${shade})` } : undefined
  return (
    <>
      <path className={className} d={d} fill={paper ? PAPER : `url(#${uid}-dark)`} style={style} />
      {surface && !paper && (
        <>
          <path className={className} d={d} fill="#000" filter={`url(#${uid}-grain)`} pointerEvents="none" />
        </>
      )}
    </>
  )
}

/** Everything behind the glass: the dark back, and the sheet in front of it. Its surface only on the sharp copy: blurred behind the glass, grain would be lost anyway. */
const Back = ({ m, t, uid, surface = false }: { m: Mark; t: Tone; uid: string; surface?: boolean }) => (
  <>
    <g className="fr-back">
      {m.back.map((b, i) => (typeof b === 'string' ? <BackShape key={i} d={b} uid={uid} surface={surface} /> : <BackShape key={i} d={b.d} cls={b.cls} paper={b.paper} shade={b.shade} uid={uid} surface={surface} />))}
    </g>
    {m.sheet && (
      <g className="fr-sheet">
        <path d={m.sheet.d} fill="#FBFBFC" />
        <path d={m.sheet.lines.join('')} fill="none" stroke={t.mark[0]} strokeOpacity={0.35} strokeWidth={1.2} strokeLinecap="round" />
      </g>
    )}
  </>
)

/** A mark printed on the glass. */
function InkMark({ k, uid }: { k: Ink; uid: string }) {
  const cls = k.cls ? `fr-m-${k.cls}` : undefined
  if (k.clip) return <g clipPath={`url(#${uid}-f)`}><InkMark k={{ ...k, clip: false }} uid={uid} /></g>
  if (k.hidden) return <g opacity={0} className={cls}><InkMark k={{ ...k, hidden: false, cls: undefined }} uid={uid} /></g>
  const ink = k.light ? '#FBFBFC' : `url(#${uid}-ink)`
  if (k.light)
    return (
      <g className={cls} style={{ filter: 'drop-shadow(0 .4px .5px rgba(0,0,0,.28))' }}>
        {k.w ? <path d={k.d} fill="none" stroke={ink} strokeWidth={k.w} strokeLinecap="round" /> : <path d={k.d} fill={ink} />}
      </g>
    )
  if (k.solid) return <path className={cls} d={k.d} fill={ink} stroke={ink} strokeWidth={k.w ?? 1.5} strokeLinejoin="round" />
  if (k.w) return <path className={cls} d={k.d} fill="none" stroke={ink} strokeWidth={k.w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={k.dash ? `${k.dash} ${k.dash * 1.1}` : undefined} />
  return <path className={cls} d={k.d} fill={ink} />
}

/** One icon on its own 24 grid: the dark back, and the glass over it. `uid` keeps its gradients and filters apart from every other icon's on the page. Every part of the glass carries
 *  fr-glass and every copy of the back carries fr-back, so the blurred back seen through the glass
 *  always moves with the real one. */
export function Frosted({ icon, tone: t, ground, uid }: { icon: Icon; tone: Tone; ground: string; uid: string }) {
  const m = icon.drawing
  return (
    <g className="fr">
      <Defs t={t} uid={uid} />
      <clipPath id={`${uid}-f`}><path className="fr-glass" d={m.glass} /></clipPath>
      <Back m={m} t={t} uid={uid} surface />
      <g className="fr-glass"><path className="st-shadow fr-shadow" d={m.glass} fill="#000" opacity={0.14} transform="translate(0 .8)" filter={`url(#${uid}-drop)`} /></g>
      <g clipPath={`url(#${uid}-f)`}>
        {/* what is behind the glass, blurred: the ground, and the back */}
        <rect x={0} y={0} width={24} height={24} style={{ fill: ground }} />
        <g filter={`url(#${uid}-blur)`}><Back m={m} t={t} uid={uid} /></g>
        <g className="fr-glass">
          <path className="fr-face" d={m.glass} fill={`url(#${uid}-g)`} />
          {/* the top edge, drawn on the outline and clipped so only its inner half shows */}
          <path className="fr-rim" d={m.glass} fill="none" stroke={`url(#${uid}-lit)`} strokeWidth={1.3} />
        </g>
      </g>
      <g className="fr-glass">{m.marks.filter((k) => !k.free).map((k, i) => <InkMark key={i} k={k} uid={uid} />)}</g>
      {m.marks.filter((k) => k.free).map((k, i) => <InkMark key={i} k={k} uid={uid} />)}
      {m.ghost && (
        // the duplicate: a lighter sheet of glass with the same marks, lying exactly on the original until it lifts
        <g className="fr-ghost" opacity={0} style={{ filter: 'drop-shadow(0 .6px .8px rgba(0,0,0,.18))' }}>
          <path d={m.glass} fill="#FBFBFC" fillOpacity={0.55} />
          <path d={m.glass} fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={0.5} />
          {m.marks.filter((k) => !k.free && !k.hidden).map((k, i) => <InkMark key={i} k={{ ...k, cls: undefined }} uid={uid} />)}
        </g>
      )}
    </g>
  )
}
