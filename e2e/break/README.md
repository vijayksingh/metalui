# Breaking the components on purpose

This folder tries to break every component. It isn't a test suite: nothing runs it on its own, and
Playwright doesn't pick it up. Run it when you add a component, or change something many of them share.

What a component has to survive is written in `docs/ROBUSTNESS.md`.

## What it does

- **Values** (`inputs.tsx`, `rest.tsx`, `parts.tsx`): mounts each component in a 320 px place with hard values. Those are
  a 240-letter word, several sentences, emoji, right-to-left text, markup, nothing at all, numbers that
  aren't numbers, limits the wrong way round, dates that don't exist, the same id twice, and layers taller than
  the window.
- **Use** (`gremlin.tsx`, `parts.tsx`): clicks, types, drags, pastes, scrolls and re-renders each component at random.
  Some hosts keep each change, some refuse it, and some swap in a value nobody asked for. A seed
  always plays the same run, so a failure can be repeated.
- **Pages** (`sweep` in `rig.tsx`): opens docs pages and lists words that are cut off. A fix that is too
  eager shows up here.

- **Right to left** (`mirror.mjs`): loads each component page from left to right and from right to left, and lists
  what isn't at the mirror image of its usual place. `node e2e/break/mirror.mjs switch` with the docs site running.

It reports crashes, React's warnings, `NaN` or `undefined` on the page, anything that runs past its place,
words cut without an ellipsis, and layers left behind. It can't judge meaning: a wrong label, lost focus or a
picture that never loads looks fine to it. Read the component too.

It can't miss what it never mounts either. On 1 January a count of the package's exports against the names in these
files found 23 parts with no try, toasts, forms and right-click menus among them. Do that count when you add an export.

## Running it

Start the docs site, open `/components/rule` (there is no such page, so nothing else moves), and use the browser's
console:

```js
const b = await import('/@fs/<path to this repo>/e2e/break/run.ts');
const r = b.start();              // or b.start(/^Slider/) for one component
r                                 // look again until r.done is true: about a minute and a half
await b.sweep(['/components/slider', '/blocks'], { width: 1280 });
```

The tab has to be in front, or the browser slows its timers down.

It never holds Alt. On the docs site Alt and a double click open the style editor, which writes to source
files. While the random part runs, only GET requests leave the page. Look at `git status` afterwards anyway.

## How it feels

`feel.tsx` uses components one step at a time and writes down everything that moves: when it starts, how long it is felt
and how far it swings past its place. The rules it checks against are in `docs/FEEL.md`.

```js
const f = await import('/@fs/<path to this repo>/e2e/break/feel.tsx');
f.table(await f.feel(/^Menu/));   // one line for each step
```

Run it in a window that is in view. A hidden tab draws about once a second and every start time comes out wrong. It can't
hover or hold `:active`, so use a real mouse for those.

## SwiftUI

`swift/` does the same for the SwiftUI components on a Mac. `Cases.swift` holds the hard values, one component
to a line. `Break.swift` shows each one in a 320 point place off screen, measures it, takes its picture and then
clicks and types in it at random. A try that crashes, stops for ten seconds or takes two gigabytes is written
down, and the run goes on from the next one.

```bash
sh e2e/break/swift/build.sh
```

compiles it against the library `swift build` last made. It doesn't build the library, and it isn't part of the
package people install. Then:

```bash
e2e/break/swift/work/break test-results/break-swift
```

`--only "Tree /"` runs one component. `--lane 0/3` runs every third try, so three can go side by side. `--seed` and
`--steps` change the clicks, `--after` takes the picture after them, and `--graphite` uses the dark colourway.

`--sheets` puts the pictures on pages of twenty, with a red line at the edge of each place. Look at them. A label
cut in the wrong place measures fine, and so does a meter with every lamp lit for a value that isn't a number.

`--rtl` lays every part out as in an app that reads from right to left. Compare the pages with the usual ones: a ring, a
menu or a tip on the wrong side, a tick drawn backwards, digits or keys in the wrong order.

`--screen` takes the picture from the window server, which is what a person would see. The usual picture asks each view
to draw itself, and a scroll view leaves out what passes its edge. Lines that start with "MetalUI:" are the library
speaking: a value it replaced, or a style name its recipe doesn't have.

The "Alike" tries give rows with different names one id, and report a name that isn't in the picture. Add `shows:`
to any try whose words have to be there: a dropped row looks tidy, and it was passed three times by eye.

To see what a change did to ordinary words, build it before and after (`build.sh before`), run both with
`--only "Ordinary /" --settle 0.8`, and add `--against <the other folder>`. It lists the pictures that differ.

Links go nowhere and the drop zone isn't clicked. Those are the two things here that act outside the program.

## Adding a component

Add its hard values to `rest.tsx` and one entry to `plays` in `gremlin.tsx`. Give the entry a `render` that
changes with its third argument, so props change while the component is in use.

## What it still reports, on purpose

| Case | Why it stays |
| --- | --- |
| Colour, date and number cues given a bad value | The one console warning that says so |
| Ink and width picks on their own | They only work inside a toolbar, and the error says that |
| Menu with words for a trigger | A trigger has to be a button. Base UI's warning says so |
| Hover engraving, size readout | They float beside their object, outside the box the rig measures |
| Choice cue with a long word | The pointed end of its tag is drawn 4 px past the words |
| Checkbox beside a long word, table row key, sparkline end dot | The rig's own label, its own key, and a 3 px dot on the line's end |
