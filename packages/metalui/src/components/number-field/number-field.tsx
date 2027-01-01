'use client';

import * as React from 'react';
import { Icon } from '../../icons/Icon';
import { NumberField as BaseNumberField } from '@base-ui/react/number-field';
import { buttonClasses } from '../button/button';
import { SwapText } from '../../motion/swap';
import { refuse } from '../../motion/refuse';
import { useIsoLayoutEffect } from '../../motion/layout-effect';
import { knownFormat, knownLocales, tidy } from '../../text/values';

/* ─────────────────────────────────────────────────────────
 * NUMBER FIELD, a number you step, scrub or type, on Base UI NumberField
 *
 *   step      − and + are compact keycaps at the ends of a pill well; each press sinks the cap
 *             (the button press) and turns the value one drum step on the settle spring:
 *             + rolls up (the new number comes from below), − rolls down; holding repeats
 *   arrows    ↑ ↓ step the same way; Shift steps by 10
 *   scrub     drag the label sideways, one step for 2 px, counted from where it began: back there, the first number is
 *             back. Each change turns the drum the way it went. Past a limit it waits until the pointer has come back
 *   limit     at min or max that keycap disables; an arrow past it shakes only the digits
 *             on the refusal spring (a nest aside)
 *   type      plain text while typing (no drum); it commits and formats on blur
 *   invalid   the foundation's invalid ring on the group; aria-invalid on the input
 * Reduce Motion: the drum crossfades and nothing shakes.
 * The drum always holds the input's text; while it turns, the input's own text is hidden and the
 * drum shows over it.
 * Slots: NumberField.Root, NumberField.Label, NumberField.Group, NumberField.Decrement,
 * NumberField.Input, NumberField.Increment.
 * ───────────────────────────────────────────────────────── */

const ROOT = 'mu-number-field inline-grid max-w-full gap-number-field-gap';
const LABEL = 'mu-number-field-label type-ui text-ink cursor-ew-resize select-none block w-fit max-w-full wrap-anywhere';
const GROUP = 'mu-number-field-group group/nf inline-flex items-center h-number-field-height w-number-field-width p-number-field-pad box-border rounded-pill recipe-well-field focus-within:focus-ring-flush data-disabled:opacity-number-field-disabled relative data-invalid:invalid-ring';
const KEY = `${buttonClasses('standard', 'compact')} mu-number-field-key flex-none size-number-field-key-size px-0! justify-center type-ui group-data-disabled/nf:opacity-100!`;
const WINDOW = 'mu-number-field-window relative grid flex-1 min-w-0 h-full place-items-center overflow-clip';
const INPUT = 'mu-number-field-input text-entry col-start-1 row-start-1 w-full min-w-0 h-full p-0 border-0 outline-none bg-transparent text-center type-lead tabular-nums text-ink caret-field-field-caret data-[turning]:text-transparent';
const DRUM = 'mu-number-field-drum col-start-1 row-start-1 pointer-events-none type-lead tabular-nums text-ink';

/** How far the label is dragged for one step. */
const STEP_PX = 2;
const STEPPED = new Set(['increment-press', 'decrement-press', 'keyboard', 'wheel', 'scrub']);

export interface NumberFieldProps extends Omit<BaseNumberField.Root.Props, 'className' | 'children'> {
  /** The label above; drag it sideways to scrub. */
  label?: React.ReactNode;
  /** Accessible names for the keycaps. */
  decrementLabel?: string;
  incrementLabel?: string;
  /** The value will not be accepted: the foundation's invalid ring, and aria-invalid on the input. */
  invalid?: boolean;
  className?: string;
}

/** A number you step, scrub or type. */
function Root({ label, decrementLabel = 'Decrease', incrementLabel = 'Increase', invalid, className, onValueChange, value, defaultValue, min: hostMin, max: hostMax, step, smallStep, largeStep, locale, format, ...props }: NumberFieldProps) {
  // Limits in either order; one that isn't a number is no limit, and a step that moves nothing is the usual one.
  const limit = (n: number | undefined) => (Number.isFinite(n) ? n : undefined);
  const swapped = limit(hostMin) !== undefined && limit(hostMax) !== undefined && hostMin! > hostMax!;
  const min = limit(swapped ? hostMax : hostMin), max = limit(swapped ? hostMin : hostMax);
  const moves = <Step,>(n: Step) => (typeof n === 'number' && !(n > 0 && Number.isFinite(n)) ? undefined : n);
  const input = React.useRef<HTMLInputElement>(null);
  const drum = React.useRef<HTMLSpanElement>(null);
  const [current, setCurrent] = React.useState<number | null>(() => { const n = value ?? defaultValue ?? null; return n !== null && Number.isFinite(n) ? n : null; });
  const [face, setFace] = React.useState('');
  const [turn, setTurn] = React.useState<{ n: number; dir: 'up' | 'down' } | null>(null);
  // A total that divided by zero is no number: the field shows empty, and can be typed into.
  const known = (n: number | null | undefined) => (n == null || Number.isFinite(n) ? n : null);
  const shown = value !== undefined ? known(value) ?? null : current;
  const labelId = React.useId();
  // What the host was told last. Two moves can come before it has drawn the first.
  const told = React.useRef(shown);
  told.current = shown;
  const change = (next: number | null, details: BaseNumberField.Root.ChangeEventDetails) => {
    const prev = told.current;
    onValueChange?.(next, details);
    if (details.isCanceled) return;
    told.current = next;
    if (value === undefined) setCurrent(next);
    if (STEPPED.has(details.reason) && prev != null && next != null && next !== prev) {
      setTurn((t) => ({ n: (t?.n ?? 0) + 1, dir: next > prev ? 'up' : 'down' }));
    }
  };
  // Base UI's own label adds up the pointer's movements, so what it ends on depends on their speed, and it locks the pointer.
  const drag = React.useRef<{ id: number; x: number; steps: number; raw: number } | null>(null);
  const grab = (e: React.PointerEvent) => {
    const field = input.current;
    if (e.button !== 0 || !e.isPrimary || !field || field.disabled || field.readOnly) return;
    field.focus({ preventScroll: true });
    drag.current = { id: e.pointerId, x: e.clientX, steps: 0, raw: shown ?? Math.min(max ?? 0, Math.max(min ?? 0, 0)) };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const scrub = (e: React.PointerEvent) => {
    const held = drag.current;
    if (!held || held.id !== e.pointerId) return;
    const steps = Math.trunc((e.clientX - held.x) / STEP_PX), by = steps - held.steps;
    if (!by) return;
    held.steps = steps;
    const one = (n: unknown, usual: number) => (typeof n === 'number' ? n : usual);
    held.raw += by * (e.shiftKey ? one(moves(largeStep), 10) : e.altKey ? one(moves(smallStep), 0.1) : one(moves(step), 1));
    const next = tidy(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, held.raw)));
    if (next === told.current) return;
    const details = { reason: 'scrub', event: e.nativeEvent, trigger: undefined, direction: Math.sign(by), isCanceled: false, isPropagationAllowed: false, cancel() { details.isCanceled = true; }, allowPropagation() { details.isPropagationAllowed = true; } };
    change(next, details as unknown as BaseNumberField.Root.ChangeEventDetails);
  };
  const drop = (e: React.PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return;
    const moved = drag.current.steps !== 0 || told.current !== drag.current.raw;
    drag.current = null;
    if (moved) props.onValueCommitted?.(told.current, { reason: 'scrub', event: e.nativeEvent } as unknown as BaseNumberField.Root.CommitEventDetails);
  };

  // The drum shows exactly what the input shows (its formatted text), read after each render.
  useIsoLayoutEffect(() => { if (input.current) setFace(input.current.value); }, [shown]);

  // The input's own text comes back once the drum has settled.
  React.useEffect(() => {
    if (!turn) return;
    const ms = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mu-spring-settle-d')) * 1000 || 440;
    const t = window.setTimeout(() => setTurn(null), ms);
    return () => clearTimeout(t);
  }, [turn]);

  return (
    <BaseNumberField.Root
      className={className ? `${ROOT} ${className}` : ROOT}
      value={shown}
      min={min}
      max={max}
      step={moves(step)}
      smallStep={moves(smallStep)}
      largeStep={moves(largeStep)}
      locale={knownLocales(locale)}
      format={knownFormat(format)}
      onValueChange={change}
      {...props}
    >
      {label != null && (
        // The press puts the keyboard in the field: the browser would take it off again.
        <span id={labelId} className={`${LABEL} touch-pan-y`} onPointerDown={grab} onPointerMove={scrub} onPointerUp={drop} onPointerCancel={drop} onMouseDown={(e) => e.preventDefault()}>{label}</span>
      )}
      <BaseNumberField.Group className={GROUP} data-invalid={invalid ? '' : undefined}>
        <BaseNumberField.Decrement className={KEY} aria-label={decrementLabel}><Icon name="minus" size={16} className="size-number-field-key-glyph!" /></BaseNumberField.Decrement>
        <span className={turn?.dir === 'down' ? `${WINDOW} swap-down` : WINDOW} ref={drum}>
          <BaseNumberField.Input
            ref={input}
            className={INPUT}
            data-turning={turn ? '' : undefined}
            aria-labelledby={label != null ? labelId : undefined}
            aria-invalid={invalid || undefined}
            onKeyDown={(e) => {
              const up = e.key === 'ArrowUp', down = e.key === 'ArrowDown';
              if ((up && max != null && shown != null && shown >= max) || (down && min != null && shown != null && shown <= min)) refuse(drum.current);
            }}
          />
          <span aria-hidden className={turn ? DRUM : `${DRUM} invisible`}><SwapText value={face} /></span>
        </span>
        <BaseNumberField.Increment className={KEY} aria-label={incrementLabel}><Icon name="plus" size={16} className="size-number-field-key-glyph!" /></BaseNumberField.Increment>
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  );
}

// Base UI hands its parts over as a namespace (`export * as NumberField`), so a bundler cannot tell a property read on
// it from a getter with effects; read them inside a call it is told is pure, and an app without NumberField ships none of it.
export const NumberField = Object.assign(Root, /* @__PURE__ */ (() => ({
  Label: BaseNumberField.ScrubArea,
  Group: BaseNumberField.Group,
  Decrement: BaseNumberField.Decrement,
  Input: BaseNumberField.Input,
  Increment: BaseNumberField.Increment,
  Root,
}))());
