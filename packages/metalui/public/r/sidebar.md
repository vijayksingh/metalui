# Sidebar

An app's side place for moving between places. React: `Sidebar` from `@unlocalhosted/metalui`. SwiftUI: `MetalSidebar`. A place: the highlight is the `row` recipe's lift, section titles are the engraved `label`, the rail's names are `tooltip`s; the `sidebar` recipe adds the widths and the collapse.

## Use it for

- An app with several places people move between often: spaces, views, settings.

## Don't use it for

- A site's sections (use the navigation menu), or a panel of properties (use a sheet or a split pane).

## Anatomy

- Width 232 (a rail 56), padding 8; header and footer stay while the sections scroll.
- Section: an engraved title and its items, 2 apart; sections 16 apart.
- Item: a 16 glyph and a word, 32 tall, radius 10, ink2 (ink when current or hovered).
- Toggle: collapses to the rail and back.

## States and motion

| State | Look | Motion |
|---|---|---|
| current | the lifted highlight under it | – |
| choose another | the highlight under it | glides on the chrome spring |
| collapse | the rail | words fade on the release spring, then the width settles |
| expand | the full width | width settles, then the words fade in |
| rail, hover or focus | the name in a tooltip | the tooltip's own |

Reduce Motion: width and words change at once; the highlight moves at once.

## API

| React | SwiftUI |
|---|---|
| `Sidebar` `collapsed`, `aria-label` | `MetalSidebar(_:selection:sections:header:footer:collapsed:)` |
| `Sidebar.Header`, `Sidebar.Footer` | `header:`, `footer:` (items) |
| `Sidebar.Section` `title` | `MetalSidebarSection(_:items:)` |
| `Sidebar.Item` `icon`, `href`, `active`, `render` (a router's link), children (the word) | `MetalSidebarItem(_:_:icon:count:disabled:action:)`; the current one is `selection` |
| `Sidebar.Toggle` `collapsed`, `onCollapsedChange`, optional `icon` | at the foot when `collapsed:` is given; `MetalSidebarToggle(collapsed:)` anywhere else |

```swift
MetalSidebar("Spaces", selection: $here, sections: [
    MetalSidebarSection("Spaces", items: [
        MetalSidebarItem("board", "Board", icon: .board),
        MetalSidebarItem("notes", "Notes", icon: .note, count: 12),
    ]),
], header: [
    MetalSidebarItem("search", "Search", icon: .search) { searching = true },
], collapsed: $collapsed)
```

In SwiftUI an item chooses its own id, and the host shows that place. An item with an `action` does that and is never the current one. `count` is a number at the end of the row; nothing is drawn for none. `MetalSidebar { … }` takes the host's own views in a column of the sidebar's width that scrolls.

Put it beside the content in an `HStack(spacing: 0)`. It keeps its own width and takes the height it is given. What stands beside it moves with its edge when it collapses.

## Keyboard and accessibility

- A `nav` named by `aria-label`; sections are named groups; the current item says `aria-current="page"`. In the rail, items are named by their word and show it as a tooltip on focus. The toggle says whether it is expanded.
- SwiftUI: each item is a button and a stop of its own, as each link is on the web. Space or Return presses it. The chosen one is marked as selected and a count is its value. In the rail the keyboard shows the name beside the glyph, as the pointer does.

## Rules

- Few sections, short words; the most used places first.
- Remember whether someone collapsed it.

- Glyph wrappers are inert: only the navigation link or collapse button enters the Tab order, including in Chrome. Icons still act through the enclosing control trigger.

The default toggle morphs the shared `sidebar` and `sidebar-collapsed` glyphs at 16 px. The frame stays fixed, the navigation boundary moves, and rail word marks withdraw. Pass `icon` only for custom artwork; it stays host-owned. Swift's `MetalSidebarToggle(collapsed:)` uses the same pair and spoken collapse/expand verbs; `.disabled` prevents a change. Inside a sidebar its word is "Collapse" and goes with the other words; on its own it turns between "Collapse" and "Expand". Reduced motion lands the toggle's glyph and label immediately.

The native toggle's existing outer reduced transaction also settles a live label swap. Its public-App rendering audit flips scoped motion 15ms into the swap, compares actual word ink at 50ms and after settling, then compares a newly mounted reduced toggle. Both colorways pass without a runtime change (`e2e/native/run-sidebar-words-proof.py`); binding activation and disabled refusal are checked alongside the words. This receipt covers the toggle on its own.
