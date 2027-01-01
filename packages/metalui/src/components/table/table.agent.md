# Table

Rows of a person's things, read across and compared down. React: `Table` from `@unlocalhosted/metalui`. SwiftUI: `MetalTable`. An object: engraved `label`s, `rule` hairlines and the row `checkbox`; the `table` recipe adds the sizes, the sort arrow and the travel.

## Use it for

- Many things with the same few properties that people compare or sort: files, trips, members, invoices.

## Don't use it for

- Layout (use a grid), one thing's details (use a list of rows), or a handful of things (use cards).

## Anatomy

- Caption: names the table (title type), or hidden for assistive tech only.
- Head: 32 tall, engraved labels; a sortable label is a button with an arrow.
- Rows: 40 tall, padding 12 at the sides, parted by hairlines; numbers align to the end with tabular figures.
- Selection (optional): a first column of row checkboxes; select-all in the head.

## States and motion

| State | Look | Motion |
|---|---|---|
| hover | the row sinks a touch | – |
| sort | the arrow points the way; rows reorder | shared arrow morph on the settle spring; each row that moved comes in from the side it was on, a short way, on the settle spring |
| selected | a quiet green tint; head checkbox mixed or ticked | the checkbox's own |
| empty | one quiet line | – |

Reduce Motion: rows jump to their places; the arrow turns at once.

## API

| React | SwiftUI |
|---|---|
| `columns` (`key`, `header`, `cell`, `sortBy`, `align`) | `columns:` of `MetalTableColumn(header, id:, align:, width:, sortBy:, value:)`, or `cell:` in place of `value:` for anything but words |
| `rows`, `rowKey` | `rows:` of `Identifiable` values |
| `caption`, `captionHidden` | the first argument, `captionHidden:` |
| `sort`, `onSortChange` | `sort:`, a binding to `MetalTableSort?` |
| `defaultSort` | `defaultSort:` |
| `selected`, `onSelectedChange` | `selection:`, a binding to a set of ids |
| `rowLabel` | `rowLabel:` |
| `empty` | `empty:` (words) |
| – | `MetalTable(rows) { row in … }`: the rows alone, for cells the host lays out |

```swift
MetalTable("Trips", columns: [
    MetalTableColumn("Place", sortBy: { $0.place }, value: { $0.place }),
    MetalTableColumn("Days", align: .end, sortBy: { $0.days }, value: { "\($0.days)" }),
], rows: trips, defaultSort: MetalTableSort("Place"), selection: $chosen)
```

In SwiftUI a column is as wide as its widest words and shares the room left over, as in a browser; `width:` sets it. When there is too little room the words wrap, and past a few letters a column the table scrolls sideways. `sortBy` takes anything that can be compared: words, numbers, dates. Two rows with one id both show, and share their checkbox.

## Keyboard and accessibility

- React: a real `table` with a caption and column headers; a sortable header says `aria-sort` and its button is in the tab order. Row checkboxes are named "Select Lisbon"; select-all announces mixed when some are chosen.
- SwiftUI: the labels are headers, and a sortable one says "Sorted ascending", "Sorted descending" or "Not sorted". Each cell is read with its column's label. Tab reaches the labels and the checkboxes where it reaches buttons (`metalKeyboardStops`).

## Rules

- Right-align numbers and use tabular figures.
- Sort only columns where order means something.

The sort indicator is the icon set's `arrow`, aligned vertically once; state changes use `MorphIcon` (`MetalMorphIcon` in SwiftUI), with no CSS direction transition. Select-all uses `mixed`, the shared checkbox dash, while individual rows use the same tick pen.
