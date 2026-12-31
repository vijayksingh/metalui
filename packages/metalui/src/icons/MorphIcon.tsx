'use client';

import * as React from 'react';
import { motionReduced, useReducedMotion } from '../motion/reduced';
import { SPRINGS } from '../motion/springs.generated';
import { morphAt, morphOutline, morphParts, morphPath, morphSeconds, planMorph, quarterTurn, springAt, type MorphFrame, type MorphPart, type MorphTurn } from './morph';
import type { MorphIconName } from './morph.generated';

/* ─────────────────────────────────────────────────────────
 * GLYPH MORPH STORYBOARD (icon A → icon B, both from the set; docs/MORPH.md)
 *
 * A pair with a story has a score (morph-scores.ts), drawn shape by shape:
 *      eye → shut eye      the lid comes down over the iris, then three lashes swing out
 *      sun → moon          the rays draw in, the disc grows, the night crosses it
 *      dots → cross        the outer dots swing round the middle one, front and back, and open
 *      synced → offline    the satellite goes once round the core
 *      i → !               the mark turns over inside its body
 *      plus → minus        a quarter turn; the bar draws in
 * Anything → tick          it turns to its edge, and the edge leans over into the tick
 * Any other pair           it turns like a card, and the next icon is on its back
 * Near twins               each part becomes the part it is nearest to
 *
 *      0ms   the change starts at once         (turn k90 c15, one spring for all)
 *    ~160ms  half way: a turn is edge-on, a lid is down
 *    ~280ms  reads as done
 *    ~430ms  at rest: the authored icon, exactly, and nothing is drawn after it
 * A change of turn (a chevron opening) rides the quicker settle spring (k380 c36), so it keeps
 * pace with the panel it opens.
 * Interrupted: back the way it came through the same shapes, or on from the frame on screen.
 * Reduced motion: the glyph changes in place.
 * ───────────────────────────────────────────────────────── */

export interface MorphIconProps extends Omit<React.SVGProps<SVGSVGElement>, 'name' | 'children'> {
  /** Any icon of the morph family (the wire-based set; a solid character glyph is
   *  not one, it changes by the drum, SwapIcon). Changing it morphs from whatever is on screen. */
  name: MorphIconName;
  /** Rendered size in px. */
  size?: number;
  /** Wire width in 24-grid units. Defaults to the set's 1.7; beads and plates keep their size. */
  strokeWidth?: number;
  /** Accessible name. Without it the glyph is decorative. */
  title?: string;
  /** Quarter turns clockwise: a chevron is drawn pointing down, so 90 points it left, 180 up and
   *  270 right. Changing it morphs, as a change of name does: a quarter turn rides a rigid carriage,
   *  and a half turn of a symmetric glyph turns over on its axis (docs/MORPH.md E2, E8). */
  turn?: MorphTurn;
}

/** The mask for one depth relation: what a caster's body hides (behind) or shows (inside), live. A `line`
 *  relation is one part passing over another on the way: only its line hides what is under it. */
function DepthMask({ id, caster, r, inside, line }: { id: string; caster: MorphPart; r: number; inside: boolean; line?: boolean }) {
  return (
    <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
      {!inside && <rect width="24" height="24" fill="#fff" stroke="none" />}
      <path d={morphOutline(caster)} fill={inside ? '#fff' : caster.body && !line ? '#000' : 'none'} stroke="#000" strokeWidth={Math.max(0, 2 * r)} />
    </mask>
  );
}

/** Draws one frame of parts. Shared by MorphIcon and static filmstrips. */
export function MorphGlyph({ frame }: { frame: MorphFrame }) {
  const id = React.useId().replace(/[^\w-]/g, '_');
  const relations = frame.flatMap((part, i) => [
    ...part.inside.map((rel, k) => ({ key: `${id}i${i}-${k}`, caster: frame[rel.part], r: rel.r, inside: true, line: false, part: i })),
    ...part.behind.map((rel, k) => ({ key: `${id}b${i}-${k}`, caster: frame[rel.part], r: rel.r, inside: false, line: rel.line, part: i })),
  ]);
  return (
    <>
      {relations.length > 0 && (
        <defs>
          {relations.map((rel) => <DepthMask key={rel.key} id={rel.key} caster={rel.caster} r={rel.r} inside={rel.inside} line={rel.line} />)}
        </defs>
      )}
      {frame.map((part, i) => {
        let node: React.ReactNode = (
          <path
            d={morphPath(part)}
            strokeWidth={part.weight}
            fillRule={part.holes.length ? 'evenodd' : 'nonzero'}
            opacity={part.opacity < 1 ? part.opacity : undefined}
            style={{ fillOpacity: `calc(${part.tint.toFixed(4)} * var(--mu-duo-k, 1) + ${part.solid.toFixed(4)})` }}
          />
        );
        // Each relation wraps the part in its own mask, innermost first.
        for (const rel of relations) if (rel.part === i) node = <g mask={`url(#${rel.key})`}>{node}</g>;
        return <React.Fragment key={i}>{node}</React.Fragment>;
      })}
    </>
  );
}

/** An icon that becomes the next icon instead of being replaced by it. */
export const MorphIcon = React.forwardRef<SVGSVGElement, MorphIconProps>(function MorphIcon(
  { name, size = 24, strokeWidth = 1.7, title, turn: asked = 0, className, ...props },
  ref,
) {
  const turn = quarterTurn(asked);
  const [frame, setFrame] = React.useState<MorphFrame>(() => morphParts(name, strokeWidth, turn));
  const shown = React.useRef({ frame, name, turn, strokeWidth });
  const [element, setElement] = React.useState<SVGSVGElement | null>(null);
  const reduced = useReducedMotion(element);
  const attach = React.useCallback((svg: SVGSVGElement | null) => {
    setElement(svg);
    if (typeof ref === 'function') ref(svg);
    else if (ref) ref.current = svg;
  }, [ref]);
  const raf = React.useRef(0);
  // Reduced motion draws the new glyph in the same commit that names it, never a frame late.
  const still = React.useMemo(() => (reduced ? morphParts(name, strokeWidth, turn) : null), [reduced, name, strokeWidth, turn]);

  React.useEffect(() => {
    const rest = morphParts(name, strokeWidth, turn);
    if (reduced || motionReduced(element)) {
      cancelAnimationFrame(raf.current);
      shown.current = { frame: rest, name, turn, strokeWidth };
      setFrame(rest);
      return;
    }
    if (shown.current.name === name && shown.current.turn === turn && shown.current.strokeWidth === strokeWidth) return;
    cancelAnimationFrame(raf.current);
    shown.current.name = name;
    shown.current.turn = turn;
    shown.current.strokeWidth = strokeWidth;
    const plan = planMorph(shown.current.frame, name, strokeWidth, turn);
    const spring = SPRINGS[plan.spring], { stiffness, damping } = spring, duration = morphSeconds(plan, spring);
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      // At rest, draw the authored icon itself.
      const next = t >= duration ? rest : morphAt(plan, springAt(stiffness, damping, t));
      shown.current.frame = next;
      setFrame(next);
      if (t < duration) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [name, strokeWidth, turn, reduced, element]);

  return (
    <svg
      ref={attach}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className ? `mu-morph-icon ${className}` : 'mu-morph-icon'}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      data-glyph={name}
      data-turn={turn || undefined}
      {...props}
    >
      {title && <title>{title}</title>}
      <MorphGlyph frame={still ?? frame} />
    </svg>
  );
});
