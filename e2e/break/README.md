# Breaking the components on purpose

This folder tries to break every component. It isn't a test suite: nothing runs it on its own, and
Playwright doesn't pick it up. Run it when you add a component, or change something many of them share.

What a component has to survive is written in `docs/ROBUSTNESS.md`.

## What it does

- **Values** (`inputs.tsx`, `rest.tsx`): mounts each component in a 320 px place with hard values. Those are
  a 240-letter word, several sentences, emoji, right-to-left text, markup, nothing at all, numbers that
  aren't numbers, limits the wrong way round, dates that don't exist, and the same id twice.
- **Use** (`gremlin.tsx`): clicks, types, drags, pastes, scrolls and re-renders each component at random.
  Some hosts keep each change, some refuse it, and some swap in a value nobody asked for. A seed
  always plays the same run, so a failure can be repeated.
- **Pages** (`sweep` in `rig.tsx`): opens docs pages and lists words that are cut off. A fix that is too
  eager shows up here.

It reports crashes, React's warnings, `NaN` or `undefined` on the page, anything that runs past its place,
words cut without an ellipsis, and layers left behind. It can't judge meaning: a wrong label, lost focus or a
picture that never loads looks fine to it. Read the component too.

## Running it

Start the docs site, open `/components/rule` (a quiet page), and use the browser's console:

```js
const b = await import('/@fs/<path to this repo>/e2e/break/run.ts');
const r = b.start();              // or b.start(/^Slider/) for one component
r                                 // look again until r.done is true: about a minute and a half
await b.sweep(['/components/slider', '/blocks'], { width: 1280 });
```

The tab has to be in front, or the browser slows its timers down.

It never holds Alt. On the docs site Alt and a double click open the style editor, which writes to source
files. While the random part runs, only GET requests leave the page. Look at `git status` afterwards anyway.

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
