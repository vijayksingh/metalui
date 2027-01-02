# Accordion

Sections that open in place. React: `Accordion` from `@unlocalhosted/metalui`, on Base UI Accordion. SwiftUI: `MetalAccordion` for one section, `MetalAccordionGroup` for several. Headers use the `row` recipe's panel hover and sections are parted by the `rule` recipe; the `accordion` recipe adds the sizes and the motion.

## Use it for

- Secondary detail that most people skip: advanced settings, a FAQ, a long inspector split into sections.

## Don't use it for

- Content everyone needs (show it), switching between peers (use tabs), or a single show/hide (one item is fine, but keep it short).

## Anatomy

- Item: one section; engraved rules between items, inset to the text.
- Trigger: a row 40 tall, padding 12, radius 12, ui type; the chevron (12, ink2) at the end.
- Panel: the content, body type, ink2, padding 12 at the sides and 14 below.

## States and motion

| State | Look | Motion |
|---|---|---|
| closed | the header row, shared chevron pointing right | – |
| hover | the row lifts (row panel hover) | the row's own fade |
| opening | the panel grows to its content; content fades in | settle spring, no overshoot |
| open | shared chevron points down | quarter-turn morph on the settle spring |
| closing | height and content leave | release spring; shared chevron morphs back on settle |
| focus | the green ring just inside the header, clear of the words of an open section | – |
| disabled | 40 % | – |

Reduce Motion: the height snaps, the content crossfades, the shared glyph changes in place. React uses `MorphIcon`; SwiftUI uses `MetalMorphIcon(.chevron, turn:)` on the same shared planner and settle class. No separate SVG or CSS rotation. In a SwiftUI group, a section that shuts as another opens goes on the settle spring with it, so the headers between them stay together.

## API

| React | SwiftUI |
|---|---|
| `Accordion.Root` `value`, `onValueChange` | `MetalAccordionGroup(expanded:)`, a binding to a set of values |
| `Accordion.Root` `defaultValue` | the binding's first value |
| `Accordion.Root` `multiple` | `multiple:` |
| `Accordion.Item` `value`, `disabled` | `sections:` of `MetalAccordionSection(value, title:, disabled:)` |
| `Accordion.Trigger` (children: the title) | the section's `title:` |
| `Accordion.Panel` (children: the content) | the trailing closure, given the section's value |
| one `Accordion.Item` | `MetalAccordion(title, expanded:) { … }`, a binding to a `Bool` |

```swift
MetalAccordionGroup(expanded: $open, sections: [
    MetalAccordionSection("export", title: "Export options"),
    MetalAccordionSection("billing", title: "Billing (owners only)", disabled: true),
]) { section in
    Text(section == "export" ? "PNG at 2×, SVG or PDF." : "Ask an owner.")
}
```

## Keyboard and accessibility

- Each header is a button in a heading; Enter or Space opens and closes it; Tab moves between headers (arrow keys between headers are optional in the pattern and not provided).
- The button has `aria-expanded` and controls its panel. In SwiftUI it is a header that says "Expanded" or "Collapsed".
- Tab reaches SwiftUI headers where it reaches buttons (`metalKeyboardStops`). A closed section's content isn't there, on either platform, so Tab can't land in it and it starts fresh when it opens again.

## Rules

- Title each section with what is inside ("Export options"), not "More".
- `multiple` when sections are independent; one at a time when they are alternatives.
