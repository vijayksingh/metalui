'use client';

import * as React from 'react';
import { DirectionProvider } from '@base-ui/react/direction-provider';
import { OTPField as BaseOTPField } from '@base-ui/react/otp-field';
import { TickGlyph } from '../../icons/TickGlyph';
import { useAwake } from '../../motion/awake';
import { haptic } from '../../motion/haptic';
import { refuse } from '../../motion/refuse';
import { SwapText } from '../../motion/swap';
import { useWaiting, type WaitingState } from '../../motion/waiting';
import { textOf, whole, within } from '../../text/values';

/* ─────────────────────────────────────────────────────────
 * PASSCODE FIELD, a short code with a socket for each character, on Base UI OTPField
 *
 *   type      0 ms   a key drops one grid step into its socket on the part spring
 *             0 ms   focus is already on the next socket: fast typing never waits for a key to land
 *   paste     the keys land left to right, one beat (40 ms) apart
 *   replace   the key stays seated and its face turns one step on the drum
 *   delete    the key lifts back out on the release spring; the ones after it move up a place
 *   waiting   400 ms after the request (the waiting policy) the pen takes back the dash between the
 *             halves and an arc turns there; the code can't be edited from the moment the request starts
 *   done      the keys latch flush with the well, left to right, a beat apart; the pen draws a green
 *             tick where the dash was (a check faster than 400 ms bends the dash straight into it)
 *   error     the keys rattle against their socket walls on the refusal spring, the sockets take
 *             the invalid ring, and focus goes back to the first socket. The code stays, so it can
 *             be compared with the one that was sent
 *     then    typing at the first socket starts over; typing at any other replaces that character
 *             only. The last socket, or Enter, sends it again
 * Reduce Motion: keys fade in place, the tick replaces the dash, nothing rattles.
 * ───────────────────────────────────────────────────────── */

export type PasscodeKind = 'numeric' | 'alphanumeric' | 'alpha';
export type PasscodeSize = 'large' | 'regular';

const ROOT = 'mu-passcode-field inline-flex max-w-full items-center gap-passcode-field-gap data-disabled:opacity-passcode-field-disabled';
const SOCKET = {
  large: 'relative box-border flex-initial min-w-0 w-passcode-field-large-width h-passcode-field-large-height rounded-passcode-field-large-radius recipe-well-field data-invalid:invalid-ring has-[input[data-invalid]]:invalid-ring',
  regular: 'relative box-border flex-initial min-w-0 w-passcode-field-regular-width h-passcode-field-regular-height rounded-passcode-field-regular-radius recipe-well-field data-invalid:invalid-ring has-[input[data-invalid]]:invalid-ring',
};
const KEY = {
  large: 'mu-passcode-key passcode-key inset-passcode-field-large-seat rounded-passcode-field-large-key-radius',
  regular: 'mu-passcode-key passcode-key inset-passcode-field-regular-seat rounded-passcode-field-regular-key-radius',
};
const FACE = {
  large: 'mu-passcode-face passcode-face relative type-display tabular-nums text-ink',
  regular: 'mu-passcode-face passcode-face relative type-content tabular-nums text-ink',
};
const PIP = {
  large: 'block rounded-full bg-ink size-passcode-field-large-pip',
  regular: 'block rounded-full bg-ink size-passcode-field-regular-pip',
};
const INPUT = {
  large: 'mu-passcode-input text-entry passcode-over w-full h-full m-0 p-0 border-0 outline-none bg-transparent text-center type-display text-transparent caret-field-field-caret selection:bg-transparent focus-visible:focus-ring-flush disabled:cursor-default read-only:cursor-default',
  regular: 'mu-passcode-input text-entry passcode-over w-full h-full m-0 p-0 border-0 outline-none bg-transparent text-center type-content text-transparent caret-field-field-caret selection:bg-transparent focus-visible:focus-ring-flush disabled:cursor-default read-only:cursor-default',
};
const MARK = {
  large: 'mu-passcode-mark relative grid flex-none place-items-center size-passcode-field-large-mark',
  regular: 'mu-passcode-mark relative grid flex-none place-items-center size-passcode-field-regular-mark',
};
const GLYPH = { large: 'passcode-mark size-passcode-field-large-glyph', regular: 'passcode-mark size-passcode-field-regular-glyph' };

const REJECTS: Record<PasscodeKind, RegExp> = { numeric: /[^0-9]/g, alpha: /[^a-z]/gi, alphanumeric: /[^a-z0-9]/gi };

export interface PasscodeFieldProps extends Omit<BaseOTPField.Root.Props, 'ref' | 'className' | 'children' | 'length' | 'render' | 'validationType' | 'value' | 'defaultValue' | 'onValueChange' | 'onValueComplete' | 'onValueInvalid'> {
  /** How many characters the code has. */
  length?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Every socket is filled: send the code. Runs again when a refused code has been corrected. */
  onValueComplete?: (value: string) => void;
  /** Which characters it takes; anything else typed or pasted is dropped. */
  kind?: PasscodeKind;
  /** large (44) for a screen about the code, regular (32) in a form. */
  size?: PasscodeSize;
  /** Characters per group. Six and eight split in half on their own; 0 keeps one row. */
  split?: number;
  /** The host owns the request and its result; see useWaiting. */
  state?: WaitingState;
  /** Said when the state changes; put the reason for a refusal in the form field's error. */
  waitingLabel?: string;
  doneLabel?: string;
  errorLabel?: string;
  /** The value will not be accepted: the invalid ring, and aria-invalid on the inputs. */
  invalid?: boolean;
  /** The accessible name of each socket after the first, which takes the field's label. */
  characterLabel?: (index: number, length: number) => string;
  className?: string;
}

/** No code is longer. A count past it is a mistake, and drawing it would stop the page. */
const MOST_KEYS = 32;
const halves = (length: number) => (length === 6 || length === 8 ? length / 2 : 0);

/** A short code: the one you were sent, or a PIN. */
export function PasscodeField({
  length: asked = 6, value, defaultValue = '', onValueChange, onValueComplete, kind = 'numeric', size = 'large', split: group,
  state, waitingLabel = 'Checking the code', doneLabel = 'Code accepted', errorLabel = 'Code not accepted', invalid,
  characterLabel = (index, of) => `Character ${index + 1} of ${of}`,
  mask, disabled, readOnly, normalizeValue, autoSubmit = false, className,
  'aria-label': label, 'aria-labelledby': labelledBy, ...props
}: PasscodeFieldProps) {
  const length = within(whole(asked, 6), 1, MOST_KEYS);
  const split = whole(group, halves(length));
  const root = React.useRef<HTMLDivElement>(null);
  const labelId = React.useId();
  const [own, setOwn] = React.useState(textOf(defaultValue));
  const code = textOf(value ?? own);
  const { phase } = useWaiting(state ?? 'idle', root);

  // A pasted (or set) code lands a beat apart, counted from the first new key; one typed key lands at once.
  const [landed, setLanded] = React.useState({ code, from: code.length, count: 0 });
  if (landed.code !== code) {
    let from = 0;
    while (from < code.length && code[from] === landed.code[from]) from++;
    setLanded({ code, from: Math.max(from, landed.code.length), count: code.length - landed.code.length });
  }

  // The refused look holds until the code changes.
  const [refusedCode, setRefusedCode] = React.useState<string | null>(null);
  const refused = phase === 'error' && refusedCode === code;
  /** A refused code was edited or is being retyped, so filling the last socket sends it again. */
  const retry = React.useRef(false);
  /** Where the focus goes once the code is this one; dropped if the host sets another. */
  const focusNext = React.useRef<{ index: number; code: string } | null>(null);

  const inputs = () => root.current?.querySelectorAll<HTMLInputElement>('.mu-passcode-input');
  const latest = React.useRef({ code });
  latest.current = { code };

  React.useEffect(() => {
    if (phase !== 'error') { setRefusedCode(null); return; }
    setRefusedCode(latest.current.code);
    retry.current = true;
    root.current?.querySelectorAll('.mu-passcode-key[data-seated]').forEach((key) => refuse(key));
    haptic('refusal');
    if (root.current?.contains(document.activeElement)) inputs()?.[0]?.focus();
  }, [phase]);

  React.useEffect(() => {
    const next = focusNext.current;
    focusNext.current = null;
    if (next?.code === code) inputs()?.[next.index]?.focus();
    // The host may have refused the change: then there is nothing to send.
    const due = sending.current;
    sending.current = null;
    if (due !== null && due === code) sendRef.current(due);
  }, [code]);
  const sendRef = React.useRef<(code: string) => void>(() => {});

  const clean = (text: string) => {
    const kept = text.replace(REJECTS[kind], '');
    return (normalizeValue ? normalizeValue(kept).replace(REJECTS[kind], '') : kept).slice(0, length);
  };
  const change = (next: string) => {
    if (next === code) return;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  /** A code to send once the page holds it: a form submitted any sooner would carry the old one. */
  const sending = React.useRef<string | null>(null);
  const complete = (next: string) => {
    if (next !== latest.current.code) { sending.current = next; return; }
    sending.current = null;
    retry.current = false;
    onValueComplete?.(next);
    if (autoSubmit) inputs()?.[0]?.form?.requestSubmit();
  };
  sendRef.current = complete;
  const startOver = (first: string) => {
    focusNext.current = { index: Math.min(1, length - 1), code: first };
    change(first);
  };

  const locked = readOnly || state === 'waiting' || state === 'done';
  const latched = phase === 'done';
  const gaps = split > 0 ? Math.ceil(length / split) - 1 : 0;
  // With one gap the result is told there; with none or several, after the last socket.
  const markAtEnd = state !== undefined && gaps !== 1;
  const shown = state === undefined ? 'idle' : phase;

  return (
    // A code reads left to right in every script, so its arrows do too.
    <DirectionProvider direction="ltr">
      <BaseOTPField.Root
        key={length} // a code of another length is another field
        {...props}
        ref={root}
        dir="ltr"
        length={length}
        value={code}
        validationType={kind}
        normalizeValue={normalizeValue}
        mask={mask}
        disabled={disabled}
        readOnly={locked}
        aria-label={label}
        aria-labelledby={labelledBy}
        aria-busy={state === 'waiting' || undefined}
        data-size={size}
        data-state={state === undefined ? undefined : phase}
        className={className ? `${ROOT} ${className}` : ROOT}
        onValueChange={(next, details) => {
          let at = 0;
          while (at < length && next[at] === code[at]) at++;
          const typed = details.reason === 'input-change' && next.length === length && code.length === length;
          if (refused && typed && at === 0) { startOver(next[0]); return; }
          change(next);
          if (retry.current && typed && at === length - 1) complete(next);
        }}
        onValueComplete={(next) => complete(next)}
      >
        {label != null && <span id={labelId} hidden>{label}</span>}
        {Array.from({ length }).flatMap((_, index) => {
          const beat = landed.count > 1 && index >= landed.from ? index - landed.from : 0;
          const starts = split > 0 && index > 0 && index % split === 0;
          return [
            starts && <Mark key={`gap-${index}`} size={size} phase={gaps === 1 ? shown : 'idle'} dash />,
            <Socket key={index} size={size} char={code[index] ?? ''} mask={mask} beat={beat} latch={index} latched={latched} invalid={invalid || refused}>
              <BaseOTPField.Input
                className={INPUT[size]}
                aria-label={index === 0 ? undefined : characterLabel(index, length)}
                aria-labelledby={index === 0 ? labelledBy ?? (label != null ? labelId : undefined) : undefined}
                aria-invalid={invalid || refused || undefined}
                onKeyDown={(event) => {
                  if (locked || event.currentTarget.disabled || event.nativeEvent.isComposing || event.keyCode === 229 || event.altKey || event.ctrlKey || event.metaKey) return;
                  const full = code.length === length;
                  if (event.key === 'Enter') {
                    if (full && retry.current) { event.preventDefault(); complete(code); }
                    return;
                  }
                  const char = event.key.length === 1 ? clean(event.key) : '';
                  if (!char || !full) return;
                  if (refused && index === 0) { event.preventBaseUIHandler(); event.preventDefault(); startOver(char); }
                  else if (retry.current && index === length - 1 && char === code[index]) { event.preventDefault(); complete(code); }
                }}
                onPaste={(event) => {
                  // A whole code fills from the first socket, wherever the caret is.
                  const pasted = clean(event.clipboardData.getData('text/plain'));
                  if (locked || event.currentTarget.disabled || index === 0 || pasted.length < length) return;
                  event.preventBaseUIHandler();
                  event.preventDefault();
                  focusNext.current = { index: length - 1, code: pasted };
                  change(pasted);
                  complete(pasted);
                }}
              />
            </Socket>,
          ];
        })}
        {markAtEnd && <Mark size={size} phase={shown} dash={false} />}
        {state !== undefined && (
          <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {state === 'waiting' ? waitingLabel : state === 'done' ? doneLabel : state === 'error' ? errorLabel : ''}
          </span>
        )}
      </BaseOTPField.Root>
    </DirectionProvider>
  );
}

/** One position: the socket, the key seated in it, and the input over both. */
function Socket({ size, char, mask, beat, latch, latched, invalid, children }: {
  size: PasscodeSize; char: string; mask?: boolean; beat: number; latch: number; latched: boolean; invalid?: boolean; children: React.ReactNode;
}) {
  // The key keeps its last character while it lifts out; a new arrival is a new key, not a turn of the old one.
  const [key, setKey] = React.useState({ char, face: char, arrival: 0 });
  if (key.char !== char) setKey({ char, face: char || key.face, arrival: key.char === '' ? key.arrival + 1 : key.arrival });
  return (
    <span className={`mu-passcode-socket ${SOCKET[size]}`} data-invalid={invalid ? '' : undefined}>
      <span
        aria-hidden
        className={KEY[size]}
        data-seated={char ? '' : undefined}
        data-latched={char && latched ? '' : undefined}
        style={{ '--mu-passcode-beat': beat, '--mu-passcode-latch': latch, '--mu-motion-nest': `var(--mu-r-passcode-field-${size}-seat)` } as React.CSSProperties}
      >
        <span className="passcode-over recipe-button-pressed" />
        <span className="passcode-over recipe-button-compact passcode-raise" />
        <span className={FACE[size]}>{mask ? <span className={PIP[size]} /> : <SwapText key={key.arrival} value={key.face} />}</span>
      </span>
      {children}
    </span>
  );
}

/** The dash between the halves, which also carries the result: arc while waiting, then the tick. */
function Mark({ size, phase, dash }: { size: PasscodeSize; phase: WaitingState; dash: boolean }) {
  return (
    <span aria-hidden className={`${MARK[size]} ${phase === 'done' ? 'text-green-deep' : 'text-ink3'}`} data-phase={phase}>
      <TickGlyph className={GLYPH[size]} mark={phase === 'done' ? 'tick' : dash && phase !== 'waiting' ? 'dash' : null} />
      {phase === 'waiting' && <Arc />}
    </span>
  );
}

function Arc() {
  const [ref, awake] = useAwake();
  return <span ref={ref} className="absolute inset-0 m-auto size-spinner-small spinner-arc" style={{ animationPlayState: awake ? 'running' : 'paused' }} />;
}
