# Card

A person's thing, held on a raised plate. React: `Card` from `@unlocalhosted/metalui`. SwiftUI: `MetalCard`. An object: the plate is the raised `surface`; the `card` recipe adds the layout, the hover lift and the selected ring. For a link with its site's preview, use the link card; for code, the code card.

## Use it for

- One thing among several of its kind: a document, a project, a place, a person's saved item.

## Don't use it for

- Grouping controls (use a fieldset or a section), or a single block of page text (no plate needed).

## Anatomy

- Plate: raised surface, the card radius, padding 16, parts 6 apart.
- Media (optional): bleeds to the plate's edges at the top, 160 tall.
- Title (title type, an h3 by default); with `href`, its link stretches over the whole card.
- Description (body type, ink2); Footer: actions, 12 apart, above the stretched link.

## States and motion

| State | Look | Motion |
|---|---|---|
| rest | the raised plate | – |
| hover (with a link) | one grid step up, a larger shadow | settle spring (the hover lift) |
| pressed | back down | press time |
| focus | the green ring round the card | – |
| selected | the green ring, 3 out | – |
| without a link | still | – |

Reduce Motion: no lift; the shadow still grows.

## API

| React | SwiftUI |
|---|---|
| `Card` `selected` | `MetalCard(title, description:, selected:) { … }` |
| `Card` `render` (another element) | – |
| `Card.Media` (an image's attributes) | `.media { … }`, cut to its place: give a picture `scaledToFill()`. `MetalCardPicture(url, label:)` loads one from an address |
| `Card.Title` `href`, `render` (a router's link) | the first argument, and `.onOpen { … }` |
| `Card.Title` `level` (3) | – |
| `Card.Description` | `description:` |
| `Card.Footer` | `.actions { … }` |

```swift
MetalCard("Trip to Lisbon", description: "14 notes, 3 photos, a tram map.", selected: chosen)
    .media { Image("lisbon").resizable().scaledToFill() }
    .actions { MetalButton("Share", icon: .share, size: .compact, action: share) }
    .onOpen { open(trip) }
```

`.media`, `.actions` and `.onOpen` belong to the card, so they come before any other modifier.

## Keyboard and accessibility

- React: an `article`. With `href`, the title is the card's one link (Tab reaches it; the whole card is its hit area); footer actions are separate buttons after it. The card shows the focus ring when its link has focus. Never nest a button inside the link.
- SwiftUI: with `.onOpen` the whole card is one button, named by the title. Tab reaches it where it reaches buttons (`metalKeyboardStops`), and Space or Return opens it. The actions are separate buttons in front of it. Nothing else in the card takes a press, so put controls in `.actions`.

## Rules

- One link per card; everything else is an explicit action in the footer.
- Only cards that go somewhere move.

Footer actions carry their canonical meaning glyph: Share uses `icon={<ShareIcon />}`, while Choose stays a plain choice. A host-supplied Card menu uses shared `trash`, `duplicate`, `pen` and `pin` as appropriate; Card does not manufacture a menu or own its effects. In SwiftUI they are `MetalButton("Share", icon: .share, size: .compact, action: share)` in `.actions`. Keep those actions outside any title link.
