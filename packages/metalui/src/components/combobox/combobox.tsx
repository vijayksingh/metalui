'use client';

import * as React from 'react';
import { Icon } from '../../icons/Icon';
import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { menuParts, ListGlide } from '../menu/menu';
import { useIsoLayoutEffect } from '../../motion/layout-effect';
import { usePortalScope } from '../../theme/portal-colorway';
import { listed } from '../../text/values';
import { ReadsAs } from '../../theme/reading';

/* ─────────────────────────────────────────────────────────
 * COMBOBOX, type to find one of many, on Base UI Combobox
 *
 *   rest      a field well with a placeholder
 *   type      the menu's frosted plate opens (fades in on settle); rows filter at once, never
 *             lagging the fingers, while the plate's height settles to the new count on the
 *             settle spring, so it never snaps size
 *   move      ↑ ↓ or the pointer: the one highlight glides row to row (the menu's live list)
 *   choose    ↩ or a click fills the field; the plate fades out on release
 *   clear     a clear mark fades in once a value is chosen; it takes the choice away
 *   nothing   one quiet row: "No matches"
 *   focus     the flush green ring on the well
 *   invalid   the foundation's invalid ring; disabled 40 % (the form field's looks and sizes)
 * Reduce Motion: the height snaps; fades stay.
 * The well is the form field's (sizes, rings, states), the plate and rows the menu recipe; combobox adds the fit.
 * ───────────────────────────────────────────────────────── */

const GROUP = 'mu-combobox relative flex items-center min-w-combobox-min-width box-border recipe-well-field focus-within:focus-ring-flush data-disabled:opacity-field-state-disabled data-invalid:invalid-ring';
const SIZE = {
  regular: 'gap-field-regular-gap h-field-regular-height ps-field-regular-pad-left pe-field-regular-pad-right rounded-field-regular-radius',
  compact: 'gap-field-compact-gap h-field-compact-height ps-field-compact-pad-left pe-field-compact-pad-right rounded-field-compact-radius',
};
const INPUT = 'mu-combobox-input text-entry flex-1 min-w-0 h-full p-0 border-0 outline-none bg-transparent type-ui text-field-field-ink caret-field-field-caret placeholder:text-field-field-hint';
const CLEAR = 'mu-combobox-clear mu-icon-trigger inline-grid place-items-center flex-none size-combobox-clear-size rounded-full border-0 bg-transparent text-ink3 pointer-hover:text-ink cursor-pointer transition-opacity duration-settle ease-settle data-starting-style:opacity-0 data-ending-style:opacity-0 focus-visible:focus-ring';
const POSITIONER = 'mu-menu-positioner z-menu-z';
const POP = `${menuParts.PLATE} relative mu-combobox-pop combobox-pop-width`;
const FIT = 'mu-combobox-fit combobox-fit';
const ROWS = 'mu-combobox-rows relative overflow-y-auto overscroll-contain';
const LIST = 'mu-combobox-list outline-none';
const EMPTY = 'mu-combobox-empty px-menu-row-pad py-menu-heading-pad-bottom type-ui text-ink3 empty:hidden';

function offset() {
  if (typeof window === 'undefined') return 6;
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mu-menu-offset')) || 6;
}

/** As many rows as the recipe asks for before the list scrolls. The count is a number, so it is read here: in CSS it comes as a
 *  length, and a length times a length is nothing at all. */
function tallest() {
  const rows = typeof window === 'undefined' ? 0 : parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mu-r-combobox-self-max-rows'));
  return `calc(${rows || 7} * var(--mu-r-menu-row-height))`;
}

/** The rows, and the highlight that glides over them: inside what scrolls, so it goes along. */
export function ComboboxRows({ children }: { children: React.ReactNode }) {
  const [maxHeight] = React.useState(tallest);
  return <div className={ROWS} style={{ maxHeight }}><ListGlide />{children}</div>;
}

/** The plate's height follows its content on the settle spring. */
export function ComboboxFit({ children }: { children: React.ReactNode }) {
  const inner = React.useRef<HTMLDivElement>(null);
  const [height, setHeight] = React.useState<number>();
  useIsoLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    setHeight(el.offsetHeight);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return <div className={FIT} style={{ height }}><div ref={inner}>{children}</div></div>;
}

export interface ComboboxProps<Item extends string = string> {
  /** Everything that can be found. */
  items: Item[];
  value?: Item | null;
  defaultValue?: Item | null;
  onValueChange?: (value: Item | null) => void;
  placeholder?: string;
  /** Names the field for assistive tech when there is no visible label. */
  'aria-label'?: string;
  disabled?: boolean;
  /** Open and focus a captured inline completion. Omitted for ordinary fields. */
  defaultOpen?: boolean;
  autoFocus?: boolean;
  /** Present a choice with its existing semantic face; the exact item remains the value. */
  renderItem?: (item: Item) => React.ReactNode;
  /** The field's form sizes: regular (32, the default) or compact (28). */
  size?: 'regular' | 'compact';
  /** The value will not be accepted: the invalid ring, and aria-invalid on the input. */
  invalid?: boolean;
  /** Said in the one quiet row when nothing matches. */
  emptyText?: string;
  className?: string;
}

/** Type to find one of many. */
export function Combobox<Item extends string = string>({ items, value, defaultValue, onValueChange, placeholder, disabled, defaultOpen, autoFocus, renderItem, size = 'regular', invalid, emptyText = 'No matches', className, ...aria }: ComboboxProps<Item>) {
  const [anchor, setAnchor] = React.useState<HTMLDivElement | null>(null);
  const scope = usePortalScope(anchor);
  const group = `${GROUP} ${SIZE[size]}`;
  // An item is its own value, so a repeat in the host's list is the same choice.
  const choices = React.useMemo(() => [...new Set(listed(items))], [items]);
  return (
    <ReadsAs at={anchor}><BaseCombobox.Root<Item> items={choices} defaultOpen={defaultOpen} value={value} defaultValue={defaultValue} onValueChange={(v) => onValueChange?.(v as Item | null)} disabled={disabled}>
      <BaseCombobox.InputGroup ref={setAnchor} {...(invalid ? { 'data-invalid': '' } : null)} className={className ? `${group} ${className}` : group}>
        <BaseCombobox.Input autoFocus={autoFocus} className={INPUT} placeholder={placeholder} aria-label={aria['aria-label']} aria-invalid={invalid || undefined} />
        <BaseCombobox.Clear className={CLEAR} aria-label="Clear">
          <Icon name="close" className="size-combobox-clear-glyph" />
        </BaseCombobox.Clear>
      </BaseCombobox.InputGroup>
      <BaseCombobox.Portal>
        <BaseCombobox.Positioner {...scope} className={POSITIONER} sideOffset={offset()} collisionPadding={8}>
          <BaseCombobox.Popup className={POP}>
            <ComboboxFit>
              <BaseCombobox.Empty className={EMPTY}>{emptyText}</BaseCombobox.Empty>
              <ComboboxRows>
                <BaseCombobox.List className={LIST}>
                  {(item: Item) => (
                    <BaseCombobox.Item key={item} value={item} className={menuParts.LIVE_ROW}>
                      <span className={menuParts.LABEL}>{renderItem ? renderItem(item) : item}</span>
                    </BaseCombobox.Item>
                  )}
                </BaseCombobox.List>
              </ComboboxRows>
            </ComboboxFit>
          </BaseCombobox.Popup>
        </BaseCombobox.Positioner>
      </BaseCombobox.Portal>
    </BaseCombobox.Root></ReadsAs>
  );
}
