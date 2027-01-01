# How it should feel

What a component does when a person touches it. The rules come from using all of them in slow motion on 31 December 2026,
after the owner said that a lot of them "just feel very bad". `e2e/break/feel.tsx` measures the same things again.

Springs and distances are named on the Transitions page. This page says when to use which.

## Answer at once

- A press shows in the frame it happens. The change it asked for starts in the same frame.
- A cap answers the pointer before it's pressed: more light on its face and more shadow under it. It doesn't move, so it
  can't slip out from under the pointer. A card with a link does rise a step, and its link reaches a step below it for
  that reason.
- The light goes out in the frame the cap sinks. A cap that is busy, disabled or latched doesn't light up.
- What can't be used doesn't react at all. A disabled switch doesn't stretch.
- A thing you drag stays under your finger. Two pixels behind is the most.
- A thing you turn goes round as far as your finger does. Count the angle from one move to the next, and leave out the
  middle, where a pixel is a quarter turn and a line through it goes neither way round. The dial used to guess from how far the value had jumped, and a press on the
  far side of its ring sent it to 0.
- A drag back to where it began brings the first value back. Count from the start of the drag, never from one event to the
  next: an amount in a sentence went from 6 hours to 7h40 on the way up and back. Past a limit the value waits there
  until the finger has come back.
- Read where the pointer is, not how far it says it moved, and don't lock it: a browser puts up a banner for that.
- A drag ends on its last move. In 36 quick drags SwiftUI reported every move before the release, so take no position from `onEnded`: a finger can roll as it lifts.
- Taking hold of a knob doesn't move it. A press on its track does.
- What only shows while something is held gets looked at while it's held. Two bubbles lay on top of each other there, and
  a mouse drew the keyboard's ring.
- What a drag leaves behind is a value the keys could have reached too: a whole step.

## Arrive quickly, and be readable on the way

- A surface that opens grows from its trigger: one nest away, at .96, on the chrome spring. Its fade is done in 140 ms
  (`--mu-motion-appear`), long before the movement is. A slow fade shows two layers of words on top of each other.
- It's gone in 100 ms (`--mu-motion-vanish`) and doesn't travel. Focus comes back when it has gone, so a slow exit makes the
  keyboard wait.
- From the moment it starts to leave, it lets clicks through. A closing dialog used to swallow them for 150 ms.
- A menu or popover that a key opened is there at once. People who use keys do it all day.
- What replaces something (the next month, the next tab) never leaves a blank frame. Start it part-way visible.
- Things that change places (sorted rows) come in from the side they were on, a short way. Sent all the way, they cross in
  one spot and nothing can be read.
- What leaves is nearly gone by the time its neighbour reaches it, so their words never lie on top of each other.
- A rolling label rolls once. When the next change comes before it has settled, because a key is held or someone clicks
  through the months, the new words are simply there.

## With reduced motion

- Travel goes, fades stay. A fade tells people what changed and doesn't move anything, so `--mu-motion-appear` and
  `--mu-motion-vanish` keep their times.
- The switch belongs to a place. What opens from a part of the page set to reduced motion, or to the other colourway,
  opens the same way (`usePortalScope`). Dialogs, sheets and the command palette belong to the page and take its setting.

## Travel exactly

- A selection that glides doesn't bounce. An overshoot is a share of the distance, so a jump across four tabs ran 13 px
  past the end of the track and was cut off there. It uses the chrome spring.
- The part spring's small bounce is for short, fixed travel with a stop: a switch, a key landing in its socket.
- A chevron turns with what it opens, on the settle spring.

## Who has the keyboard (SwiftUI)

- A click on a button never takes the keyboard. Someone typing who clicks Bold keeps their caret. That goes for
  everything that is pressed: buttons, toggles, switches, checkboxes, links, choices.
- Tab reaches those when the Mac's Keyboard navigation is on, as it does Apple's. An app that wants Tab to reach them
  always sets `.environment(\.metalKeyboardStops, true)`. An alert dialog sets it for its own buttons.
- What Tab reaches shows a ring, and Space presses it. Return does too, except on a control that holds a value: there
  it belongs to the form's own button. Use `metalPressStop(ring:press:)` from `Foundation/MetalKeyboard.swift`, or
  `metalKeyboardStop(press:)` where the control draws its own ring. A bare `.focusable()` on a button takes every click,
  can't hear Space, and hides the focus from the button's style.
- A row of choices, a grid or a list is one stop with a cursor inside it (switcher, radio keys, picks, tree, calendar,
  menu). When each cell is a stop, the window opens with the keyboard on the first one.
- A control that takes the keyboard on a click shows no ring for it. The ring comes with the first key
  (`MetalInput.byKey`), and a click hides it again.
- What opens over the page has the keyboard at once. What sits on the page never takes it by appearing.
- Landing on something never presses it.

## Make sure it runs

Three of the worst faults weren't choices. The motion was written and never played.

- A value kept on the page can't read a variable that a component sets further down. The browser drops the whole value and
  says nothing. The toast had no entrance because of this. `npm run generate` now stops on one.
- Two classes on one element that set the same property fight, and the order of the stylesheet decides. A select was
  meant to grow from its trigger, and the menu's own fade won. Give one of them the property. When a utility needs
  `position: relative` only as a fallback, write it as `:where(&) { position: relative; }`.
- Base UI moves a thing you swipe with `transform`. Place it with `transform` as well, never `translate`: with both, a sheet
  ran at twice the finger's speed.
- Look at it. In slow motion, with a real mouse, in both colourways.
