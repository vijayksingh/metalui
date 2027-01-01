'use client';

import * as React from 'react';
import { ICON_CATALOG, type IconName, type IconRecord } from './catalog.generated';
import './icons.generated.css';
import { motionReduced } from '../motion/reduced';
import { cssMs } from '../motion/duration';
import { known, textOf } from '../text/values';

/* ─────────────────────────────────────────────────────────
 * ICON PLAYBACK
 *
 * An icon with a motion study (docs/ICON-MOTION.md) plays one act:
 *    0ms  pointer enters the trigger (not touch), it gains focus-visible, or is clicked
 *         → every part's keyframes start together on one clock
 *   Nms   the act ends at rest, N = its duration; it finishes even if the pointer leaves,
 *         and a trigger during the act is ignored (one performance at a time)
 * Disabled triggers and reduced motion play nothing; reduced motion also stops an act.
 *
 * Legacy icons (no study yet):
 * Hover   the trigger (nearest .mu-icon-trigger, else the icon) is hovered:
 *         CSS springs every part into its pose; leaving reverses it.
 * Press   pointerdown, or Enter / Space on the trigger:
 *    0ms  data-press set (restarted if already playing)
 *   Nms   data-press cleared, N = the icon's pressMs (its longest track)
 * Reduced motion: both are no-ops; the CSS keeps the glyph static.
 * ───────────────────────────────────────────────────────── */

// Static icons at or below this size use the tuned 16 cut (simplified geometry,
// heavier stroke). Animated icons keep the master geometry, like the sheet,
// because the tuned cut has no moving parts.
const SMALL = 16;

export interface IconProps extends Omit<React.SVGProps<SVGSVGElement>, 'children' | 'name'> {
  /** Rendered size in px. */
  size?: number;
  /** Accessible name. Without it the icon is decorative (aria-hidden). */
  title?: string;
  /** Stroke width in 24-grid units. Defaults to 1.7 (the tuned cut's weight when static at ≤16px). */
  strokeWidth?: number;
  /** Set false to keep the glyph static; at ≤16px it then uses the tuned small cut. */
  animate?: boolean;
  /** Quarter turns clockwise about the glyph's centre, act and all: a chevron is drawn pointing
   *  down, so 90 points it left, 180 up and 270 right. A direction that is set, not a state change:
   *  a control whose chevron turns when it opens uses MorphIcon's `turn`, which morphs. */
  turn?: 0 | 90 | 180 | 270;
  /** Increment after a host result to play one act on demand. 0/undefined is idle; repeated triggers during an act are ignored. */
  act?: number;
}

/** What an unknown name draws: nothing, in the icon's own place. */
const BLANK: IconRecord = { label: '', category: 'Status', hover: '', press: '', pressMs: 0, defs: '', body: '', sw16: 1.7 };
const record = (name: IconName): IconRecord => known<IconRecord>(ICON_CATALOG, name, BLANK, 'icon');

function markup(name: IconName, uid: string, small: boolean) {
  const icon = record(name);
  const body16 = icon.body16;
  const body = small && body16 ? body16 : icon.body;
  const defs = small && body16?.includes('<defs>') ? '' : icon.defs;
  return ((defs ? `<defs>${defs}</defs>` : '') + body).replace(/&-/g, `${uid}-`);
}

const disabled = (trigger: Element) =>
  (trigger instanceof HTMLButtonElement && trigger.disabled) ||
  trigger.hasAttribute('data-disabled') ||
  trigger.getAttribute('aria-disabled') === 'true';

function useActPlayback(ref: React.RefObject<SVGSVGElement | null>, name: IconName, enabled: boolean, command?: number) {
  const demand = React.useRef<() => void>(() => {});
  React.useEffect(() => {
    const svg = ref.current;
    const act = record(name).motion;
    if (!svg || !enabled || !act) return;
    const trigger = svg.closest('.mu-icon-trigger') ?? svg;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    svg.setAttribute('data-motion-runtime', ''); // the CSS player steps aside
    let running: Animation[] = [];
    let pauseTimer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      clearTimeout(pauseTimer);
      running.forEach((a) => a.cancel());
      running = [];
      svg.removeAttribute('data-playing');
    };
    const play = () => {
      if (running.length || motionReduced(svg) || disabled(trigger)) return;
      svg.setAttribute('data-playing', '');
      // A part and its occluders (a mask's knockout named like it) move on one track.
      running = act.tracks.flatMap(({ part, keyframes }) =>
        [...svg.querySelectorAll<SVGElement>(`[data-part="${part}"]`)].map((el) =>
          el.animate(keyframes as Keyframe[], { duration: act.duration, easing: 'linear', fill: 'both' }),
        ),
      );
      const batch = running;
      // Released only after every part is back at rest, so nothing snaps.
      Promise.allSettled(batch.map((a) => a.finished)).then(() => {
        if (running === batch) stop();
      });
    };
    demand.current = play;
    // Hold-aware studies name the point where their preparation pauses. The Button's
    // clock opens the lid; cancellation reverses it; confirmation continues the authored act.
    const onHold = (event: Event) => {
      if (!('holdAt' in act) || typeof act.holdAt !== 'number' || motionReduced(svg)) return;
      const holdAt = act.holdAt;
      const { phase, duration } = (event as CustomEvent<{ phase: string; duration: number }>).detail;
      clearTimeout(pauseTimer);
      if (phase === 'start') {
        stop();
        play();
        running.forEach(a => { a.playbackRate = holdAt / duration; });
        pauseTimer = setTimeout(() => running.forEach(a => { a.pause(); a.currentTime = holdAt; }), duration);
      } else if (phase === 'complete') {
        running.forEach(a => { a.currentTime = holdAt; a.playbackRate = 1; a.play(); });
      } else {
        const release = Math.max(1, cssMs('--mu-spring-release-d', 300, svg));
        running.forEach(a => { a.playbackRate = -holdAt / release; a.play(); });
      }
    };
    trigger.addEventListener('mu-hold', onHold);
    const onPointer = (event: Event) => {
      if (!trigger.hasAttribute('data-hold') && (event as PointerEvent).pointerType !== 'touch') play();
    };
    const onFocus = () => {
      if (!trigger.hasAttribute('data-hold') && trigger.matches(':focus-visible')) play();
    };
    const onReduce = () => {
      if (motionReduced(svg)) stop();
    };
    const onClick = () => { if (!trigger.hasAttribute('data-hold')) play(); };
    const observer = new MutationObserver(onReduce);
    for (let ancestor: Element | null = svg; ancestor; ancestor = ancestor.parentElement) observer.observe(ancestor, { attributes: true, attributeFilter: ['class', 'data-mu-motion'] });
    trigger.addEventListener('pointerenter', onPointer);
    trigger.addEventListener('focusin', onFocus);
    trigger.addEventListener('click', onClick);
    reduce.addEventListener('change', onReduce);
    return () => {
      stop();
      svg.removeAttribute('data-motion-runtime');
      demand.current = () => {};
      trigger.removeEventListener('mu-hold', onHold);
      trigger.removeEventListener('pointerenter', onPointer);
      trigger.removeEventListener('focusin', onFocus);
      trigger.removeEventListener('click', onClick);
      observer.disconnect();
      reduce.removeEventListener('change', onReduce);
    };
  }, [ref, name, enabled]);
  React.useEffect(() => { if (command) demand.current(); }, [command]);
}

function usePressPlayback(ref: React.RefObject<SVGSVGElement | null>, name: IconName, enabled: boolean) {
  React.useEffect(() => {
    const svg = ref.current;
    if (!svg || !enabled || record(name).motion) return;
    const trigger = (svg.closest('.mu-icon-trigger') as HTMLElement | null) ?? svg;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const play = () => {
      if (disabled(trigger) || motionReduced(svg)) return;
      svg.removeAttribute('data-press');
      void svg.getBoundingClientRect(); // restart the keyframes
      svg.setAttribute('data-press', '');
      clearTimeout(timer);
      timer = setTimeout(() => svg.removeAttribute('data-press'), record(name).pressMs);
    };
    const onKey = (event: Event) => {
      const { key, repeat } = event as KeyboardEvent;
      if (!repeat && (key === 'Enter' || key === ' ')) play();
    };
    trigger.addEventListener('pointerdown', play);
    trigger.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      trigger.removeEventListener('pointerdown', play);
      trigger.removeEventListener('keydown', onKey);
      svg.removeAttribute('data-press');
    };
  }, [ref, name, enabled]);
}

export const Icon = React.forwardRef<SVGSVGElement, IconProps & { name: IconName }>(function Icon(
  { name, size = 24, title, strokeWidth, animate = true, turn = 0, act, className, style, ...props },
  forwardedRef,
) {
  const ref = React.useRef<SVGSVGElement>(null);
  React.useImperativeHandle(forwardedRef, () => ref.current as SVGSVGElement);
  const uid = `mu${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const small = !animate && size <= SMALL;
  const sw = strokeWidth ?? (small ? record(name).sw16 : undefined);
  useActPlayback(ref, name, animate, act);
  usePressPlayback(ref, name, animate);

  const html = markup(name, uid, small) + (title ? `<title>${textOf(title).replace(/[<&]/g, '')}</title>` : '');
  return (
    <svg
      ref={ref}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={`mu-icon mu-ic-${name}${className ? ` ${className}` : ''}`}
      style={sw === undefined && !turn ? style : ({ ...(sw === undefined ? {} : { '--sw': sw }), ...(turn ? { rotate: `${turn}deg` } : {}), ...style } as React.CSSProperties)}
      data-turn={turn || undefined}
      data-static={animate ? undefined : ''}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...props}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});

export function createIcon(name: IconName, displayName: string) {
  const Named = React.forwardRef<SVGSVGElement, IconProps>(function NamedIcon(props, ref) {
    return <Icon ref={ref} name={name} {...props} />;
  });
  Named.displayName = displayName;
  return Named;
}
