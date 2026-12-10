# React Plumber on MetalUI: what it gets wrong

MetalUI adopted React Plumber 0.10.0 on 2026-12-10 (the library at `packages/metalui`, the docs site at `apps/docs`).
The owner asked for its findings to be fixed by Plumber itself, every fix proven, and everything Plumber gets wrong
written down, so Plumber can become the most accurate tool of its kind. This file is that list. Each entry says what
Plumber did, what is true instead, how we know, and how many findings it touches.

How findings are judged: every site is read against the code; a class is checked against the stylesheets the app
loads, the code and tests that look it up, and the CSS the docs build ships; a hover or focus finding against the
rule it sits in. Fixes are proven on vm-agent by fingerprinting every element's computed style (and ::before, ::after
and its box) on every docs page in both colourways, before and after, plus a full-page pixel comparison.

## Accuracy by rule (judged so far)

| Rule | Sites | Right | Wrong | Notes |
|---|---|---|---|---|
| `existence/dead-class` | 962 | 56 | 906 | 857 are names used on purpose (below); 47 are styled by nested CSS; 2 are object keys |
| `dead/*` `--mu-*` variables in the library | 82 | 26 | 13 | 13 are read by the library's code at runtime; 43 feed published utilities the library itself does not use (B) |
| `dead/*` tokens in the library's theme | 917 | 0 | 327 | 327 ship in a class built from them; the other 590 are unused inside the library but published for apps (section B) |
| `habits/hover-gate` | 112 | 112 | 0 | every ungated `:hover` in hand-written CSS, and none missed |
| `provenance/elevation` in the site | 196 lines | 52 | 67 | 67 are aliases (13); 77 are rings, real drift in the wrong family (24) |
| `provenance/z` in the site | 61 | 61 | 0 | every literal z-index above 1 (the project's own rule), and none missed |
| `provenance/*` in the library | 1,738 | 0 | 1,738 | all inside generated token files (below) |
| `provenance/type` in the site | 134 lines | 134 | 0 | right that they are off the scale it knows; that scale has no sizes (18), and 20 match a real type style exactly |
| `provenance/opaque-inline` | 242 | 242 | 0 | all runtime expressions, as it says; but counted as debt (12a) |
| `security/dom-sink` | 9 | 9 to review | 0 | none is a bug: escaped first, generated, or test-only (below) |
| `ownership/*` in the library | 40 | 4 | 36 | 36 size a part from the part's composer, which is how the system is built (E) |

## Wrong findings

### 1. Generated token files are judged as if they used tokens

The library's raw colours, shadows, type and timings are defined in `src/components/tokens.css` and
`src/components/theme.css`, both generated from `tokens/tokens.json`, and in the generated icon stylesheets. Plumber
reports the values inside them as raw values that should be tokens. In the library that is every provenance finding:
colour 710 of 710, elevation 415 of 415, type 192 of 192, motion 421 of 421 (369 in `icons.generated.css`).

These files are where the tokens are made. They cannot use tokens, and the project forbids editing them by hand.
`plumber init` read `theme.css` for the decisions (`--color-*`, `--radius-*`, `--spacing-*`) but not the `--mu-*`
layer in `tokens.css` that those decisions point at, so the definitions look like loose values.

**Should:** treat a file that declares the decisions (and files marked generated, or matching `*.generated.*`) as the
token source, not as a consumer.

### 2. Classes styled inside nested CSS are reported as dead

47 classes are styled in `theme.css`, but only inside CSS nesting, and Plumber does not see them:

- `& .mu-cue { … }` and `& :is(.mu-button, .mu-toggle) { … }` inside an `@utility` block (theme.css lines 1692, 2372)
- `.mu-slider-control { … }` nested without `&` (line 2627)
- `.mu-folder:hover & { … }` with the `&` after the class (line 3132)

Plumber reads plain top-level selectors and `:is()` lists in hand-written CSS (for example `.layers-scene :is(.mu-region-name, …)`).

**Should:** index classes in nested rules, at any depth and in any position relative to `&`.

### 3. Part names and hook classes are reported as dead

MetalUI puts a stable `mu-*` name on every part (`mu-chip`, `mu-link-line`, `mu-accordion-panel`) beside the
utilities that style it (`mu-link-line link-line`). Hosts, tests and the agent guides find parts by these names. 555
findings are such names that no stylesheet styles, and 302 more are names that code or tests look up
(`querySelector`, `closest`, Playwright locators), for example `mu-accordion-item`, `date-cue`.

Plumber offers "did you mean" replacements for them: `mu-chip` → `mark-chip`, `mu-combobox-list` → `combobox-fit`,
`mu-accordion-panel` → `accordion-panel`. Taking one removes the part's public name and adds a different class with
its own styles: a visible change and a broken host selector at once.

**Should:** not call a class dead when code or tests in the project select it; and never offer a rename for a class
that has no near-identical spelling of a real utility. A project-wide prefix for part names (here `mu-`) could be a
setting, or inferred when most such classes share it.

### 4. Object keys are read as class names

In `packages/metalui/src/components/sheet/sheet.tsx:27-28`, `const POPUP = { right: '…', bottom: '…' }` is a record of
class strings keyed by side. Plumber reports `right` and `bottom` as dead classes and suggests `bottom-0`.

**Should:** read only the values of such records as classes.

### 5. Replacements for dead classes that change something else

Where a class truly does not exist, some suggestions are wrong:

- `font-inherit` → `text-inherit`: the element already has `text-inherit`, and `font: inherit` is already set by
  the theme's nested rule. The right fix is to delete the class.
- `rounded-mu-space-3` → `inset-mu-space-0`: a different property altogether.
- `text-ink-dim` → `text-ink!`: a different colour, and `!important` added.

**Should:** suggest only replacements for the same property, and say when deleting is the fix.

### 12. Tokens used through `@theme inline` utilities are reported as unused

The library's theme declares its tokens in `@theme inline` blocks, so Tailwind copies each value into the class and
the variable never appears in the built CSS. Plumber reports 327 such tokens as "never used in your source", though
a class named after each ships in `dist/styles.css` with the token's exact value: `--spacing-accordion-trigger-height`
makes `.h-accordion-trigger-height{height:var(--mu-r-accordion-trigger-height)}`, used at `accordion.tsx:24`;
`--radius-surface-radius-card` makes `.rounded-surface-radius-card`, used at `card.tsx:22`. `plumber why` on the first
says "632 spacing tokens are never used in your source".

**Should:** count a token as used when a class the source uses resolves to it, inline or not.

### 13. A local alias of a token is reported as a raw value

The docs site's stylesheet names the library's tokens locally: `--raise: var(--mu-raise)`, `--green-deep:
var(--mu-green-deep)`, `--bw-cap-ink` → `--mu-ink`. The theme declares the same values as decisions
(`--shadow-raise: var(--mu-raise)`, `--color-green-deep: var(--mu-green-deep)`). Plumber does not follow the alias:

- 109 shadow findings say `var(--raise)` "isn't one of your shadow tokens" (`kds.css:102`, `:124` and on);
- 8 colour findings say `var(--bw-cap-ink)` is "a raw colour";
- 69 findings put `var(--green-deep)` under "colour values match tokens but don't use them";
- 30 more shadow lines use `var(--btn-sh)`, which is `var(--mu-btn-sh)` (`kds.css:5`), and 5 x-ray rings use
  `--ed-chip-guide`, which is the library's guide green in Bone and `--green-deep` in Graphite.

Of the site's 196 distinct shadow lines, 67 are a whole-value alias like these.

**Should:** resolve custom properties through the project's own aliases before judging, and if an alias is debt,
report the alias's definition once, not each use.

### 14. The motion-tier rule calls system springs raw and offers another component's timing

`--mu-spring-release-d` is one of the design system's named springs (`tokens/tokens.json`, `springs`). Plumber calls it
"a raw motion token; use a named one" at 27 places in the site's report (the theme's accordion panel, attachment,
toast deck, sheet, sidebar and 15 more utilities, and two lines of the docs chrome), and offers
`--mu-r-icon-button-tool-transition` as the replacement everywhere: a whole `transition` shorthand that belongs to
one icon button. The theme already has the named form, the `duration-release` utility. Taking it would replace a duration with
a shorthand and tie unrelated parts to one button's timing.

Where a line holds a literal `.4s` (`kds.css:555`, `kds.css:746`), the finding is titled "`--mu-waiting-show-delay`
is a raw motion token", naming a token the line does not use (it matched the value, 400 ms), and offers the spinner's
`--mu-r-spinner-self-delay`.

**Should:** treat a system's own named motion tokens as named; never offer a component's private (`-r-`, recipe)
token outside that component; never offer a shorthand for a single property; name the value the line holds.

### 15. The site's font token is mistaken for Tailwind's default

`--sans: var(--mu-sans)` (`kds.css:38`) and `--mono: var(--mu-mono)` (`kds.css:24`) are reported as using
"Tailwind's default font (`--font-sans`)". `--mu-sans` is MetalUI's own font stack, defined in `tokens.css`; nothing
here reads `--font-sans`.

### 16. A group's title can describe another site

Findings are grouped and each group has one title. Some titles name a property or value the site does not have:
`Radius.tsx:127` sets `border` under "This padding is computed at runtime"; `Sizing.tsx:56` sets `borderRadius` under
"This padding-inline is computed at runtime"; the `.4s` sites above are titled with a token they do not use.

**Should:** title each site with its own property and value.

### 17. A per-element custom property is called a raw colour

`.rx-tint { background: var(--c); }` (`kds.css:514-515`): `--c` is set on each swatch at runtime. Plumber says
"`var(--c)` is a raw colour". It is a value Plumber cannot see, which it reports correctly elsewhere as
`provenance/opaque-inline`.

### 18. The type scale it inferred has no sizes

MetalUI's type scale is 13 `font` shorthands in `tokens.css` (`--mu-type-display: 600 18px/24px var(--mu-sans)`) and
75 `type-*` utilities in `theme.css`. `plumber init` took the type decisions from `--font-*` (1 token) and
`--tracking-*` (42) only. So the site's 134 type lines are judged against a scale with no sizes, weights or line
heights: "font-weight 600 isn't on your type scale", with nothing offered. 20 of those lines equal a type style
exactly (`font: 600 18px/24px var(--sans)` at `kds.css:108` is `--mu-type-display`), and the fix is to use it.

**Should:** read font shorthand tokens and `type-*` style utilities as the type scale, and offer the exact match.

### 19. More replacements that change the meaning

- `mu-dialog-title`, the dialog title's part name, → `m-dialog-width`: a margin made from the dialog's width.
- `group-data-checked:recipe-status-led-live`, the lit state of a status light, → `…recipe-status-lamp-off`: the
  opposite state.

### 20. `plumber fix` never writes recorded debt

The owner asked for Plumber to fix MetalUI's debt itself. It cannot: `plumber fix` keeps only the places that are
not in the ledger (`newSites` in `dist/surfaces/sites.js` drops every site whose ledger status is not `new`), so for
recorded debt it always ends with "None of the places of … can be rewritten automatically. Change them by hand". We
ran it on every docs-site finding that offers a token or a replacement, 129 of them: 81 reached the fixer and all 81
refused, with no file changed; the other 48 were stopped once the source showed the outcome (the first 117 attempts
never reached the fixer, see 23). Each refusal still reads the whole project first: 52 s on the laptop, 23 s on an
idle 8-core server. Together with 9 (agent output lists only new findings), Plumber has no path for paying down debt:
the ledger can only shrink by hand edits followed by `ledger --ratchet`, which is how the 28 entries fixed so far went.

For new drift the fixer does write. A probe stylesheet with `color: #3FB97B` got `Apply: npx plumber fix
029186e69393 --token <…>` from `check --agent`, and `plumber fix 029186e69393 --token=--color-button-link-ink`
rewrote it to `var(--color-button-link-ink)`, with an undo id.

**Should:** let `fix` take a debt key, at least with a flag, so a team can pay down its ledger through the same
checked writer; or say in the help and in the error that it only fixes new findings.

### 21. Token suggestions are the nearest number, from any token

For the docs site's own findings that come with suggested tokens (96 provenance findings), the first suggestion, which
the fix bar would take, never has the value the line holds, and mostly belongs to another component:

- colour, 57 findings: 0 the same value; 43 are another component's private recipe colour (`#38383C` →
  `--color-status-ink-off`, the status light's off ink; `#E6594E` → `--color-draw-ink-red`), 3 more another
  component's own (`text-black` → `--color-pastbanner-engrave-lip`, 60% black);
- spacing, radius, motion and the rest, 39 findings: 0 the same value; 40 of 96 overall point at a private token of an
  unrelated component (`border-radius: 28px` → the folder back's 26px; `-left-27` → the compact button's height);
- across properties: `fontSize: m.fontSize * 1.55` → `--tracking-button-compact-tracking` (a letter-spacing);
  `top-[100px]` → `--spacing-surface-radius-pill` (a corner radius, 99px);
- computed values: `borderRadius: R`, `top: HH * 0.64` and `top: (WH * m.top) / 100` are given fixed tokens, which
  would replace a calculation with a constant;
- motion: the home button's 6 s glint loop → `--mu-toast-undo-ms` (5000 ms, the toast's undo window).

Taking any of these changes what the page shows. A suggestion that changes the value is a design decision, and the
person should see the difference before taking it.

**Should:** offer only tokens of the same property and family; never a component's private (recipe) token outside it;
never a token for a computed expression; and when no token has the value, say so and show the difference.

### 24. A ring is reported as elevation, and one shadow counts twice

Of the docs site's 196 distinct shadow lines, 77 are rings only: `0 0 0 .9px var(--mu-presence-guide)`, spread with no
offset and no blur. They are outlines, the x-ray's "this is what you point at" guide, and do not raise anything. They
are real drift, though: the guide ring is drawn at nine widths (0.5, 0.6, 0.75, 0.8, 0.9, 1, 1.1, 1.5 and 2 px)
across the specimens, and Plumber's message ("isn't one of your shadow tokens") does not say so. Ten of the 77 are a
ring's transparent resting state, kept so it can fade in.

46 hand-made shadow lines are reported twice, once as `provenance/elevation` and once as `provenance/color` for the
`rgba()` inside them, so the debt count holds each one twice.

The other 52 shadow lines are right: shadows made by hand in the site's chrome instead of from the library's material
recipes.

**Should:** treat a spread-only shadow as a border or outline, judged by its width and its colour; report one finding
per shadow, with its colours inside it.

### 25. Any value some component uses counts as on the scale

MetalUI's spacing scale is 14 steps (`--mu-space-*`: 0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80 px). Plumber's
spacing scale is every `--spacing-*` token in the theme, 873 of them, which resolve to 113 distinct pixel values and
cover 33 of the 41 whole pixels from 0 to 40. Ten tokens are 15 px, among them `--spacing-toolbar-tool-radius`, a
corner radius published in the spacing namespace. A probe with `padding: 15px` in a stylesheet, `margin: '15px'`
inline, `p-[16px]` and `rounded-[11px]` produced no finding at all; only its colour was reported.

**Should:** take the scale from the tokens the project names as its scale (`--mu-space-*` here, or what `init`
asked for), not from every value a component's private recipe happens to use.

### 26. The "match tokens" group cannot be fixed by its own key

`check --json` puts colours that equal a token in one group, `by-value:color` ("309 colour values match tokens but
don't use them"). `plumber fix by-value:color` answers "has no token close enough to write", for a group defined by
an exact match, with or without `--token`. `check --agent` instead lists each new place on its own with a short key
(`Apply: npx plumber fix 4cce3af27c4a`), and `plumber fix 4cce3af27c4a`, run as printed from the app's folder seconds
later, answers "No problem group is called "4cce3af27c4a" now". The probe's exact match `#3FB97A` was offered
`--color-button-link-ink`, the link Button's private ink, and told to use `decoration-button-link-ink` or
`text-decoration-color` for a `color:` line; the library's public token with that value is `--mu-presence-guide`.

**Should:** give the per-place finding and the group the same key in both commands, and write an exact match
without asking. A public token should win over a component's private one.

## Tool behaviour

### 6. The overlay collides with the page's own roles

On the dev server the overlay adds a dock with `role="toolbar"` (named "React Plumber") and a live region with
`role="status"` to every page. Any test or script that asks for the page's toolbar or status finds two; seven of
MetalUI's browser tests failed this way. There is no documented switch to keep the overlay out of a test server;
MetalUI now leaves `plumb()` out of the Vite config when `METALUI_E2E` is set.

**Should:** keep the overlay out of the page's accessibility tree until it is opened (or out of automated browsers,
`navigator.webdriver`), and document an option to turn it off.

### 7. The overlay says "Checking this page…" while the server is not ready

For about a minute after the dev server starts, the overlay's page, places and batch requests get `503` and the bar
shows "Checking this page…" with no count and no reason. `/__plumb/health` already says `ready` when it is.

**Should:** say it is still reading the project, and retry when ready.

### 8. `--family` does not filter JSON output

`plumber check --debt --family color --json` returns all 1,779 library findings across every family.

### 9. An agent cannot get fix keys for recorded debt

`plumber check --debt --agent` prints "0 new" and nothing else: agent output covers only new findings, so the
`plumber fix <key>` path the agent rules recommend cannot be used to pay down the ledger.

### 10. The site's ledger counts the library's debt again

The docs site imports the library from source, so its ledger also records findings in `packages/metalui/…` files
(for example the dead classes in `calendar.tsx`, `table.tsx`). The same debt is counted in both ledgers.

### 11. The site's config says it found no components

`apps/docs/plumber.config.ts` was written with "Components: 0 found", though the site has components in `src/ui`,
`src/blocks` and `src/pages`.

### 12a. Values it cannot check are recorded as debt

All 242 `provenance/opaque-inline` sites in the docs site are runtime expressions (`borderRadius: R`, ternaries,
template strings), and Plumber says so: "computed at runtime, so it can't be checked". The ledger still records 243
of them as `debt`, so the debt count includes values nobody has judged.

**Should:** keep "can't check" out of the debt count, or count it on its own line.

### 22. `why` does not know the keys that `check --json` prints

`check --debt --json` names the `DialogXray.tsx:269` finding `9cc7c98d…4862c`. `plumber why 9cc7c98d…4862c` answers
"No matching finding, declaration or ledger entry". The same finding is found by its ledger key,
`provenance/spacing:div:top:top: dy@src/ui/xray/DialogXray.tsx#DialogXray`, which the JSON carries only inside
`sites[].ledger.key`. `plumber fix` does accept the hashed key.

**Should:** accept every key the tool prints, in every command.

### 23. Token names start with dashes, and `--token <name>` reads them as options

`plumber fix <key> --token --spacing-checkbox-ghost-radius` stops with "Option --token needs a valid value". Every
token name in the JSON's `decisions[].name` starts with `--`, and the help shows `--token <name>`. Only
`--token=--spacing-…` works. Our first run of all 129 fixes passed tokens the first way, so 117 of them never reached
the fixer; that part was our harness, and the run was repeated.

Plumber's own hints print the broken form: the refusal for a wrong token ends with `→ plumber fix <key> --token
${choices[0]}` (`dist/cli-apply.js`), and `check --agent` prints `--token <--color-a|--color-b>`.

**Should:** accept a token name after `--token` even when it starts with `--`, and print `--token=<name>` in its hints.

## How a design system and its consumers work

A design-system team publishes tokens, components and part names; consumer teams build products on them and may not
change them. MetalUI has both in one repository: the library is the design system and the docs site is a consumer.
Plumber treats each as a self-contained app, which goes wrong in these ways.

### A. The design system's token source is judged as a consumer

See 1. The files that define the system are the one place raw values belong.

### B. Published tokens are called dead when the design system itself does not use them

The library ships `theme.css` so apps can build with its tokens. 590 of the tokens Plumber calls unused are unused
inside the library (for example `--color-avatar-ring-ink`, `--container-measure`), but they are part of what the
library publishes. Whether a published token is dead depends on its consumers, which Plumber does not look at.

**Should:** treat a package's exported token files as public API: report their unused tokens apart from debt, or
check usage across the consumers it can see (here, the docs site in the same workspace).

### C. Part names are public API

See 3. A design system's stable class names are how consumers and their tests find a part. Calling them dead, and
offering to rename them, would break consumers the design-system team cannot see.

### D. The consumer's ledger holds the design system's debt

3,855 of the docs site's 5,483 recorded debt entries (70%) are in the library's files: 2,296 provenance, 982 unused
tokens, 545 dead classes. The consumer team cannot fix those; the design-system team already sees them in its own
ledger. The site's own debt is 1,628 entries.

**Should:** judge a consumer only on its own files, and read the design system's files only to resolve its tokens,
components and classes.

### E. Component overrides are caught inside the design system and missed in the consumer

The same snippet, a `Button` with `className="px-0! bg-transparent shadow-none"`, checked with `plumber check --stdin`:

- in the library (`--root packages/metalui`, importing `../button/button`): 4 findings, `ownership/Button`, with the
  Button's own variants offered as the fix;
- in the docs site (`--root apps/docs`, importing `@unlocalhosted/metalui`): 0 findings.

This is backwards for a design system. Inside the library the team is composing its own parts: 36 of the 40
`ownership/*` findings there size a part (Surface, Well, Glass face, Label, Chip, Mark, Kbd) from the composer's own
tokens, which is what `docs/COMPOSITION.md` says parts are for ("has a look but no job; never used alone"). The other
4 force a component's look from outside (`px-0!` on the button group's Button, `data-flush:not-hover:bg-transparent` in
the island) and are worth fixing. A consumer
overriding a published component's colour or padding is the case the rule exists for, and the one that breaks when the
design system changes. The site's config also says "Components: 0 found" (11).

**Should:** resolve a consumer's imports of the design system (package name, workspace link, or bundler alias) to its
components, and apply ownership to them; weigh ownership inside the design system's own source lower, or not at all.

The site also reaches into a component's private recipe from a stylesheet. The home page's call to action
(`.landing-cta`, `kds.css:670-681`) sets five of the Button's private tokens, `--mu-r-button-primary-ink`,
`-background`, `-shadow`, `-pressed-background` and `-pressed-shadow`, to its own red gradient and shadows. Plumber
reports those lines as a raw shadow and raw colours. It never says that `--mu-r-*` names belong to the Button, which
is the part that breaks when the library renames or retunes its recipe.

**Should:** know which tokens are a component's private recipe (`--mu-r-<component>-*` here) and report a consumer
that sets one as an ownership finding.

### F. Dangerous-looking code that is safe

The 9 `security/dom-sink` sites are right to review once, and none is a bug: the code card (`tintCode`) and the docs
highlighter escape `& < > " '` before adding markup; the icons insert the catalogue's own drawing with the title's
`<` and `&` removed; the feelings composer inserts a drawing it composes; `new Function` in the x-ray snippet runner
is called only by the browser tests, to prove copied code runs. Plumber could see the escape that precedes the first
two.

## Still to judge

The site's colour, shadow, spacing and radius findings without suggestions, focus-outline (75, by focusing each element),
and every fix Plumber offers (129, running).
