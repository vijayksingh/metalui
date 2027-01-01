# Folder

A folder on the canvas: the closed state of a container. React: `Folder` from `@unlocalhosted/metalui`. SwiftUI: `MetalFolder`.

## Use it for

- Blocks put together by dropping one onto another, by ⌘G, or by the evening sort.
- Anything that should be kept together but not take space (one container, two states).

## Don't use it for

- A place you are working in: unfold it into its region (`Region` with the same `hue`).

## Anatomy

From the Soft Hardware sheet's stack folder, 220 × 204: a translucent paper back panel (150 tall, radius 26, tapering 10 per side toward the bottom) with a tab rising 16; up to six cards (114 × 148, radius 16) with a 62-tall picture and three lines; a frosted glass flap (106 tall, tapering 12 per side: a clipped blur layer under a see-through fill) with the name (title), `Folder · N blocks` (engraved) and the count chip.

The inline SVG draws the paper and flap edges, light and clipping. These are the object’s physical geometry, not action glyphs; preserve them when adopting the shared icon set.

## States and motion

Up to six cards peek, each posed by its place in the pile (t: 0 back → 1 front); the fan widens a little with the count. At three cards the poses are the sheet's exactly.

| State | Cards (y, lean, back → front) | Flap | Order |
|---|---|---|---|
| rest | -10: 10° → -5° | -15° | leaving hover: the front settles first |
| hover / focus | -30 → -44: 14° → -9° | -45° | the back lifts first, 45 ms apart (object spring) |
| open (dragged over, or unfolding) | -86 → -106: 18° → -14° | -55° | same |
| joining | the new card is added at the front, the others re-spread; its slot waits (`waiting`) until the block lands | open | – |
| landing | the fan settles together | shuts past rest to -4°, settles (hinge spring) | – |
| empty | none | -15° | – |

Past six, the oldest slides down into the pocket. Colour: `hue` = neutral (the sheet), red, amber, green, blue, violet; soft paper on the back, tinting the glass flap. Reduce Motion: poses at once.

## API

`Folder name count peeks={[{thumb, link}]} hue open landed onUnfold`

- `landed`: change it each time a block drops in (a counter).
- `onUnfold`: double-click or Enter.

SwiftUI: `MetalFolder(_ name, count:, peeks:, hue:, open:, landed:, onUnfold:)`, with the same meanings.

```swift
MetalFolder("poster refs", count: blocks.count, peeks: peeks, hue: .violet, open: isOver, landed: drops) { unfold(folder) }
```

- A card is `MetalFolderPeek(id:thumb:link:waiting:)`. Its `thumb` is `.image(Image)`, `.url(URL)`, `.fill(AnyShapeStyle)` or `.blank`. `MetalFolderPeek(id:fill:)` takes a colour or a gradient as it is.
- `MetalFolder.frontSlot(of:)` gives the centre and the lean of the front card while the folder is open. Add the card with `waiting: true`, fly the block there, then clear `waiting`, set `open` to false and change `landed`.
- A single click is the host's. Tab reaches the folder when it has an `onUnfold`, and then Return or Space opens it.
- `hue` is the type `MetalWell` takes for a region, so the folder and the region it opens into share one value.
- Under Reduce Transparency the flap is solid paper.
