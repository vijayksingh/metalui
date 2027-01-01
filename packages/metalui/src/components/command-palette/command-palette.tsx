'use client';

import * as React from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Combobox } from '@base-ui/react/combobox';
import { Kbd } from '../kbd/kbd';
import { listed, textOf, uniqueKeys } from '../../text/values';
import { oneLine } from '../../text/words';

/* ─────────────────────────────────────────────────────────
 * COMMAND PALETTE (the reference's openPalette)
 * Base UI Dialog around an inline Combobox (the list is always open inside the plate).
 *   open      rises one nest (y −6, scale .985) on the chrome spring over a page scrim at .25;
 *             focus lands in the field with the query already there (initial query)
 *   type      the list refilters at once; the first row is selected again (demo: idx = 0)
 *   ↑ ↓       move the selection; hover moves it too (demo: mousemove sets idx)
 *   ↩         runs the selected row and closes; ⇧↩ runs it pinned (a lens kept as a region)
 *   ⎋ / click outside   close at once, nothing runs
 *   selected  a raised cap with a 2.5 green-deep bar; instant (the list is scanned, not watched)
 * ───────────────────────────────────────────────────────── */

/* Every value is the palette group. The plate rises one nest from its trigger on the chrome spring over
 * a page scrim, and closes on release. */
const SCRIM = 'mu-palette-scrim fixed inset-0 palette-scrim surface-scrim';
const POPUP = 'mu-palette fixed palette-at p-palette-pad rounded-card outline-none material-frost-plate palette-motion data-starting-style:palette-away data-ending-style:palette-gone';
/* The field: a 44 well in the content role, caret green-deep. */
const FIELD = 'mu-palette-field flex items-center gap-palette-field-gap h-palette-field-height ps-palette-field-pad-start pe-palette-field-pad-end rounded-palette-field-radius material-well cursor-text';
const FIELD_GLYPH = 'mu-palette-field-glyph inline-grid flex-none text-ink3 [&>svg]:size-palette-field-glyph';
const INPUT = 'mu-palette-input text-entry flex-1 min-w-0 p-0 border-0 outline-none bg-transparent text-ink caret-green-deep placeholder:text-ink2 type-content';
/* The list: sections of 36 rows; scrolls past 52 % of the window. The selected row's bar sits 2 outside
 * the row: room for it inside the scroll clip. */
const LIST = 'mu-palette-list palette-list-max overflow-auto overscroll-contain mx-palette-bar-left pt-palette-list-pad-top px-palette-bar-outset pb-palette-list-pad-bottom scroll-py-palette-list-pad-top scroll-px-0 outline-none empty:hidden';
const ENG = 'mu-palette-eng palette-eng';
const SEC = 'mu-palette-sec flex justify-between wrap-anywhere pt-palette-sec-pad-top px-palette-row-pad pb-palette-sec-pad-bottom type-label';
/* Selected: a raised cap with a green-deep bar at the left. Instant: the list is scanned, not watched. */
const ROW = 'mu-palette-row group/prow relative flex items-center gap-palette-row-gap h-palette-row-height px-palette-row-pad rounded-row text-ink cursor-pointer outline-none select-none type-ui data-highlighted:palette-row-on data-highlighted:before:palette-row-bar data-danger:text-danger data-disabled:opacity-40 data-disabled:cursor-default';
const ROW_GLYPH = 'mu-palette-row-glyph inline-grid flex-none text-ink2 group-data-danger/prow:text-danger [&>svg]:size-palette-row-glyph';
const ROW_TEXT = 'mu-palette-row-text min-w-0 overflow-clip text-ellipsis whitespace-nowrap';
const ROW_HINT = 'mu-palette-row-hint flex max-w-1/2 shrink-0 items-center overflow-x-clip gap-palette-hint-gap ms-auto';
const HINT_TEXT = 'mu-palette-eng palette-eng type-label min-w-0 overflow-x-clip text-ellipsis whitespace-nowrap';
const MARK = 'mu-palette-mark palette-mark';
const EMPTY = 'mu-palette-empty type-ui not-empty:py-palette-empty-pad-y not-empty:px-palette-row-pad not-empty:text-ink3';
/* The footer: keys above an engraved rule. */
const FOOT = 'mu-palette-foot flex items-center gap-palette-foot-gap mt-palette-foot-margin-top pt-palette-foot-pad-top px-palette-row-pad pb-palette-foot-pad-bottom palette-foot-rule type-label';
const FOOT_KEYS = 'flex flex-none items-center gap-palette-foot-key-gap';
const STATUS = 'mu-palette-status palette-eng flex min-w-0 items-center overflow-x-clip gap-palette-foot-key-gap ms-auto';

/** The palette's part classes, for stills of it outside its dialog (docs, previews). */
export const paletteParts = { POPUP, FIELD, FIELD_GLYPH, INPUT, LIST, ENG, SEC, ROW, ROW_GLYPH, ROW_TEXT, ROW_HINT, MARK, FOOT, FOOT_KEYS } as const;

export interface CommandPaletteItem {
  /** Unique within the palette. */
  id: string;
  /** What the row says. Matches of the query are marked in it. */
  label: string;
  /** The section heading this row sits under: LENS, LENSES, BLOCKS, ACTIONS. Rows of one name form one section, placed where the name first appears. */
  section: string;
  /** The 14 glyph at the left, e.g. <LensIcon size={14} />. */
  icon?: React.ReactNode;
  /** The right side: a keycap (<Kbd>⌘Z</Kbd>) or a readout ("8:52", "RULES"). A string renders as an engraving. */
  hint?: React.ReactNode;
  /** More words the filter matches but the row does not show. */
  keywords?: string[];
  /** A destructive action: the row is red. */
  danger?: boolean;
}

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The rows. By default the palette filters them by the query; pass `filter={false}` when the host filters. */
  items: CommandPaletteItem[];
  /** Runs a row. `pin` is true for ⇧↩. The palette closes first. */
  onRun: (item: CommandPaletteItem, options: { pin: boolean }) => void;
  /** The query, controlled. The host usually listens to add rows that depend on it (“See “q””). */
  query?: string;
  onQueryChange?: (query: string) => void;
  /** The query the palette opens with (uncontrolled). */
  defaultQuery?: string;
  /** false: show `items` as given (the host filtered them). */
  filter?: boolean;
  placeholder?: string;
  /** The 15 search glyph in the field. */
  icon?: React.ReactNode;
  /** Right of the footer keys: where answers come from, e.g. "NATURAL LANGUAGE". */
  status?: string;
  /** Whether ⇧↩ pins (shows in the footer). */
  pinnable?: boolean;
  /** What the list says when nothing matches. */
  empty?: React.ReactNode;
  'aria-label'?: string;
  /** A class on the palette: set this palette's --mu-palette-* variables there, and only this palette changes. */
  className?: string;
}

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The label with each query word marked: weight 650, a 1.5 green underline. */
function Marked({ text, query }: { text: string; query: string }) {
  const words = query.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return <>{text}</>;
  const parts = text.split(new RegExp(`(${words.map(escape).join('|')})`, 'gi'));
  return <>{parts.map((p, i) => (i % 2 ? <mark key={i} className={MARK}>{p}</mark> : p))}</>;
}

function matches(item: CommandPaletteItem, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = [item.label, ...listed(item.keywords)].join(' ').toLowerCase();
  return q.split(/\s+/).every((w) => hay.includes(w));
}

/** ⌘K: lenses and actions. One field, sections of rows, a footer of keys. */
export function CommandPalette({
  open,
  onOpenChange,
  items: given,
  onRun,
  query: queryProp,
  onQueryChange,
  defaultQuery = '',
  filter = true,
  placeholder = 'Try “open tasks about the poster”',
  icon,
  status,
  pinnable = true,
  empty = 'Nothing matches',
  'aria-label': ariaLabel = 'Search',
  className,
}: CommandPaletteProps) {
  const [own, setOwn] = React.useState(defaultQuery);
  const query = textOf(queryProp ?? own);
  const setQuery = (q: string) => {
    if (queryProp === undefined) setOwn(q);
    onQueryChange?.(q);
  };
  React.useEffect(() => {
    if (open && queryProp === undefined) setOwn(defaultQuery);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const items = listed(given);
  const keys = React.useMemo(() => { const ids = uniqueKeys(items, (it) => it.id); return new Map(items.map((it, i) => [it, ids[i]])); }, [items]);
  const shown = React.useMemo(() => (filter ? items.filter((it) => matches(it, query)) : items), [items, query, filter]);
  // One section per name, in the order names first appear; `index` is this display order, which the
  // highlight and ↩ follow. Rows given under one name at two places join one section (two groups with
  // one key drew rows under the wrong heading after filtering).
  const sections = React.useMemo(() => {
    const out: { name: string; rows: { item: CommandPaletteItem; index: number }[] }[] = [];
    const byName = new Map<string, { item: CommandPaletteItem; index: number }[]>();
    for (const item of shown) {
      let rows = byName.get(item.section);
      if (!rows) { rows = []; byName.set(item.section, rows); out.push({ name: item.section, rows }); }
      rows.push({ item, index: 0 });
    }
    let index = 0;
    for (const sec of out) for (const row of sec.rows) row.index = index++;
    return out;
  }, [shown]);
  const ordered = React.useMemo(() => sections.flatMap((sec) => sec.rows.map((r) => r.item)), [sections]);

  const highlighted = React.useRef<CommandPaletteItem | undefined>(undefined);
  const run = (item: CommandPaletteItem | undefined, pin: boolean) => {
    if (!item) return;
    onOpenChange(false);
    onRun(item, { pin });
  };

  return (
    <Dialog.Root open={open} onOpenChange={(o) => onOpenChange(o)}>
      <Dialog.Portal>
        <Dialog.Backdrop className={SCRIM} />
        <Dialog.Popup aria-label={ariaLabel} className={className ? `${POPUP} ${className}` : POPUP}>
          <Combobox.Root
            inline
            open
            items={ordered}
            filteredItems={ordered}
            itemToStringLabel={(it: CommandPaletteItem) => it.label}
            isItemEqualToValue={(a: CommandPaletteItem, b: CommandPaletteItem) => a.id === b.id}
            highlightItemOnHover
            // The first row is selected from the moment the palette opens, and the selection stays when
            // the pointer leaves (the demo's idx). Root's types narrow these; it forwards them unchanged.
            {...({ autoHighlight: 'always', keepHighlight: true } as object)}
            inputValue={query}
            onInputValueChange={(v) => setQuery(v)}
            value={null}
            onValueChange={(v) => run(v ?? undefined, false)}
            onItemHighlighted={(v) => { highlighted.current = v; }}
          >
            <label className={FIELD}>
              {icon && <span aria-hidden className={FIELD_GLYPH}>{icon}</span>}
              <Combobox.Input
                className={INPUT}
                placeholder={placeholder}
                autoComplete="off"
                spellCheck={false}
                aria-label={ariaLabel}
                onKeyDown={(e) => {
                  // Tab and ⇧Tab step through the rows too, as in Spotlight. The field keeps the keyboard.
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    e.currentTarget.dispatchEvent(new KeyboardEvent('keydown', { key: e.shiftKey ? 'ArrowUp' : 'ArrowDown', bubbles: true, cancelable: true }));
                    return;
                  }
                  // ⇧↩ runs pinned; Base UI handles plain ↩ through onValueChange.
                  if (e.key === 'Enter' && e.shiftKey && pinnable) {
                    e.preventDefault();
                    e.stopPropagation();
                    run(highlighted.current ?? ordered[0], true);
                  }
                }}
              />
              <Kbd size="small" label="Escape closes">⎋</Kbd>
            </label>
            <Combobox.List className={LIST}>
              {sections.map((sec) => (
                <Combobox.Group key={sec.name} className="mu-palette-group">
                  <Combobox.GroupLabel className={SEC}>
                    <span className={ENG}>{sec.name}</span>
                    <span className={ENG} aria-hidden>{sec.rows.length}</span>
                  </Combobox.GroupLabel>
                  {sec.rows.map(({ item, index }) => (
                    <Combobox.Item key={keys.get(item)} value={item} index={index} className={`${ROW} mu-icon-trigger`} data-danger={item.danger ? '' : undefined}>
                      {item.icon && <span aria-hidden className={ROW_GLYPH}>{item.icon}</span>}
                      <span className={ROW_TEXT}><Marked text={textOf(item.label)} query={query} /></span>
                      {item.hint != null && (
                        <span className={ROW_HINT}>
                          {typeof item.hint === 'string' ? <span className={HINT_TEXT}>{item.hint}</span> : item.hint}
                        </span>
                      )}
                    </Combobox.Item>
                  ))}
                </Combobox.Group>
              ))}
            </Combobox.List>
            <Combobox.Empty className={EMPTY}>{empty}</Combobox.Empty>
            <div className={FOOT} aria-hidden>
              <span className={FOOT_KEYS}><Kbd size="small">↑</Kbd><Kbd size="small">↓</Kbd><span className={ENG}>MOVE</span></span>
              <span className={FOOT_KEYS}><Kbd size="small">↩</Kbd><span className={ENG}>OPEN</span></span>
              {pinnable && <span className={FOOT_KEYS}><Kbd size="small">⇧↩</Kbd><span className={ENG}>PIN</span></span>}
              {status && <span className={STATUS}>{oneLine(status)}</span>}
            </div>
          </Combobox.Root>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
