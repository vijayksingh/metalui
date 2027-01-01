# Hard values

What every component does when it's given something it wasn't drawn for. The rules come from trying to
break all of them on 31 December 2026: 591 mounts with hard values, then random use. The mistakes had
four causes, so there are four rules and one shared helper for each. `e2e/break/` is the tool that
found them.

A person using the page never sees `NaN`, a blank page or a word lying across its neighbour. The developer
hears about a real mistake once, in the console.

## Words

A label is as wide as its words until its place is narrower, and then it gives way.

- The component's root has `max-w-full`. A row's flexible part has `min-w-0`.
- In a control (a button, a tab, a key) the words end in an ellipsis: `oneLine(children)`. In something meant
  to be read (a title, an error, a description) they wrap, even inside one long word: `wrapWords(children)`.
- A strip with more items than room (tabs, a toolbar, page numbers) scrolls sideways and brings the chosen
  item into view.
- A menu, popover or tip stays inside the window.
- Where two runs of words share a line (a toast's message and its detail), each gets the room it needs and the
  longer one gives way first: a grid whose columns are `minmax(0, max-content)`. In a flex row the short one is cut too.
- A name drawn as one shape (a tag with its tab) is one box, so a line never ends inside it. Don't split its words into
  spans to hold them together: that breaks emoji, accents and what a screen reader says.
- A rolling label is cut only at rest. While it grows, the longer word is allowed out.
- A strip that scrolls also cuts what its items draw outside themselves. Leave room for the focus ring and the
  shadow inside it.
- Words are never cut without an ellipsis.
- In this theme spacing steps are pixels: `max-w-24` is 24 px.

## Numbers

A total can divide by zero and a response can be missing a field, so a number is checked before it's drawn.

- `finite(n, fallback)` for anything that reaches a style, an attribute or a loop. `whole(n)` for a count.
- A readout with no number shows `NO_VALUE`, a dash. It never shows a made-up zero.
- `within(n, a, b)` takes its limits in either order.
- A canvas zoom that isn't positive counts as 1 (`zoomOf`). Something placed at a point that isn't a point
  isn't drawn (`isPlace`).
- A loop that counts up from a host's number is held to a range first. Past 2^53 adding one changes nothing, and the
  loop never ends.
- Anything that loops over a span or a count has a ceiling: days on a scrubber, dots on a display, keys in a
  code field.
- Never spread a host's array into `Math.min` or `Math.max`. A long one overflows the stack.
- A check compares like with like. Slider marks are places from 0 to 1 and were once held against the value range, so a week
  lost the names of its days. Say what a number is in beside the check.
- A shared time arrives as "0.3s". Read it with `cssMs`, never with `parseFloat`: that makes it 0.3 milliseconds. A shared
  count arrives as a length, so CSS can't multiply by it.

## Dates, languages, colours and units

- `realDate(date)` before any formatting. A calendar given a bad date opens on today with nothing chosen.
- `knownLocale` and `knownTimeZone` before `Intl`. It throws on a name it doesn't know, and the page goes
  with it.
- An inline cue whose value can't be read shows the words as plain text and calls `warnOnce`. It never
  throws. The person keeps their sentence.

## What isn't there

A list that hasn't loaded, a field a response left out, a record that was deleted. "Cannot read properties of undefined"
is the commonest way for a page to stop, whatever the types say.

- `listed(items)` for every list a host passes: empty while there is none, and without the holes in it. It gives the same
  array for the same list, so an effect that watches it doesn't run again.
- `textOf(words)` for a word that is split, measured or put into a longer sentence. A name read aloud never says
  "undefined".
- A default in the parameters (`items = []`) isn't enough. It covers `undefined` and lets `null` through.

## Names from saved data

- An icon's name often comes from a file or a database. `known(set, name, blank, what)` draws nothing for a name the
  set doesn't have, keeps its place and tells the developer once. It used to take the page down.
- A state a lamp doesn't know is dark. It never claims to be live.
- `entry(set, name)` for any other lookup by a saved name: a tone, a kind of weather, a verb. `set[name]` also answers to
  "constructor" and "toString", and what comes back is a function.
- `knownLocales(locale)` and `knownFormat(format)` before a number is formatted. "en_US" from a settings file isn't a
  language tag, and `Intl` throws on it while the page is being drawn.

## Lists

- Keys come from `uniqueKeys(items, idOf)`, so two entries with one id both show.
- Where a repeat means the same choice (tags, chosen values) it's dropped with a `Set`.
- A tree may hold one id in two places, or a node inside itself. Each row has its own key for the keyboard, and
  a node isn't drawn inside itself.
- An empty list, and a chosen value that isn't in the list, are ordinary states.
- One choice has one mark. When two entries share the chosen value, the travelling thumb or highlight belongs to
  the first of them.
- What opens over the page can hold more than the window does. It keeps to the window and scrolls, and only then:
  a box that scrolls cuts off a slider's bubble or a shadow at its edge. `useTall` marks such a layer `data-tall`.

## Links and pictures

- An address that would run code in the page (`javascript:`, `data:`) isn't a link: `openable(href)`.
- A picture that fails to load is left out, along with anything drawn for it.

## In use

- **The host may refuse a change.** Say "Added", play the landing and send the form after the value has
  changed. The key press isn't proof that it did.
- **Anything can be interrupted.** An animation cleans up when its element goes away part-way, and a second
  morph doesn't take the names the first one gave.
- **Composing text is the person's.** While `isComposing` is true (or the key code is 229) the arrows, Return
  and Escape belong to the input method.
- **Focus always lands somewhere.** When the focused thing is taken away, focus goes to what held it.
- **Splitting text respects whole characters.** Initials come from `Intl.Segmenter`, not `text[0]`.

## SwiftUI

The rules are the same and the cost of breaking them is higher. `Int(_:)` on `NaN`, `a...b` with a past b, a
`precondition` and an index past the end all stop the app. `Foundation/MetalGuards.swift` has `finite(or:)`,
`within`, `Int(whole:)`, `metalRange`, `metalKeyed`, `metalSize`, `metalReal` for a date, `metalWait` for a timer
and `metalWarn`. Don't use `precondition` for a
value a host passes.

For words, `Foundation/MetalWords.swift`:

- `metalYields()` in place of `fixedSize()`. It is as wide as its words until its place is narrower, and then
  they end in an ellipsis. `fixedSize()` never gives way.
- `metalYields(floating:)` for a tip or readout that floats over its object. It isn't held to the object's width.
- `metalYields(atMost:)` for a menu or a label with a limit of its own.
- `metalScrollsWhenTight(in:)` for a row of controls that can have more than fits.
- `metalScrollsWhenTall(atMost:)` for a dialog's body or a list that can be taller than its place. It cuts nothing
  while everything shows. A `List` or a `TextEditor` inside it needs a height of its own.
- They take one view. A slot a host fills may hold several or none, so leave its layout alone.

A recipe answers zero or nothing for a name it doesn't have. Three sunk fields and two focus rings were never drawn
because of that. A debug build now prints the name, so read what the tool prints as well as its pictures.

On the web `dir="rtl"` turns the layout round. The arrow keys follow only when the app is wrapped in `DirectionProvider`,
which this package exports: Base UI asks it and not the page. A slider asks the page itself. To check a page, load it both
ways: everything but words, code and canvas should sit at the mirror image of its usual place.

In an app that reads from right to left SwiftUI turns rows, offsets, positions and shapes round, and still measures from
the left. Put `metalFromLeft()` on whatever is drawn at a measured place: a frame, an anchor, a click. Put it on what no
script turns round either: a tick, a drawing, code, a size such as 320 × 200, a row of keys such as ⌘ K.

For lists chosen by value, `metalApart(by:)` gives every entry a name of its own. A `ForEach` keyed by the value
itself drops rows in a lazy stack without a word.

`e2e/break/swift/` is the tool for these.

## When you add or change a component

1. Use the helpers above from the start.
2. Add its hard values and one play to `e2e/break/`, and a line for the SwiftUI one to
   `e2e/break/swift/Cases.swift`. Run both for that component.
3. If a shared class changed, run the page sweep. On 31 December our own fixes cut words on seven pages,
   and only the sweep showed it.
