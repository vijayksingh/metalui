import * as React from 'react';
import { Link } from 'react-router';
import { FROSTED_CATALOG, FROSTED_TONES, FROSTED_TONE_NAMES, FrostedIcon, type FrostedIconName, type FrostedToneName } from '@unlocalhosted/metalui/icons/frosted';
import { useCatalogTransition } from '../app/catalog-transition';
import './frosted.css';

/* ─────────────────────────────────────────────────────────
 * FROSTED ICONS IN THE DOCS
 *
 *   FrostedCell   one icon in a tray. The square is its trigger: point at it and it previews, click and it plays and
 *                 holds its result, click again and it goes back. The name under it opens its page.
 *   FrostedTray   a sunk tray of cells
 *   TonePicker    the thirteen tones as chips; arrows move between them (native radios)
 *   playFrosted   the whole act without a hand: hover, press, click, leave
 * ───────────────────────────────────────────────────────── */

export const frostedPath = (name: FrostedIconName) => `/icons/frosted/${name}`;
export const isFrostedTone = (value: string | null): value is FrostedToneName => !!value && value in FROSTED_TONES;
export const frostedComponent = (name: string) => `Frosted${name.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join('')}Icon`;

export function FrostedCell({ name, tone, size = 72, state }: { name: FrostedIconName; tone: FrostedToneName; size?: number; state?: Record<string, unknown> }) {
  const [on, setOn] = React.useState(false);
  const cell = React.useRef<HTMLDivElement>(null);
  const { label, click } = FROSTED_CATALOG[name];
  const to = tone === 'graphite' ? frostedPath(name) : `${frostedPath(name)}?tone=${tone}`;
  useCatalogTransition(to, cell, '.frosted-cell-label', '.frosted-cell-play > svg');
  return <div ref={cell} className="frosted-cell">
    <button type="button" className="frosted-cell-play mu-icon-trigger" aria-pressed={on} aria-label={`Play ${label}`} title={click} onClick={() => setOn((value) => !value)}>
      <FrostedIcon name={name} tone={tone} size={size} selected={on} />
    </button>
    <Link to={to} viewTransition className="frosted-cell-label" state={state}>{label}</Link>
  </div>;
}

export function FrostedTray({ names, tone, state, label }: { names: FrostedIconName[]; tone: FrostedToneName; state?: Record<string, unknown>; label?: string }) {
  return <div className="frosted-tray" role={label ? 'group' : undefined} aria-label={label}>
    {names.map((name) => <FrostedCell key={name} name={name} tone={tone} state={state} />)}
  </div>;
}

export function TonePicker({ value, onValueChange }: { value: FrostedToneName; onValueChange: (tone: FrostedToneName) => void }) {
  const group = React.useId();
  return <div className="tone-picker" role="radiogroup" aria-label="Tone">
    {FROSTED_TONE_NAMES.map((tone) => <label key={tone} className="tone-chip" title={tone}>
      <input type="radio" name={group} value={tone} checked={tone === value} onChange={() => onValueChange(tone)} aria-label={tone} />
      <span aria-hidden="true" style={{ backgroundImage: `linear-gradient(${FROSTED_TONES[tone].back[0]}, ${FROSTED_TONES[tone].back[1]})` }} />
    </label>)}
  </div>;
}

/** How long each step of the scripted act is held, in ms. */
const HOLD = { reset: 500, hover: 700, press: 260, click: 1400 };

/** Play the whole act on the icon inside `trigger`: hover, press, click, then the pointer leaves. Returns a way to stop it. */
export function playFrosted(trigger: HTMLElement, { selected, select, slow = 1, done }: { selected: boolean; select: (on: boolean) => void; slow?: number; done?: () => void }) {
  const send = (type: string) => trigger.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse' }));
  const steps: [number, () => void][] = [
    [selected ? HOLD.reset : 0, () => send('pointerenter')],
    [HOLD.hover, () => send('pointerdown')],
    [HOLD.press, () => { window.dispatchEvent(new PointerEvent('pointerup')); select(true); }],
    [HOLD.click, () => { send('pointerleave'); done?.(); }],
  ];
  if (selected) select(false);
  let at = 0;
  const timers = steps.map(([wait, run]) => window.setTimeout(run, (at += wait * slow)));
  return () => { timers.forEach(window.clearTimeout); send('pointerleave'); };
}
