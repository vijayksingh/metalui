'use client';

import * as React from 'react';
import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { Icon } from '../../icons/Icon';
import { cssMs } from '../../motion/duration';
import { haptic } from '../../motion/haptic';
import { useIsoLayoutEffect } from '../../motion/layout-effect';
import { motionReduced } from '../../motion/reduced';
import { refuse } from '../../motion/refuse';
import { ComboboxFit, ComboboxRows } from '../combobox/combobox';
import { menuParts } from '../menu/menu';
import { usePortalScope } from '../../theme/portal-colorway';
import { listed, textOf } from '../../text/values';
import { ReadsAs } from '../../theme/reading';

/* ─────────────────────────────────────────────────────────
 * TAG FIELD, several short values in one field, on Base UI Combobox (multiple)
 *
 *   add       ↩ takes the highlighted suggestion; a comma takes exactly what was typed. The word
 *             stays where it was typed; its key drops one grid step and seats under it (part spring)
 *   paste     "a, b, c" becomes three tags
 *   remove    the × on a tag, or ⌫ twice at the start of the line: the first press picks up the last
 *             tag (its ring shows), the second takes it away. It lifts out on the release spring
 *             while the tags after it glide into its place on the settle spring
 *   again     a tag that is already there rattles (refusal spring) and isn't added twice
 *   full      with `max` reached, the last tag rattles and the word stays to be edited
 *   grow      the well grows by a row, or gives one back, on the settle spring (the textarea's growth)
 *   leave     what was typed and not yet added becomes a tag, so a form never loses it
 *   suggest   the menu's plate and gliding highlight; a new word is offered as "Add …"
 * Reduce Motion: keys fade in place; nothing travels or rattles; the well changes size at once.
 * ───────────────────────────────────────────────────────── */

const WELL = 'mu-tag-field relative block box-border min-w-combobox-min-width overflow-clip cursor-text recipe-well-field focus-within:focus-ring-flush has-[.mu-tag:focus-visible]:outline-none data-disabled:opacity-field-state-disabled data-disabled:cursor-default data-invalid:invalid-ring transition-textarea-grow reduced-motion:transition-none';
const SIZE = {
  regular: 'rounded-field-regular-radius',
  compact: 'rounded-field-compact-radius',
};
const ROWS = {
  regular: 'mu-tag-field-rows flex flex-wrap items-center box-border gap-tag-field-gap p-tag-field-regular-pad min-h-tag-field-regular-min-height',
  compact: 'mu-tag-field-rows flex flex-wrap items-center box-border gap-tag-field-gap p-tag-field-compact-pad min-h-tag-field-compact-min-height',
};
const TAG = {
  regular: 'mu-tag relative inline-flex items-center box-border min-w-0 max-w-full h-tag-field-regular-tag-height ps-tag-field-regular-tag-pad rounded-tag-field-regular-tag-radius',
  compact: 'mu-tag relative inline-flex items-center box-border min-w-0 max-w-full h-tag-field-compact-tag-height ps-tag-field-compact-tag-pad rounded-tag-field-compact-tag-radius',
};
const TAG_STATE = 'outline-none select-none cursor-default type-ui text-ink focus-visible:focus-ring-flush';
const KEY = 'mu-tag-key tag-field-key recipe-button-compact';
const REMOVE = 'mu-tag-remove tag-field-remove-enter relative after:absolute after:-inset-px grid place-items-center flex-none self-stretch w-tag-field-remove-width p-0 border-0 bg-transparent text-ink3 pointer-hover:text-ink cursor-pointer outline-none tap-highlight-none';
const INPUT = {
  regular: 'mu-tag-input text-entry flex-1 min-w-tag-field-input-min h-tag-field-regular-tag-height ps-tag-field-regular-tag-pad',
  compact: 'mu-tag-input text-entry flex-1 min-w-tag-field-input-min h-tag-field-compact-tag-height ps-tag-field-compact-tag-pad',
};
const INPUT_TEXT = 'p-0 border-0 outline-none bg-transparent type-ui text-field-field-ink caret-field-field-caret placeholder:text-field-field-hint disabled:cursor-default';
const LIST = 'mu-tag-field-list outline-none';
const EMPTY = 'mu-tag-field-empty px-menu-row-pad py-menu-heading-pad-bottom type-ui text-ink3 empty:hidden';

/** A comma in any script, a tab or a line break ends a word. */
const SEPARATORS = /[,，、،\n\t]/;
const GLIDE = 'mu-tag-glide';

/** The words the field says or shows; replace them for another language. */
export interface TagFieldLabels {
  /** The remove button's name. */
  remove: (tag: string) => string;
  /** The row that adds a new word. */
  add: (tag: string) => string;
  added: (tags: string[]) => string;
  removed: (tag: string) => string;
  already: (tag: string) => string;
  full: (max: number) => string;
  /** Read with the input once there are tags. */
  hint: string;
}

const defaultLabels: TagFieldLabels = {
  remove: (tag) => `Remove ${tag}`,
  add: (tag) => `Add “${tag}”`,
  added: (tags) => `Added ${tags.join(', ')}`,
  removed: (tag) => `Removed ${tag}`,
  already: (tag) => `${tag} is already added`,
  full: (max) => `No more than ${max}`,
  hint: 'Press Left Arrow to reach the tags, and Backspace to remove one',
};

export interface TagFieldProps {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Offered in a menu as you type. Without them the field takes free text and opens no menu. */
  suggestions?: string[];
  /** Whether a word outside the suggestions may be added (the default). */
  creatable?: boolean;
  /** Tidy a new word before it is added (lowercase it, drop a leading #), or return null to refuse it. */
  normalize?: (text: string) => string | null;
  /** The most tags it holds. */
  max?: number;
  placeholder?: string;
  /** The form field's sizes: regular (32 for one row, the default) or compact (28). */
  size?: 'regular' | 'compact';
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** The form field's name; each tag is submitted under it. */
  name?: string;
  /** Names the field when there is no visible label. */
  'aria-label'?: string;
  /** Said in the menu when nothing matches and new words aren't taken. */
  emptyText?: string;
  labels?: Partial<TagFieldLabels>;
  className?: string;
}

type Spot = { el: HTMLElement; x: number; y: number };

const same = (a: string, b: string) => textOf(a).toLocaleLowerCase() === textOf(b).toLocaleLowerCase();
const tidy = (text: string) => text.trim().replace(/\s+/g, ' ');

/** Several short values in one field. */
export function TagField({
  value, defaultValue = [], onValueChange, suggestions, creatable = true, normalize, max, placeholder, size = 'regular',
  invalid, disabled, readOnly, required, name, emptyText = 'No matches', labels, className, 'aria-label': label,
}: TagFieldProps) {
  const say = { ...defaultLabels, ...labels };
  const [own, setOwn] = React.useState(defaultValue);
  // A repeat in the host's list is the same tag.
  const tags = React.useMemo(() => [...new Set(listed(value ?? own).filter((tag) => textOf(tag) !== ''))], [value, own]);
  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [said, setSaid] = React.useState('');
  const highlighted = React.useRef(false);
  const shut = React.useRef(false);
  const input = React.useRef<HTMLInputElement>(null);
  const [anchor, setAnchor] = React.useState<HTMLDivElement | null>(null);
  const scope = usePortalScope(anchor);
  const { contains, startsWith } = BaseCombobox.useFilter({ sensitivity: 'base' });

  /* ── where each tag is ───────────────────────────────── */
  const rows = React.useRef<HTMLDivElement>(null);
  const lifted = React.useRef<HTMLSpanElement>(null);
  const nodes = React.useRef(new Map<string, HTMLElement>());
  const spots = React.useRef(new Map<string, Spot>());
  /** Tags that were here before: only a tag added since then drops in. */
  const settled = React.useRef(new Set(tags));
  const [height, setHeight] = React.useState<number>();

  /** Where each tag is on screen now, a glide in progress included. */
  const remember = () => {
    spots.current = new Map([...nodes.current].map(([tag, el]) => {
      const drift = new DOMMatrixReadOnly(getComputedStyle(el).transform);
      return [tag, { el, x: el.offsetLeft + drift.m41, y: el.offsetTop + drift.m42 }];
    }));
  };

  useIsoLayoutEffect(() => {
    const box = rows.current;
    if (!box) return;
    const still = motionReduced(box);
    const css = getComputedStyle(box);
    const ease = (spring: string) => ({ duration: cssMs(`--mu-spring-${spring}-d`, 0, box), easing: css.getPropertyValue(`--mu-spring-${spring}`).trim() || 'ease-out' });
    spots.current.forEach((was, tag) => {
      const el = nodes.current.get(tag);
      if (!el) {
        settled.current.delete(tag);
        if (still || !lifted.current) return;
        // The tag has left the field; a picture of it lifts out.
        const ghost = was.el.cloneNode(true) as HTMLElement;
        ghost.removeAttribute('data-new');
        Object.assign(ghost.style, { position: 'absolute', left: `${was.x}px`, top: `${was.y}px` });
        lifted.current.append(ghost);
        const lift = parseFloat(css.getPropertyValue('--mu-motion-step')) || 0;
        const leave = ghost.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-lift}px)` }], { duration: cssMs('--mu-motion-vanish', 100, box), easing: 'ease-out', fill: 'forwards' });
        leave.finished.then(() => ghost.remove(), () => ghost.remove());
        return;
      }
      el.getAnimations().filter((a) => a.id === GLIDE).forEach((a) => a.cancel());
      const dx = was.x - el.offsetLeft, dy = was.y - el.offsetTop;
      if (still || (!dx && !dy)) return;
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { ...ease('settle'), id: GLIDE });
    });
    remember();
  }, [tags]);

  // The well is as tall as its rows, and follows them.
  useIsoLayoutEffect(() => {
    const box = rows.current;
    if (!box) return;
    const measure = () => setHeight(box.offsetHeight);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  // Said once the host has taken the change, not when it was asked for.
  const spoken = React.useRef('');
  React.useEffect(() => { if (spoken.current) setSaid(spoken.current); spoken.current = ''; }, [tags]);

  /* ── adding and taking away ──────────────────────────── */
  const change = (next: string[]) => {
    remember();
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const rattle = (tag: string | undefined) => {
    refuse(tag === undefined ? null : nodes.current.get(tag) ?? null);
    haptic('refusal');
  };
  const clean = (text: string) => {
    const word = tidy(text);
    return word === '' ? null : normalize ? normalize(word) : word;
  };

  /** Add words in order. Returns the ones it would not take, for the person to edit. */
  const add = (words: string[]): string[] => {
    const next = [...tags];
    const added: string[] = [], kept: string[] = [];
    let note = '';
    for (const word of words) {
      if (tidy(word) === '') continue;
      const made = clean(word);
      const known = listed(suggestions).find((s) => same(s, made ?? tidy(word)));
      const tag = known ?? (creatable ? made : null);
      if (tag === null) { kept.push(word); rattleInput(); continue; }
      const twin = next.find((t) => same(t, tag));
      if (twin !== undefined) { rattle(twin); note = say.already(twin); continue; }
      if (max !== undefined && next.length >= max) { rattle(next[next.length - 1]); note = say.full(max); kept.push(word); continue; }
      next.push(tag);
      added.push(tag);
    }
    if (added.length > 0) { spoken.current = say.added(added); change(next); } else if (note) setSaid(note);
    return kept;
  };
  const rattleInput = () => { refuse(input.current); haptic('refusal'); };

  /* ── the menu ────────────────────────────────────────── */
  const typed = clean(query);
  const free = listed(suggestions).filter((s) => textOf(s) !== '' && !tags.some((t) => same(t, s)));
  const sought = typed ?? tidy(query);
  const matches = free.filter((s) => query === '' || contains(s, sought));
  const exact = typed === null ? undefined : matches.find((s) => same(s, typed));
  // The words that begin with what was typed, then the ones that hold it.
  const [begin, hold] = [true, false].map((first) => matches.filter((s) => s !== exact && startsWith(s, sought) === first));
  const twin = typed === null ? undefined : tags.find((t) => same(t, typed));
  const offerNew = creatable && typed !== null && exact === undefined && twin === undefined;
  // An exact match goes first, so ↩ never takes a longer word than the one typed.
  const shown = [...(exact === undefined ? [] : [exact]), ...begin, ...hold, ...(offerNew ? [typed] : [])];
  const menu = suggestions != null && open && (shown.length > 0 || query !== '');
  // The menu fades out on the rows it was showing, not on the ones the next word will get.
  const [offered, setOffered] = React.useState(shown);
  if (menu && offered.join('\n') !== shown.join('\n')) setOffered(shown);
  const [asNew, setAsNew] = React.useState<string | null>(null);
  if (menu && asNew !== (offerNew ? typed : null)) setAsNew(offerNew ? typed : null);

  return (
    <ReadsAs at={anchor}><BaseCombobox.Root<string, true>
      multiple
      items={offered}
      filteredItems={offered}
      value={tags}
      onValueChange={(next) => {
        const picked = next.find((t) => !tags.includes(t));
        if (picked !== undefined) { if (add([picked]).length === 0) setQuery(''); return; }
        const gone = tags.find((t) => !next.includes(t));
        if (gone !== undefined) spoken.current = say.removed(gone);
        change(next);
      }}
      inputValue={query}
      onInputValueChange={(text, details) => {
        // Base UI empties the text whenever its menu closes. The word in progress is ours to keep or add.
        if (details.reason !== 'input-change') return;
        shut.current = false;
        if (!SEPARATORS.test(text)) { setQuery(text); return; }
        // A word taken by its comma closes the menu: with nothing typed, ↩ must not take a suggestion.
        shut.current = true;
        setOpen(false);
        const words = text.split(SEPARATORS);
        const rest = words.pop() ?? '';
        setQuery([...add(words), rest.trimStart()].filter(Boolean).join(' '));
      }}
      open={menu}
      onOpenChange={(next) => { if (!(next && shut.current)) setOpen(next); }}
      onItemHighlighted={(item) => { highlighted.current = item !== undefined; }}
      autoHighlight
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      name={name}
    >
      <BaseCombobox.InputGroup
        ref={setAnchor}
        {...(invalid ? { 'data-invalid': '' } : null)} // left out, not undefined: a form field sets it too
        data-size={size}
        className={`${WELL} ${SIZE[size]}${className ? ` ${className}` : ''}`}
        style={{ height }}
      >
        <BaseCombobox.Chips ref={rows} className={ROWS[size]} aria-label={label}>
          {tags.map((tag) => (
            <BaseCombobox.Chip
              key={tag}
              ref={(el) => { if (el) nodes.current.set(tag, el); else nodes.current.delete(tag); }}
              className={`${TAG[size]} ${TAG_STATE}`}
              data-new={settled.current.has(tag) ? undefined : ''}
              aria-label={tag}
            >
              <span aria-hidden className={KEY} />
              <span className="mu-tag-label relative truncate">{tag}</span>
              {!readOnly && (
                <BaseCombobox.ChipRemove className={REMOVE} aria-label={say.remove(tag)}>
                  <Icon name="close" className="size-tag-field-remove-glyph" />
                </BaseCombobox.ChipRemove>
              )}
            </BaseCombobox.Chip>
          ))}
          <BaseCombobox.Input
            ref={input}
            className={`${INPUT[size]} ${INPUT_TEXT}`}
            placeholder={tags.length === 0 ? placeholder : undefined}
            aria-label={label}
            aria-invalid={invalid || undefined}
            aria-description={tags.length > 0 && !readOnly ? say.hint : undefined}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || event.keyCode === 229 || disabled || readOnly) return;
              if (event.key === 'Enter' && typed !== null && !(menu && highlighted.current)) {
                event.preventDefault();
                event.preventBaseUIHandler();
                setQuery(add([query]).join(' '));
                setOpen(false);
              } else if (event.key === 'Backspace' && query === '' && tags.length > 0) {
                // The first press picks the last tag up; Base UI's own handler would take it away at once.
                event.preventBaseUIHandler();
                event.preventDefault();
                nodes.current.get(tags[tags.length - 1])?.focus();
              } else if (event.key === 'Escape' && !menu) {
                // Escape gives up the word being typed, never the tags; with none, it is the host's (a dialog's).
                event.preventBaseUIHandler();
                if (query !== '') { event.stopPropagation(); setQuery(''); }
              }
            }}
            onPaste={(event) => {
              const text = event.clipboardData.getData('text/plain');
              if (disabled || readOnly || !SEPARATORS.test(text)) return;
              event.preventDefault();
              setQuery(add((query + text).split(SEPARATORS)).join(' '));
            }}
            onBlur={(event) => {
              // Going to another window isn't leaving the field: the input is still the page's active element.
              if (document.activeElement === event.currentTarget || !creatable || typed === null || readOnly) return;
              setQuery(add([query]).join(' '));
            }}
          />
        </BaseCombobox.Chips>
        <span ref={lifted} aria-hidden className="absolute inset-0 pointer-events-none" />
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{said}</span>
      </BaseCombobox.InputGroup>
      <BaseCombobox.Portal>
        <BaseCombobox.Positioner {...scope} className="mu-menu-positioner z-menu-z" sideOffset={6} collisionPadding={8}>
          <BaseCombobox.Popup className={`${menuParts.PLATE} relative mu-tag-field-pop combobox-pop-width`}>
            <ComboboxFit>
              <BaseCombobox.Empty className={EMPTY}>{twin === undefined ? emptyText : say.already(twin)}</BaseCombobox.Empty>
              <ComboboxRows>
                <BaseCombobox.List className={LIST}>
                  {(item: string) => (
                    <BaseCombobox.Item key={item} value={item} className={menuParts.LIVE_ROW}>
                      <span className={menuParts.LABEL}>{item === asNew ? say.add(item) : item}</span>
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
