'use client';

import * as React from 'react';
import { useIsoLayoutEffect } from '../../motion/layout-effect';
import { Frosted, GROUND } from './draw';
import { LIFT, play, type IconState } from './kit';
import { TONES, type Tone, type ToneName } from './tones';
import type { Icon as Glyph } from './types';
import { entry } from '../../text/values';

/* ─────────────────────────────────────────────────────────
 * FROSTED ICON PLAYBACK
 *
 * One state at a time, worked out and never stored:
 *   disabled   `disabled`, or its trigger is disabled: dimmed, answers nothing
 *   press      the pointer, Enter or Space is down on the trigger: the commit, held
 *   selected   `selected` is true: the act plays and its result is held
 *   hover      the pointer is over the trigger, or it has focus-visible: a preview
 *   rest       none of these
 *
 * The trigger is the nearest .mu-icon-trigger (MetalUI's Button is one), else the icon itself.
 * The icon never changes `selected` by itself: the host does, as for a tab or a toggle.
 * Every state springs on from wherever the last one had got to. Nothing runs at rest.
 * Reduced motion: each state is shown at once, without travel.
 * ───────────────────────────────────────────────────────── */

export type FrostedPose = 'rest' | 'hover' | 'press' | 'selected' | 'disabled';

export interface FrostedIconProps extends Omit<React.SVGProps<SVGSVGElement>, 'children' | 'name' | 'ref'> {
  /** Rendered size: px or any CSS length. They are drawn to be seen from 24 px up; the acts read best from 32. */
  size?: number | string;
  /** The colour behind the glass and of the marks on it: a tone's name, or your own { back, mark }. */
  tone?: ToneName | Tone;
  /** The surface the icon sits on, seen blurred through its glass. Defaults to a pale grey, which keeps the glass clear on light and dark pages alike. */
  ground?: string;
  /** The result, held: turning it true plays the act, turning it false takes it back. */
  selected?: boolean;
  /** Dimmed, and it stops answering the pointer. A disabled trigger does this too. */
  disabled?: boolean;
  /** Set false to keep the icon still: it shows rest, or its selected pose, and never moves. */
  animate?: boolean;
  /** Hold one pose, with no pointer and no motion: a strip of states, a still. */
  pose?: FrostedPose;
  /** Stretch time to look at an act: 1 is real time, 4 is four times slower. */
  slow?: number;
  /** Accessible name. Without it the icon is decorative (aria-hidden). */
  title?: string;
}

const STATE: Record<FrostedPose, IconState> = { rest: 'rest', hover: 'hover', press: 'press', selected: 'on', disabled: 'off' };

const isDisabled = (trigger: Element) =>
  (trigger instanceof HTMLButtonElement && trigger.disabled) ||
  trigger.hasAttribute('data-disabled') ||
  trigger.getAttribute('aria-disabled') === 'true';

/** What the pointer and the keyboard are doing to the icon's trigger. */
function useTrigger(ref: React.RefObject<SVGSVGElement | null>, enabled: boolean) {
  const [over, setOver] = React.useState(false);
  const [down, setDown] = React.useState(false);
  React.useEffect(() => {
    const svg = ref.current;
    if (!svg || !enabled) return;
    const trigger = svg.closest('.mu-icon-trigger') ?? svg;
    const enter = (event: Event) => { if ((event as PointerEvent).pointerType !== 'touch' && !isDisabled(trigger)) setOver(true); };
    const leave = () => { setOver(trigger.matches(':focus-visible')); setDown(false); };
    const press = () => { if (!isDisabled(trigger)) setDown(true); };
    const release = () => setDown(false);
    const focus = () => { if (trigger.matches(':focus-visible') && !isDisabled(trigger)) setOver(true); };
    const blur = () => { setOver(trigger.matches(':hover')); setDown(false); };
    const key = (event: Event) => {
      const { key: name, repeat } = event as KeyboardEvent;
      if (!repeat && (name === 'Enter' || name === ' ')) press();
    };
    trigger.addEventListener('pointerenter', enter);
    trigger.addEventListener('pointerleave', leave);
    trigger.addEventListener('pointerdown', press);
    trigger.addEventListener('focusin', focus);
    trigger.addEventListener('focusout', blur);
    trigger.addEventListener('keydown', key);
    // a press that ends anywhere ends the press
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('keyup', release);
    return () => {
      setOver(false);
      setDown(false);
      trigger.removeEventListener('pointerenter', enter);
      trigger.removeEventListener('pointerleave', leave);
      trigger.removeEventListener('pointerdown', press);
      trigger.removeEventListener('focusin', focus);
      trigger.removeEventListener('focusout', blur);
      trigger.removeEventListener('keydown', key);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('keyup', release);
    };
  }, [ref, enabled]);
  return { over, down };
}

/** Draws one glyph and plays its act. The named icons and FrostedIcon are this with the glyph filled in. */
export const FrostedGlyph = React.forwardRef<SVGSVGElement, FrostedIconProps & { glyph: Glyph }>(function FrostedGlyph(
  { glyph, size = 24, tone = 'graphite', ground = GROUND, selected = false, disabled = false, animate = true, pose, slow = 1, title, className, style, ...props },
  forwardedRef,
) {
  const ref = React.useRef<SVGSVGElement>(null);
  React.useImperativeHandle(forwardedRef, () => ref.current as SVGSVGElement);
  const uid = `muf${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const live = animate && !disabled && !pose;
  const { over, down } = useTrigger(ref, live);
  const state: IconState = pose ? entry(STATE, pose) ?? 'rest' : disabled ? 'off' : live && down ? 'press' : selected ? 'on' : live && over ? 'hover' : 'rest';
  const still = !!pose || !animate;

  // A rig keeps its values on the element, so another glyph gets a fresh element (keyed below), from rest.
  const played = React.useRef<{ glyph: Glyph; state: IconState }>({ glyph, state: 'rest' });
  useIsoLayoutEffect(() => {
    if (played.current.glyph !== glyph) played.current = { glyph, state: 'rest' };
    if (!ref.current || state === played.current.state) return;
    play(ref.current, glyph.act ?? LIFT, state, { slow, instant: still });
    played.current = { glyph, state };
  }, [glyph, state, slow, still]);
  const key = useGlyphKey(glyph);

  // The act writes to the drawing itself, so a change of state never redraws it.
  const colours: Tone = (typeof tone === 'string' ? entry<Tone>(TONES, tone) : tone?.back && tone.mark ? tone : undefined) ?? TONES.graphite;
  const drawing = React.useMemo(() => <Frosted icon={glyph} tone={colours} ground={ground} uid={uid} />, [glyph, colours, ground, uid]);

  return (
    <svg
      key={key}
      ref={ref}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={`mu-frosted${className ? ` ${className}` : ''}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      data-pose={state}
      {...props}
      style={{ flex: 'none', overflow: 'visible', opacity: state === 'off' ? 0.4 : undefined, ...style }}
    >
      {drawing}
    </svg>
  );
});

/** A key that changes only when the glyph does. */
function useGlyphKey(glyph: Glyph) {
  const seen = React.useRef({ glyph, key: 0 });
  if (seen.current.glyph !== glyph) seen.current = { glyph, key: seen.current.key + 1 };
  return seen.current.key;
}

/** One icon as its own component. Import a named icon and only that icon ships. */
export function createFrostedIcon(glyph: Glyph, displayName: string) {
  const Named = React.forwardRef<SVGSVGElement, FrostedIconProps>(function NamedFrostedIcon(props, ref) {
    return <FrostedGlyph ref={ref} glyph={glyph} {...props} />;
  });
  Named.displayName = displayName;
  return Named;
}
