# Tooltip

Names an icon-only control and its key, one hover away. React: `Tooltip`, `TooltipProvider` from `@unlocalhosted/metalui` (Base UI Tooltip). SwiftUI: `.metalTooltip(_:shortcut:edge:)`. Behaviour: the reference design's `#tip`.

## Use it for

- Every icon-only control: a tool, a lens bar pin, a close button. The name and its key.

## Don't use it for

- Where a cue came from: use the `ProvenanceTooltip` block (a wrapped note with its detail in `Tooltip.Dim`).
- Anything to click or read at length: use a popover or a menu. A tooltip holds no controls.
- A control that already shows its name in words.

## Anatomy

- **Chip**: the colorway's fill and shadow with no backdrop, radius 11, padding 6 × 10, 10 mono at 1.45, tracked .05em. Bone: a bone chip, ink `#1B1B1D`. Graphite: a graphite chip, ink `#E9E9EB`.
- **Key**: after a middle dot, dimmed (`#6E6E72` on bone, `#8E8E93` on graphite): `SELECT · V`.
- **Dim** (`Tooltip.Dim`): the same dimmed ink for any detail in a `label` node.
- **Wrap** (`wrap`): a longer note wraps at 280 instead of one line.
- **Delay and offset** (`delay`, `offset`): a note waits longer than a name (380 against 120) and can sit clear of a chip its trigger shows.
- **Placement**: 10 from the trigger, above by default; flips near the edge.

## States and motion

| State | Look | Motion |
|---|---|---|
| rest | nothing | – |
| hover / focus, 120 ms | the chip | fades in, 100 ms |
| next trigger in the group | the next chip at once | instant |
| leave / press | gone | fades out, 100 ms |

## API

```tsx
<TooltipProvider>
  <Tooltip label="Undo" shortcut="⌘Z">
    <button aria-label="Undo"><UndoIcon size={16} /></button>
  </Tooltip>
</TooltipProvider>
```

```swift
Button(action: undo) { MetalIcon(.undo, size: 16) }
    .accessibilityLabel("Undo")
    .metalTooltip("Undo", shortcut: "⌘Z")
```

A bar that sits under the thing it acts on opens its tooltips below, off that thing's words: `<TooltipSide side="bottom">` around it, or `.metalTooltipEdge(.bottom)` in SwiftUI. A tooltip with a side of its own keeps it.

In SwiftUI each tooltip has a small window of its own. It stays on the screen, moves to the other side when there is no room, and nothing beside it covers or cuts it. The app has nothing to set up. `.metalTooltipHost()` draws the tooltips in a view instead, for a picture made from a view, where no window can open.

## Rules

- Every icon-only control has one, and its own accessible name; the tooltip is visual.
- One line. Name, then key. No sentences, no punctuation beyond the middle dot. Only a block's note (`wrap`) runs longer.

## Accessibility

- The trigger carries `aria-label` (and `aria-keyshortcuts` when it has a key). Keyboard focus shows the tooltip as hover does.

## Escape in a panel

The tooltip closes through Base UI and allows its Escape event to propagate. A surrounding panel can dismiss on the first Escape without a capture listener or synthetic event. Controlled tooltips can handle `onOpenChange(open, details)`; preserve the supplied propagation policy. Swift tooltip overlays take no focus or key events, so their host already owns Escape.

## Tokens

The tooltip recipe, `--mu-tooltip-delay-ms`, `--mu-tooltip-gap`, `--mu-spring-settle`. Swift: `MetalTooltipMetrics`.
