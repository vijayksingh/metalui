# Popover

A small panel that comes out of its trigger. React: `Popover` from `@unlocalhosted/metalui`, on Base UI Popover. SwiftUI: `MetalPopover`. The plate is the `menu` recipe's frosted plate; the `popover` recipe adds padding, width, text and motion.

## Use it for

- A small task beside the thing it acts on: rename, pick a colour, share a link, confirm a detail. It holds real content: a title, a line, a few controls.

## Don't use it for

- A list of commands (use a menu), a hint on hover (use a tooltip), a choice from options (use a select), or anything that must stop the page until answered (use a dialog).

## Anatomy

- Plate: the menu's frost, radius 18, padding 14, 220 to 320 wide, 6 from its trigger.
- Title (title type), Description (body type, ink2) 4 below it, Body 12 below that.
- Taller than the room beside its trigger, the plate scrolls.

## States and motion

| State | Look | Motion |
|---|---|---|
| closed | nothing | – |
| opening | the plate starts one nest (6) back toward its trigger, at 0.96, transparent, grown from the trigger's side | rises on the chrome spring while its fade is done in 140 ms (no overshoot) |
| open | at rest beside the trigger; focus inside | – |
| closing | fades out where it is | release spring; no travel back |
| flipped | if there is no room, it opens on the other side and rises from that side | same |

Reduce Motion: a crossfade.

## API

| React | SwiftUI |
|---|---|
| `Popover.Root` `open`, `defaultOpen`, `onOpenChange`, `modal` | `isPresented:`; a binding that doesn't take the change keeps it open |
| `Popover.Trigger` (children: the control) | `trigger:`, whose own action turns `isPresented` round |
| `Popover.Content` `side` (bottom), `align` (center) | `arrowEdge:` (`.bottom`, the side it opens on), `align:` (`.center`) |
| `Popover.Title`, `Popover.Description`, `Popover.Body` | the title, `description:`, `content:` |
| `Popover.Close` | set `isPresented` to false |

```swift
MetalPopover("Rename region", description: "The name shows on its edge and in search.", isPresented: $open) {
    MetalButton("Rename…") { open.toggle() }
} content: {
    MetalRenameEditor(name, onRename: rename, onCancel: { open = false })
}
```

In SwiftUI on the Mac the plate has a small window of its own, so a scroller or the window's edge never cuts it. On iOS it lies over the window it was opened in.

## Keyboard and accessibility

- The trigger opens and closes it (Enter or Space). Focus moves into the plate; Tab stays within while open only if `modal`.
- Esc or a click outside closes it and returns focus to the trigger.
- Title and Description name and describe the popup (a dialog role with aria-labelledby and aria-describedby).

## Rules

- It comes from its trigger and goes back to nothing: open on the side with room, never centred on the page.
- Keep it small. If it needs scrolling or more than a few controls, it is a dialog.
- One popover at a time.

## Scoped colorways

The positioner copies the active trigger’s nearest `data-mu-colorway`, including live ancestor changes. Multiple triggers use Base UI’s active trigger; composed Trigger and Content refs still reach their DOM controls. Popups remain outside clipped hosts. No override retains document inheritance. In SwiftUI the plate takes the colorway, the language, the reading direction, the text size and the host's own model objects along. A setting under an `EnvironmentKey` of the host's own, or SwiftData's `modelContext`, goes along once it is named near the top of the app: `.metalPanels(keep: \.planner)`.

## Rename operation

Compose RenameEditor inside Popover.Body. Capture the original when opening; the editor selects the meaningful name, validates, commits on Enter, and retains failures for retry. The host controls open, refuses outside/Escape dismissal while onPendingChange is true, and closes onDone after the glyph/drum settle and result beat. onRenamed receives the captured original for a toast Undo closure. Popover owns focus placement/restoration; the editor owns only the edit. See rename-editor.agent.md.

`Popover.Content anchor` accepts Base UI's Element, ref, virtual anchor or resolver. Use it when an existing input owns activation; no wrapper button or second tab stop is needed. The direct element (or a virtual anchor's contextElement) supplies live nearest colorway inheritance. `initialFocus` and `finalFocus` remain Base UI Popup props; return focus to the operated input explicitly.
