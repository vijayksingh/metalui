# Navigation menu

A site's sections across the top, with panels of links. React: `NavigationMenu` from `@unlocalhosted/metalui`, on Base UI Navigation Menu. SwiftUI: `MetalNavigationMenu`. Keys are the `menubar` recipe's, the plate is the `menu` recipe's, links use the `row` recipe's lift; the `navigation-menu` recipe adds the panel's motion.

## Use it for

- A product or docs site's top navigation where some sections hold several pages worth describing.

## Don't use it for

- App commands (use the menubar), a path (use breadcrumbs), or views of one page (use tabs).

## Anatomy

- Keys: the menubar's words; a key with a panel has the shared `chevron`, sized by `navigation-menu.chevron.size`; `NavigationMenu.Link top` is a plain key that goes somewhere.
- Panel: the menu's frosted plate, 8 below the key, padding 8.
- Links in a panel: rows (padding 10 × 12, radius 12) with a title (ui type) and a line (body type, ink2).

## States and motion

| State | Look | Motion |
|---|---|---|
| hover / open key | the key lifts | – |
| open | the plate under the key; chevron turned over | rises one nest on the chrome spring; shared glyph morphs to turn 180 on the settle spring |
| to the next key | the plate under it at the new panel's size | slides and resizes on the settle spring; content moves two grid steps the way you went and crossfades |
| close | – | fades on the release spring |
| current page | its link lifted (`active`) | – |

Reduce Motion: size and place snap; content crossfades without travel; the shared chevron reaches its whole new direction at once. The glyph follows Base UI's live `open` state, including hover, keyboard, Escape and dismissal. There is no separate CSS rotation. In SwiftUI the same `MetalMorphIcon(.chevron)` turns with the open panel.

## API

| React | SwiftUI |
|---|---|
| `NavigationMenu` `aria-label`, `delay`, `closeDelay` (milliseconds) | `MetalNavigationMenu(_:items:delay:closeDelay:)` (seconds) |
| `value`, `onValueChange` | – (the menu keeps which panel is open) |
| `NavigationMenu.Item` `label`, children (the panel) | `MetalNavigationItem(_:columns:width:links:)`, or `.panel(_:content:)` for a panel of your own |
| `NavigationMenu.Link` `href`, `description`, `active`, `render` (a router's link) | `MetalNavigationLink(_:description:active:destination:)` or `action:` |
| `NavigationMenu.Link` `top` | `.link(_:active:action:)` |

```swift
MetalNavigationMenu("Site", items: [
    MetalNavigationItem("Foundations", width: 300, links: [
        MetalNavigationLink("Typography", description: "The type roles every control uses.") { go(.type) },
    ]),
    .link("Icons") { go(.icons) },
])
```

A choice closes the panel. `MetalNavigationMenu { … }` with views of your own only lays them out as a strip.

The web keeps a panel open along the pointer's path from the key to the plate. SwiftUI keeps it open for 300 ms after the pointer has left both (`closeDelay`), which is the time it takes to cross.

## Keyboard and accessibility

- A `nav` with a list of keys; the bar is one Tab stop and ← → move between keys, Enter or ↓ opens a panel and moves into it, the arrows or Tab go from link to link, Esc closes it and returns to the key. The current page's link says `aria-current="page"` (`active`).

## Rules

- A panel's links say what is there in a line, not just a name.
- Keep panels small: a few links a column, at most three columns.
