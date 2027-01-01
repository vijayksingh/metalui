# Sheet

A panel that slides in from an edge of the window. React: `Sheet` from `@unlocalhosted/metalui`, on Base UI Drawer. SwiftUI: `.metalSheet(…)` (`MetalSheet`). The plate and scrim are the dialog's; the `sheet` recipe adds the edge, the grip and the motion.

## Use it for

- An inspector or settings beside the work (`side="right"`), or a phone sheet of options (`side="bottom"`).

## Don't use it for

- A question that needs an answer (use an alert dialog), a small task by its trigger (use a popover), or navigation that should stay (use a sidebar place).

## Anatomy

- Right: full height, 380 wide (never wider than the window), padding 20, rounded 22 on its inner edge.
- Bottom: full width, at most 85 % of the window tall, rounded 22 on its top edge, a grip (36 × 4, the switch well) 10 from the top.
- Title (title type), Description (body type, ink2), then content, 14 apart.

## States and motion

| State | Look | Motion |
|---|---|---|
| opening | scrim and sheet | slides its whole size in on the surface spring; scrim fades |
| open | focus inside | – |
| dragging | follows the finger | one to one, no spring |
| let go, past the threshold | leaves | release spring, shorter for a harder flick |
| let go, short of it | goes home | settle spring |
| closing (Esc, scrim, Close) | leaves | release spring |

Reduce Motion: it fades in and out, with no slide.

## API

| React | SwiftUI |
|---|---|
| `Sheet.Root` `open`, `defaultOpen`, `onOpenChange`, `side` (`right`, `bottom`), `modal` | `isPresented:`, `edge:` (`.trailing`, `.bottom`) |
| `Sheet.Trigger` (`render` your button) | your button sets the binding |
| `Sheet.Popup` | `content:` |
| `Sheet.Title`, `Sheet.Description` | the title, and `description:` |
| `Sheet.Close` | your button clears the binding |

```swift
ContentView()
    .metalSheet("Region", description: "Trip to Lisbon · 14 notes", isPresented: $inspecting) {
        MetalSwitch("Show on the canvas", isOn: $shown, showsLabel: true)
        Spacer()
        MetalButton("Done") { inspecting = false }
    }
```

In SwiftUI put `.metalSheet` on the window's root view. The sheet is drawn over the view it is on and fills it, so on a smaller view it covers only that view. The content is a column 14 apart. Beside the work it is as tall as the window, so a `Spacer` sends what follows to the foot. When there is more than fits, it scrolls.

## Keyboard and accessibility

- A modal dialog named by its title and described by its description. Focus is trapped inside while open; Esc closes it and focus returns to the trigger.
- Swiping is extra, never the only way out: keep a Close button.
- SwiftUI: the keyboard goes into the sheet as it opens, and back to the text field it was in when it closes. MetalUI controls behind it are passed over by Tab while it is open. SwiftUI can't say which of its own drawn controls had the keyboard, so to go back to a button, focus it with a `FocusState` when the binding turns false.
- SwiftUI: `.trailing` is the side reading ends on, so the sheet and the drag that closes it turn round in a right-to-left app. On the web `right` is always the right.

## Rules

- Everything in it is about what is behind it; it is not a page.
- Keep a visible Close; swipe and Esc are shortcuts.
