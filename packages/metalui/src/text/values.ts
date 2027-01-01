/* ─────────────────────────────────────────────────────────
 * VALUES CHECKED BEFORE THEY ARE DRAWN
 *
 * Hosts pass what they have: a total that divided by zero, a date that failed to parse, a language tag from a
 * settings file, a list with a repeat. None of these may stop a page or reach the screen as "NaN".
 * ───────────────────────────────────────────────────────── */

/** What a readout shows when there is no number to show. */
export const NO_VALUE = '–';

/** The number, or `fallback` for NaN, an infinity or anything that isn't a number. */
export const finite = (n: unknown, fallback: number): number => (typeof n === 'number' && Number.isFinite(n) ? n : fallback);

/** The number without the noise arithmetic leaves behind: 560.0000000000003 is 560, and 0.1 + 0.2 is 0.3. */
export const tidy = (n: number): number => (Number.isFinite(n) && !Number.isInteger(n) ? Number(n.toPrecision(13)) : n);

/** `n` held between two ends, given in either order. */
export const within = (n: number, a: number, b: number): number => Math.min(Math.max(n, Math.min(a, b)), Math.max(a, b));

/** A whole number of things: never negative, never a fraction. */
export const whole = (n: unknown, fallback = 0): number => Math.max(0, Math.floor(finite(n, fallback)));

/** The date, or null when it is missing or never was one (`new Date('nope')`). */
export const realDate = (date: Date | null | undefined): Date | null => (date instanceof Date && !Number.isNaN(date.getTime()) ? date : null);

/** The language tag if this browser accepts it, or undefined for the reader's own language. */
export function knownLocale(locale: string | undefined): string | undefined {
  if (!locale) return undefined;
  try { return Intl.getCanonicalLocales(locale)[0]; } catch { return undefined; }
}

/** The time zone if it exists, or undefined for the reader's own. */
export function knownTimeZone(timeZone: string | undefined): string | undefined {
  if (!timeZone) return undefined;
  try { new Intl.DateTimeFormat('en', { timeZone }); return timeZone; } catch { return undefined; }
}

/** What a number is formatted for, or undefined for the reader's own. A settings file may say "en_US", which isn't a language tag. */
export function knownLocales(locales: Intl.LocalesArgument): Intl.LocalesArgument {
  if (!locales) return undefined;
  try { Intl.NumberFormat.supportedLocalesOf(locales); return locales; } catch { return undefined; }
}

const formats = new Map<string, boolean>();
/** Number options the browser accepts, or undefined for a plain number: a currency code may not exist. */
export function knownFormat(format: Intl.NumberFormatOptions | undefined): Intl.NumberFormatOptions | undefined {
  if (!format) return undefined;
  const key = JSON.stringify(format);
  if (!formats.has(key)) { try { new Intl.NumberFormat('en', format); formats.set(key, true); } catch { formats.set(key, false); } }
  return formats.get(key) ? format : undefined;
}

/** The address, unless opening it would run code in this page (`javascript:`, `data:`). Links are often a person's own words. */
export function openable(href: string | null | undefined): string | undefined {
  if (!href) return undefined;
  try { return /^(javascript|data|vbscript):$/.test(new URL(href, 'https://localhost').protocol) ? undefined : href; } catch { return href; }
}

/** A canvas zoom: anything that isn't a positive number is one. */
export const zoomOf = (scale: number | undefined): number => (typeof scale === 'number' && Number.isFinite(scale) && scale > 0 ? scale : 1);

/** Whether a point is somewhere: both of its numbers are numbers. */
export const isPlace = (at: { x: number; y: number } | null | undefined): at is { x: number; y: number } => !!at && Number.isFinite(at.x) && Number.isFinite(at.y);

const said = new Set<string>();
/** Tell the developer once. For a host's mistake the page survives, but shouldn't hide. */
export function warnOnce(message: string) {
  if (said.has(message)) return;
  said.add(message);
  console.warn(`MetalUI: ${message}`);
}

const NONE: never[] = [];
const kept = new WeakMap<object, unknown[]>();
/**
 * A host's list: empty while it hasn't arrived, and without the holes a deleted record leaves (`ids.map((id) => byId[id])`).
 * The same list gives the same answer, so nothing that watches it runs again.
 */
export function listed<Item>(items: readonly (Item | null | undefined)[] | null | undefined): Item[] {
  const all: readonly (Item | null | undefined)[] = Array.isArray(items) ? items : NONE;
  if (!all.some((item) => item == null)) return all as Item[];
  const now = all.filter((item) => item != null) as Item[], was = kept.get(all) as Item[] | undefined;
  if (was && was.length === now.length && was.every((item, i) => item === now[i])) return was;
  kept.set(all, now);
  return now;
}

/** A host's words, or none for a field that is missing: never "undefined" or "null". */
export const textOf = (words: unknown): string => (words == null ? '' : String(words));

/** What a set holds under a name, or undefined: "constructor" and "toString" are names an object answers to by itself. */
export const entry = <Entry>(set: Readonly<Record<string, Entry>>, name: unknown): Entry | undefined => (Object.prototype.hasOwnProperty.call(set, String(name)) ? set[String(name)] : undefined);

/** The entry for a name that may come from saved data. One the set doesn't have gives `blank`, and is said once. */
export function known<Entry>(set: Readonly<Record<string, Entry>>, name: string, blank: Entry, what: string): Entry {
  const found = entry(set, name);
  if (found !== undefined) return found;
  warnOnce(`there is no ${what} named “${name}”`);
  return blank;
}

/** One key for each item: its own, with a count added where a host's list repeats one. */
export function uniqueKeys<Item>(items: readonly Item[], keyOf: (item: Item) => string): string[] {
  const seen = new Map<string, number>();
  return items.map((item) => {
    const key = textOf(keyOf(item));
    const times = seen.get(key) ?? 0;
    seen.set(key, times + 1);
    return times === 0 ? key : `${key} (${times + 1})`;
  });
}
