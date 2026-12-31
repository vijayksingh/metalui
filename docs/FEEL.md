# How it should feel

What a component does when a person touches it. The rules come from using all of them in slow motion on 31 December 2026,
after the owner said that a lot of them "just feel very bad". `e2e/break/feel.tsx` measures the same things again.

Springs and distances are named on the Transitions page. This page says when to use which.

## Answer at once

- A press shows in the frame it happens. The change it asked for starts in the same frame.
- A cap answers the pointer before it's pressed: more light on its face and more shadow under it. It doesn't move, so it
  can't slip out from under the pointer.
- A thing you drag stays under your finger. Two pixels behind is the most.

## Arrive quickly, and be readable on the way

- A surface that opens grows from its trigger: one nest away, at .96, on the chrome spring. Its fade is done in 140 ms
  (`--mu-motion-appear`), long before the movement is. A slow fade shows two layers of words on top of each other.
- It's gone in 100 ms (`--mu-motion-vanish`) and doesn't travel. Focus comes back when it has gone, so a slow exit makes the
  keyboard wait.
- A menu or popover that a key opened is there at once. People who use keys do it all day.
- What replaces something (the next month, the next tab) never leaves a blank frame. Start it part-way visible.
- A rolling label rolls once. When the next change comes before it has settled, because a key is held or someone clicks
  through the months, the new words are simply there.

## Travel exactly

- A selection that glides doesn't bounce. An overshoot is a share of the distance, so a jump across four tabs ran 13 px
  past the end of the track and was cut off there. It uses the chrome spring.
- The part spring's small bounce is for short, fixed travel with a stop: a switch, a key landing in its socket.
- A chevron turns with what it opens, on the settle spring.

## Make sure it runs

Three of the worst faults weren't choices. The motion was written and never played.

- A value kept on the page can't read a variable that a component sets further down. The browser drops the whole value and
  says nothing. The toast had no entrance because of this. `npm run generate` now stops on one.
- Two classes on one element that set the same property fight, and the order of the stylesheet decides. A select was
  meant to grow from its trigger, and the menu's own fade won. Give one of them the property. When a utility needs
  `position: relative` only as a fallback, write it as `:where(&) { position: relative; }`.
- Look at it. In slow motion, with a real mouse, in both colourways.
