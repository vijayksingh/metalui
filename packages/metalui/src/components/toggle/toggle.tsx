'use client';

import * as React from 'react';
import { Toggle as BaseToggle } from '@base-ui/react/toggle';
import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group';
import { Radio as BaseRadio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import { buttonParts } from '../button/button';
import { Led } from '../led/led';
import { oneLine } from '../../text/words';
import { ReadsAs, useOwnRef } from '../../theme/reading';

/* ─────────────────────────────────────────────────────────
 * TOGGLE and TOGGLE GROUP, latching push buttons, on Base UI Toggle and ToggleGroup
 *
 *   rest      the button cap with an unlit lamp at the start of its label: it latches
 *   press     the cap sinks past the catch (2) in 50 ms, linear, in the pressed look
 *   → on      on release it rises to the latch (1) on the part spring, overshooting a touch
 *             against the catch; it keeps the pressed look and the lamp lights
 *   → off     on release it rises all the way on the release spring; the lamp goes dark
 *   focus     the green ring; Space or Enter latch and unlatch
 *   group     the same keys in a row; arrows move between them; one or several can latch
 *   disabled  40 %
 * Reduce Motion: the latch snaps to its depth (the part spring is instant); the lamp still lights.
 * The cap is the button recipe and the lamp the LED part; the toggle recipe adds depths and motion.
 * ───────────────────────────────────────────────────────── */

const KEY = `mu-toggle ${buttonParts.FRAME} ${buttonParts.REGULAR} text-ink recipe-button button-light toggle-travel data-pressed:recipe-button-pressed not-data-disabled:active:recipe-button-pressed`;
const GROUP = 'mu-toggle-group inline-flex max-w-full flex-wrap items-center gap-toggle-gap';

export interface ToggleProps extends Omit<BaseToggle.Props, 'className'> {
  /** Hide the lamp (an icon-only key whose icon already shows its state). */
  lamp?: boolean;
  className?: string;
}

/** A button that latches: pressed stays pressed, with its lamp lit. */
export const Toggle = React.forwardRef<HTMLButtonElement, ToggleProps>(function Toggle({ lamp = true, className, children, ...props }, ref) {
  return (
    <BaseToggle
      ref={ref}
      className={className ? `${KEY} ${className}` : KEY}
      render={(p, state) => (
        <button {...p}>
          {lamp && <Led kind={state.pressed ? 'live' : 'off'} size="small" />}
          {oneLine(children)}
        </button>
      )}
      {...props}
    />
  );
});

export interface ToggleGroupProps extends Omit<BaseToggleGroup.Props, 'className'> {
  className?: string;
  /** Latched segments in one raised machined bar, with fixed engraved seams. */
  joined?: boolean;
}

/** Toggles in a row. `multiple` lets several latch at once; otherwise latching one releases the other. */
export function ToggleGroup({ className, joined = false, children, ref, ...props }: ToggleGroupProps) {
  const [root, hold] = useOwnRef(ref);
  const own = joined ? 'mu-toggle-group mu-button-group inline-flex max-w-full items-stretch rounded-pill recipe-button button-group-bar text-ink' : GROUP;
  return <ReadsAs at={root}><BaseToggleGroup className={className ? `${own} ${className}` : own} {...props} ref={hold}>
    {joined ? <span className="inline-flex min-w-0 max-w-full items-stretch rounded-pill overflow-clip">{React.Children.toArray(children).map((child, index) => <span key={index} className="inline-flex min-w-0 button-group-seam">{child}</span>)}</span> : children}
  </BaseToggleGroup></ReadsAs>;
}


export interface RadioKeysProps<Value = string> extends Omit<BaseRadioGroup.Props<Value>, 'className'> {
  className?: string;
}

export interface RadioKeyProps<Value = string> extends Omit<BaseRadio.Root.Props<Value>, 'className'> {
  lamp?: boolean;
  className?: string;
}

/** One form value in latching caps. Choosing the current key never clears it. */
function RadioKeysRoot<Value = string>({ className, ref, ...props }: RadioKeysProps<Value>) {
  const [root, hold] = useOwnRef(ref);
  return <ReadsAs at={root}><BaseRadioGroup className={className ? `${GROUP} ${className}` : GROUP} {...props} ref={hold} /></ReadsAs>;
}

/** Base UI owns the hidden form input, arrow selection, and roving keyboard stop. */
function RadioKey<Value = string>({ lamp = true, className, children, ...props }: RadioKeyProps<Value>) {
  return <BaseRadio.Root
    nativeButton
    className={className ? `${KEY} ${className}` : KEY}
    render={(p, state) => <button {...p} data-pressed={state.checked ? '' : undefined}>
      {lamp && <Led kind={state.checked ? 'live' : 'off'} size="small" />}
      {oneLine(children)}
    </button>}
    {...props}
  />;
}

export const RadioKeys = Object.assign(RadioKeysRoot, { Key: RadioKey });
