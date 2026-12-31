'use client';

import * as React from 'react';
import { Icon } from '../../icons/Icon';
import { Chip } from '../../components/chip/chip';
import { Label } from '../../components/label/label';
import { IconButton } from '../../components/icon-button/icon-button';
import { NO_VALUE, textOf, within } from '../../text/values';

/* ─────────────────────────────────────────────────────────
 * SUGGESTION CHIP (the reference design's .sugg): a composition
 *   Chip(suggestion) › Chip.Text (the question) + Label(small, the confidence) + Chip.Actions › IconButton(mini) ✓ ×
 *
 *   arrives   on settle, from 3 above and .96 (a footprint, no overshoot)
 *   rest      at .62: the person decides, the chip does not shout
 *   host      the block is hovered, or the chip has focus: 1, on settle
 *   ✓         accept: the host applies it (finishing the block first), undoable
 *   ×         dismiss: stored as a correction, never asked twice
 * At most one chip per block, and only for cues that change behaviour
 * (task, measurement, date, region). Never for a kind or a glyph.
 * ───────────────────────────────────────────────────────── */

/* Faint until its block (the host, .mu-icon-trigger) is hovered or it holds focus; it arrives on settle
 * from 3 above and .96. Layout from the suggestion group. */
const CHIP = 'mu-suggestion opacity-suggestion-rest-opacity transition-opacity ease-settle duration-settle animate-suggestion-in [@media(hover:hover)_and_(pointer:fine)]:in-[.mu-icon-trigger:hover]:opacity-100 pointer-hover:opacity-100 focus-within:opacity-100 data-host-hover:opacity-100';
const CONF = 'mu-suggestion-conf flex-none ms-suggestion-conf-margin-start me-suggestion-conf-margin-end';

export interface SuggestionChipProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The question, as a person would ask it: "Task?", "Date friday?", "Track as sleep?", "Move to Done?". */
  label: string;
  /** The recognizer's confidence, 0–1, shown as an engraving (hidden confidence is a bug). */
  confidence: number;
  onAccept: () => void;
  onDismiss: () => void;
  /** Force the hovered-host brightness (the host usually drives it through .mu-icon-trigger:hover). */
  hostHovered?: boolean;
}

/** One question the recognizer asks at middle confidence, beside its block. */
export const SuggestionChip = React.forwardRef<HTMLSpanElement, SuggestionChipProps>(function SuggestionChip(
  { label, confidence, onAccept, onDismiss, hostHovered, className, ...props },
  ref,
) {
  // A share from 0 to 1; a recognizer that gave no number shows a dash, never a made-up certainty.
  const known = Number.isFinite(confidence);
  const conf = known ? within(confidence, 0, 1).toFixed(2) : NO_VALUE;
  return (
    <Chip.Root
      ref={ref}
      variant="suggestion"
      role="group"
      aria-label={`Suggestion: ${textOf(label)} Confidence ${known ? conf : 'unknown'}`}
      data-host-hover={hostHovered ? '' : undefined}
      className={className ? `${CHIP} ${className}` : CHIP}
      {...props}
    >
      <Chip.Text>{label}</Chip.Text>
      <Label variant="small" aria-hidden className={CONF}>{conf}</Label>
      <Chip.Actions>
        <IconButton variant="mini" accept label="Accept" icon={<Icon name="check" size={14} />} onClick={onAccept} />
        <IconButton variant="mini" label="Dismiss" icon={<Icon name="close" size={14} />} onClick={onDismiss} />
      </Chip.Actions>
    </Chip.Root>
  );
});
