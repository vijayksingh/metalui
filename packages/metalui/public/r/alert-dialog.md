# Alert dialog

A question that must be answered before going on. React: `AlertDialog` from `@unlocalhosted/metalui`, on Base UI AlertDialog. SwiftUI: `.metalAlertDialog(…)` (`MetalAlertDialog`). The plate, scrim and layout are the `dialog` recipe's; the `alert-dialog` recipe adds the text gap, and the refusal is the system's refusal spring.

## Use it for

- Confirming something that loses work or can't easily be undone: "Delete 3 regions?", "Discard this draft?".

## Don't use it for

- Anything with Undo (just do it and offer Undo in a toast), information (use a toast), or a form (use a dialog).

## Anatomy

- Plate: the dialog's (360 wide, padding 20, near the top of the viewport) over its scrim.
- Title: the question. Description: what happens if you agree, 4 below it, body type, ink2.
- Actions: Cancel, then the confirm button last (destructive red for a loss).

## States and motion

| State | Look | Motion |
|---|---|---|
| opening | scrim and plate | the dialog's step into place on the settle spring |
| open | focus on Cancel | – |
| click outside | it stays | the plate shakes once on the refusal spring, one nest (6) aside |
| Cancel or Esc | closes, nothing done | release spring |
| confirm | runs, then closes | release spring |

Reduce Motion: no shake; the rise is a crossfade.

## API

| React | SwiftUI |
|---|---|
| `AlertDialog.Root` `open`, `onOpenChange` | `metalAlertDialog(_:message:isPresented:confirm:role:cancel:hold:onConfirm:)`, `isPresented:` |
| `AlertDialog.Popup` forwards typed Base UI `initialFocus` / `finalFocus`; `Title`, `Description`, `Actions` | the title, `message:` |
| `AlertDialog.Cancel` (children: its label) | `cancel:` |
| `AlertDialog.Confirm` `onClick`, `tone` (`destructive`, `primary`), `icon`, `hold` | `confirm:`, `onConfirm:`, `role:` (`.destructive`, or `nil` for a safe yes), `hold:`; the glyph follows the role |

## Keyboard and accessibility

- An `alertdialog` named by its title and described by its description. Focus is trapped inside and starts on Cancel; Esc is Cancel; focus returns to what opened it.
- SwiftUI asks in the system's sheet, which keeps the keyboard inside and gives it back. Tab goes round the answers whatever the Mac's Keyboard navigation setting is. On the Mac a click on the window behind shakes the plate; on iOS the system doesn't tell an app about that tap, so nothing moves.

## Rules

- The title is the question; the confirm button says the action ("Delete regions"), never "OK" or "Yes".
- Say what is lost in the description. If nothing is lost, it is not an alert dialog.
- A click outside is refused, not obeyed: the shake says an answer is needed.

For permanent loss, Confirm may pass `hold` and a `trash` icon. Button blocks short clicks before Base UI's Close handler runs, so early release leaves the question open. Space and Enter use the same hold; completion fires the action once, then closes. The cancel button remains initially focused. The host can pass `hold={false}` for an ordinary single-pointer confirm; the question still guards the action. Never require holding for an undoable delete.

The deletion launcher and confirm both lead with the authored `trash` glyph: `icon={<TrashIcon />}`. Cancel stays a plain choice. The native destructive confirm already chooses `.trash`; its launcher uses `MetalButton("Delete regions…", icon: .trash)` before `.metalAlertDialog(...)`. Opening the question is an ordinary press; only the irreversible confirm requests holding. The enclosing key is the sole accessible control, and the glyph's finite act stops at rest or under reduced motion.
