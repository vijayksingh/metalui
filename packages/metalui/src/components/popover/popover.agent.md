# Popover

A small panel that comes out of its trigger. React: `Popover` from `@unlocalhosted/metalui`, on Base UI Popover. SwiftUI: `MetalPopover` (work in progress). The plate is the `menu` recipe's frosted plate; the `popover` recipe adds padding, width, text and motion.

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
| `Popover.Root` `open`, `defaultOpen`, `onOpenChange`, `modal` | `isPresented:` |
| `Popover.Trigger` (children: the control) | `trigger:` |
| `Popover.Content` `side`, `align` | `arrowEdge:` |
| `Popover.Title`, `Popover.Description`, `Popover.Body`, `Popover.Close` | slots |

## Keyboard and accessibility

- The trigger opens and closes it (Enter or Space). Focus moves into the plate; Tab stays within while open only if `modal`.
- Esc or a click outside closes it and returns focus to the trigger.
- Title and Description name and describe the popup (a dialog role with aria-labelledby and aria-describedby).

## Rules

- It comes from its trigger and goes back to nothing: open on the side with room, never centred on the page.
- Keep it small. If it needs scrolling or more than a few controls, it is a dialog.
- One popover at a time.

## Scoped colorways

The positioner copies the active trigger’s nearest `data-mu-colorway`, including live ancestor changes. Multiple triggers use Base UI’s active trigger; composed Trigger and Content refs still reach their DOM controls. Popups remain outside clipped hosts. No override retains document inheritance. SwiftUI popovers carry the native colorway environment.
## Rename operation

Compose RenameEditor inside Popover.Body. Capture the original when opening; the editor selects the meaningful name, validates, commits on Enter, and retains failures for retry. The host controls open, refuses outside/Escape dismissal while onPendingChange is true, and closes onDone after the glyph/drum settle and result beat. onRenamed receives the captured original for a toast Undo closure. Popover owns focus placement/restoration; the editor owns only the edit. See rename-editor.agent.md.

`Popover.Content anchor` accepts Base UI's Element, ref, virtual anchor or resolver. Use it when an existing input owns activation; no wrapper button or second tab stop is needed. The direct element (or a virtual anchor's contextElement) supplies live nearest colorway inheritance. `initialFocus` and `finalFocus` remain Base UI Popup props; return focus to the operated input explicitly.
