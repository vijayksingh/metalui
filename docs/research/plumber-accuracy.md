# React Plumber on MetalUI: what it gets wrong

MetalUI adopted React Plumber 0.10.0 on 2026-12-10 (the library at `packages/metalui`, the docs site at `apps/docs`).
The owner asked for its findings to be fixed by Plumber itself, every fix proven, and everything Plumber gets wrong
written down, so Plumber can become the most accurate tool of its kind. This file is that list. Each entry says what
Plumber did, what is true instead, how we know, and how many findings it touches.

How findings are judged: every site is read against the code; a class is checked against the stylesheets the app
loads, the code and tests that look it up, and the CSS the docs build ships; a hover or focus finding against the
rule it sits in. Fixes are proven on vm-agent by fingerprinting every element's computed style (and ::before, ::after
and its box) on every docs page in both colourways, before and after, plus a full-page pixel comparison.

## React Plumber 0.11 against this list

Checked 2026-12-11. On the same commit, `check --all --json` was run under 0.10 and then 0.11 for both apps. `init`
was run fresh under 0.11 (no config, no ledger), and the configs were put back afterwards. The second project was
rebuilt with one probe per entry, plus an `AGENTS.md`, a `src/ui` folder, a hook class selected from `e2e/` and a file
headed "Generated … Do not edit". The entries below are as they stood under 0.10; this table says what 0.11 did to each.

| Entry | Under 0.11 | How we know |
|---|---|---|
| 2 `@utility` nesting, 4 object keys | fixed | second project: `cue-md`, `right` and `bottom` no longer reported; MetalUI: none left |
| 3, C part and hook names | fixed by setup, in part | fresh `init` on the library writes `markers: ['mu-*']` ("368 of the 369 class names nothing styles start with mu-"); with it, the library's dead classes fall from 905 to 1. The one left, `date-cue`, is selected only by a test in `e2e/` outside the package, and `classList.contains('js-open')` is still missed. A test in the project's own `e2e/` is seen. The prefix is proposed only when 20 or more unstyled classes share it, so the second project's `ui-badge` and `ui-panel` stay reported |
| 9 `--debt --agent`, 20 `fix` and debt | fixed | `check --debt --agent` lists 580 debt groups on the site; `fix <key> --debt --token=<name>` wrote `280ms` → `var(--mu-spring-chrome-d)` in `catalog-transition.css` (reverted after) |
| 10, D two ledgers | fixed | the site counts "3,414 places judged by another package's config" apart; no site finding sits in a library file |
| 11 "0 components" | fixed, in part | fresh `init`: "Components: 375 found in src/ui, src/app, src/blocks, 262 more from @unlocalhosted/metalui". `src/app` is the app's shell and router, not components. In the second project, 2 components in `src/ui` used from 3 files were not found: a folder needs 3 components |
| 12 tokens used by sizing utilities | fixed | second project: `--color-zring`, `--color-zshadow` and the sizing tokens count as used; library: `--spacing-accordion-trigger-height` no longer dead |
| 12a runtime values | fixed | "Not judged: 242 values computed at runtime (242 of them recorded in the ledger)", on its own line |
| 13 local aliases | fixed, 2 left | site shadow findings 612 → 54; 2 still name `var(--raise)` or `var(--btn-sh)` (`kds.css:102`, `button-workbench.css:76`); second project: none |
| 15 font token | fixed | no "Tailwind's default font" finding; the 5 left are `font-semibold` and similar, where the site's theme sets no weights |
| 16 group titles | fixed, in part | titles now list each property ("padding, padding-inline, border, …"); a literal that equals a token is still titled with the token's name (14) |
| 17 `var(--c)` | fixed, in part | counted as "a variable with no value in your CSS"; `var(--c-g, var(--c))` (`kds.css:515`), set from code, is still reported as never defined |
| 22 `why` keys, 23 `--token --x` | fixed | `why <hash>` answers; `--token --spacing-pad2` is accepted; hints print `--token=<…>` |
| 24 rings | fixed | own rule, one line per ring: "a ring; rings use 11 widths (.5px, .6px, .75px, .8px, .9px, …)"; a hand-made shadow is no longer counted again as a colour |
| 27 silent value change | fixed | `fix` refuses without `--token` and says "13px → --spacing-qgap, which is 8px"; with `--token` it prints old and new |
| 28 ring on a parent | fixed, in part | `card.tsx` and the second project's `.card2` no longer flagged; `check --page` now presses Tab. The code check still misses a ring drawn by `:focus-within` in another component, and its outline count rose (library 32 → 48 at `init`) because it reads more class strings |
| E consumer overrides | fixed, with new wrong ones | the site now gets 72 override places; the second project's npm `Button` gets 4. The 8 on the landing page's call to action, which set the Button's private `--mu-r-button-*` tokens, are the case E asked for. 29 more give a part (Surface, Well, Row, MarkLine, Skeleton text) the text colour or type of the place it sits in, which is how MetalUI's parts are meant to be used (entry E's convention, now in the consumer too); 3 apply the Button's own pressed recipe on its docs page. Not judged one by one |
| Proposal 8, written rules | done | fresh `init` turns on 11 habits, each with the line that says it (`../../docs/CSS_HABITS.md:42 says it: Safe-area insets have a fallback`). The second project's `AGENTS.md` turned on 2 of its 3 rules; the safe-area line was not matched |
| 1, A generated files | in part | the library is told "2,564 places with findings are in 4 generated files … Fix them in what generates the file", and `check --agent` asks it as a question; the findings are still counted. `init` still registers no `--mu-r-*` spacing or colour |
| 26 exact match | in part | `check --agent` prints `Apply: npx plumber fix … (keeps every value as it is)`, and `plumber fix` then refuses the same key: "Not written: each of these changes the page or needs a choice … #2564eb → --color-badge-ink (the same value)". All 5 such offers on the site behave this way |
| B published tokens | in part | a setting exists (`decisions.<family>.exported: true`); nothing infers it from the package's exports |
| 5, 19 renames | open without `markers` | `mu-chip` → `mark-chip`, `mu-dialog-title` → `m-dialog-width` still offered |
| 8 `--family` JSON | fixed, then undone by the cache | the first run returns only colour debt (3); the same command again returns 8 families and 22 findings, served from the cache without its filters (neon found it in `cli.js`) |
| 14 motion tier | open | the same 5 sites: `--mu-spring-release-d` "is a raw motion token", `.4s` titled `--mu-waiting-show-delay` |
| 18 type scale | open | fresh `init` still takes type from `--font-*` and `--tracking-*` only |
| 21 suggestions | open | `border-radius: fh / 2` → the checkbox's 3px radius; `1px` → a 0.8px dot radius. Of the 5 value-keeping offers on the site, 4 tie a line to another component's private token: the copy button's background to the tool strip's hover, the hover card's ink to the past banner's, page transitions to the "perfect" mark's hold time, the x-ray overlay's z-index to the tooltip's |
| 25 scale | in part | fresh `init`: spacing is all 873 `--spacing-*` tokens; `.row { padding: 15px }` still passes because one private token is 15px. A token read in one component file no longer counts outside it, which is why `72px`, `1px` and `21px` are new on the site; a private token read from CSS, or not read at all, still counts |
| 6 overlay roles, 7 warm-up | 6 in part, 7 not retested | `PLUMBER=off` keeps the overlay out of a dev server (`dist/hosts/vite.js:24`), undocumented in the README; the dock still has `role="toolbar"` and is hidden at rest only by opacity, so it stays in the accessibility tree |

### New in 0.11

**N1. Upgrading turns the check red.** With no code change, 0.11 reports 130 new findings on the site and 214 in the
library, and marks 279 and 804 ledger entries stale. Of the site's 130, 72 are the new override check, 35 were already
recorded at the same line under an older rule name (31 are z-index findings that moved from `provenance/z/by-value` to
`provenance/z`), and 23 were not flagged before (seven `72px`, off MetalUI's 14-step scale, are right). Of the
library's 214, 101 were recorded at the same line before. The changelog says "Recorded debt follows a finding to its
new rule"; these 136 lost their ledger entry in the rename. A team that upgrades gets a failed CI run and has to re-record its ledger, which
mixes renamed debt with real new findings.
*Should:* carry a ledger entry across a rule or key rename, and say on upgrade how many findings are renamed and how
many are new.

**N2. `fix --debt` writes a generated file, then reports failure.** In the second project, one group held
`padding: 13px` in `src/app.css` (which defines the theme) and in `src/gen/out.css` (headed "Generated … Do not edit").
`plumber fix 06858ee84fb0 --debt --token=--spacing-pad2` printed "Apply cannot edit config or a stylesheet that defines
the theme" and exited 2, yet `git diff` showed `src/gen/out.css` rewritten to `var(--spacing-pad2)`. Two faults: a
partial write reported as a failure, and an edit in a file the same version calls generated.
*Should:* check every place before writing any; never write a file it reports as generated.

**N3. The library's path in an override finding is garbled.** In the second project the npm `Button`'s finding
ends "Defined in ../../../../../../..../../../../../../..../…". That project reaches `node_modules` through a link, so a
plain install may not show it.

**N4. Re-recording puts another package's debt back.** `ledger --migrate` moved 3,854 lines out of the site's ledger
("packages judged by their own React Plumber config"). `ledger --record --force` then wrote 429 lines for
`packages/metalui` back in, and `check` reported them as `ledger/elsewhere`, telling us to run `--migrate` again, which
moved them out. `--migrate` also carried no renamed finding across (N1): the new count was unchanged by it.
*Should:* `--record` should leave out what `--migrate` moves out; `--migrate` should be the step that carries renamed
keys, as its name suggests.

**N5. Filters are ignored on a cached `--json` run.** See 8: `--family`, `--debt` and the other filters apply on the
first run and are skipped when the report comes from the cache.

**N6. An installed package's components lose their variants.** For the npm `Button`, Plumber reads a compiled chunk
(`dist/chunk-OQAFUMSD.js`) and finds no type file beside it, so `variants` is empty and the finding says "Button has no
variant for this". The Button has `cap`, `size` and `state`, and the site lists them because it reads the source. Seen with a linked
install; neon traced it to looking for a `.d.ts` with the chunk's own name.

**N7. Setup applies a repository's written rules to every app in it.** `init` for the docs site read
`docs/CSS_HABITS.md` and `AGENTS.md` at the repository root and turned on 12 habits. That guide says its habits are
checked against "the package CSS exactly as it ships", the library's, not the docs site. MetalUI is the only evidence;
any monorepo with one rules file at its root would see the same. The second project's `AGENTS.md` also lost its
safe-area rule because the match expects a comma inside `env(…)`.

## How sure, and how far each entry reaches

MetalUI is one project with strong conventions of its own, so every entry was checked against a second project that
is not MetalUI: a seven-file Vite app with Tailwind 4.3, its own `@theme` and `@theme inline` tokens, a raw `:root`
layer, dark-mode overrides, and a `Button` imported from the published `@unlocalhosted/metalui` package. `plumber init
--yes` set it up; each pattern below was added and the check rerun (`check --all --json`). Each entry is marked:

- **Reproduced:** happens in the second project, so it is Plumber's behaviour, not MetalUI's.
- **Source:** shown in Plumber's own code (`node_modules/@unlocalhosted/react-plumber/dist`).
- **MetalUI only:** seen here and not reproduced; the mechanism may be general, but one project is the evidence.
- **Convention:** right or wrong depending on a MetalUI convention Plumber cannot know without being told; the
  "Should" is a setting for projects like this, not a new default.

| Entry | Status | Narrowed to |
|---|---|---|
| 1, A token source | Reproduced, Convention | a raw value is judged where a rule uses it directly; MetalUI's recipe layer was never registered as decisions, which the config can fix. Not a wrong rule |
| 2 nested CSS | Reproduced | only classes nested inside an `@utility` block; ordinary nested rules, with or without `&`, are read |
| 3 part and hook names | Convention | |
| 4 object keys | Reproduced | only when the record is read through a variable (`const own = POPUP[side]`) |
| 5, 19 replacements | MetalUI only | |
| 6 overlay roles, 7 warm-up | MetalUI only | |
| 8 `--family` JSON | Reproduced | |
| 9 `--debt --agent` | Reproduced, Source | |
| 10, D two ledgers | MetalUI only | a workspace where the site imports the library's source |
| 11 "0 components" | Reproduced | |
| 12 unused tokens | Reproduced | spacing tokens used by `w`, `h`, `size`, `min-h`, `max-w`, `translate-*`, and colours used by `ring-*`, `shadow-*`; not `@theme inline` itself |
| 12a opaque values | MetalUI only | |
| 13 local aliases | Reproduced | only aliases of a raw value that differs by theme (dark mode, colourways) |
| 14, 15, 16, 18 | MetalUI only | |
| 17 `var(--c)` | Reproduced | |
| 20 fix and debt | Reproduced, Source | |
| 21 suggestions | Reproduced | mechanism reproduced (27); the counts are MetalUI's |
| 22, 23, 26 keys and `--token` | Reproduced, Source | |
| 24 rings, double count | Reproduced | |
| 25 scale from every token | Reproduced | |
| 27 fix changes the value | Reproduced | |
| 28 ring on a parent | Reproduced | |
| B published tokens, C part names | Convention | |
| E consumer overrides | Reproduced | missed for a plain npm consumer too; the private-token part is Convention |
| F safe sinks | MetalUI only | |

## Accuracy by rule (judged so far)

| Rule | Sites | Right | Wrong | Notes |
|---|---|---|---|---|
| `existence/dead-class` | 962 | 56 | 906 | 857 are names used on purpose (below); 47 are styled by nested CSS; 2 are object keys |
| `dead/*` `--mu-*` variables in the library | 82 | 26 | 13 | 13 are read by the library's code at runtime; 43 feed published utilities the library itself does not use (B) |
| `dead/*` tokens in the library's theme | 917 | 0 | 327 | 327 ship in a class built from them; the other 590 are unused inside the library but published for apps (section B) |
| `habits/hover-gate` | 112 | 112 | 0 | every ungated `:hover` in hand-written CSS, and none missed |
| `provenance/elevation` in the site | 196 lines | 52 | 67 | 67 are aliases (13); 77 are rings, real drift in the wrong family (24) |
| `provenance/z` in the site | 61 | 61 | 0 | every literal z-index above 1 (the project's own rule), and none missed |
| `provenance/*` in the library | 2,191 | setup | setup | 2,134 are raw values in generated files, right by Plumber's rules because the recipe layer was never registered as decisions (1); 57 in components not judged |
| `provenance/type` in the site | 134 lines | 134 | 0 | right that they are off the scale it knows; that scale has no sizes (18), and 20 match a real type style exactly |
| `provenance/opaque-inline` | 242 | 242 | 0 | all runtime expressions, as it says; but counted as debt (12a) |
| `security/dom-sink` | 9 | 9 to review | 0 | none is a bug: escaped first, generated, or test-only (below) |
| `ownership/*` in the library | 40 | 4 | 36 | 36 size a part from the part's composer, which is how the system is built (E) |
| `habits/focus-outline` in the site | 69 | 1 | 2 | keyboard walk of 31 pages: the card's 2 draw focus on the card (28); the Selection frame's block showed nothing (fixed in 3fd60281), and its inner text, focused only while writing, shows a caret in the writing frame; 13 more sit in components whose every walk stop showed focus (likely wrong, matched by component, not line); 4 in Field are mixed; 48 were not reached (x-ray specimens, popups that open on demand, blocks) |

## Wrong findings

### 1. The design system's recipe layer is judged as use, because setup never registered it

In the library, 2,134 of 2,191 provenance findings sit in generated files: 1,348 in `src/components/tokens.css`
(generated from `tokens/tokens.json`), 617 in the generated icon stylesheets and 169 in the generated `theme.css`
(`check --all --json`, counted by site). The other 57 are in component files and were not judged. Plumber
judges a custom property's value where a rule uses it: `--mu-r-dialog-self-top: 16svh` is reported as "top 16svh isn't
on your spacing scale" because the dialog sets `top: var(--mu-r-dialog-self-top)`.

That is consistent. The second project behaves the same way: `:root { --card-pad: 14px }` used as `padding:
var(--card-pad)` is reported at its definition, while a shadcn-style raw value reached only through a theme token
(`--spacing-pad2: var(--pad-raw)`) is left alone. What goes wrong here is setup: MetalUI's components read the recipe
layer (`--mu-r-*`) directly, and `plumber init` registered only the theme's namespaces (`--color-*`, `--spacing-*` …)
as decisions. The config can list `tokens.css#--mu-r-*` as a source; nobody told it to.

**Should:** in `init`, offer a file of custom-property definitions that components read directly as a decision
source, and skip files that say they are generated (`Generated by … Do not edit`, `*.generated.*`) unless asked.

### 2. Classes styled inside an `@utility` block are reported as dead

47 classes are styled in `theme.css` only inside the body of a Tailwind v4 `@utility` block, for example
`@utility … { & > .mu-cue-md { … } }` (line 2369) and `& :is(.mu-button, .mu-toggle) { … }` (line 1692). Plumber
reports them as doing nothing. The second project reproduces it with `@utility cue-row { & > .cue-md { … } }`: `cue-md`
is reported dead. Ordinary nested rules are read correctly there, with and without `&`
(`.panel { & .panel-title {…} .panel-note {…} }` gave no finding).

**Should:** index the selectors nested inside `@utility` bodies, as it already does for nested rules.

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

*Cause in Plumber's code* (`collect/selector-hooks.js`): a class counts as looked up only where `.name` appears in a script inside the app's own source. MetalUI's browser tests sit in `e2e/` at the repository root, outside the library's folder, and calls like `classList.contains('x')` or `toHaveClass('x')` have no dot, so neither is seen.

### 4. Object keys are read as class names

In `packages/metalui/src/components/sheet/sheet.tsx:27-28`, `const POPUP = { right: '…', bottom: '…' }` is a record of
class strings keyed by side, read as `const own = POPUP[side]` and then `className={own}`. Plumber reports `right` and
`bottom` as dead classes and suggests `bottom-0`. The second project reproduces it in the same shape; written inline
(`` className={`absolute ${SIDE[side]}`} ``) the keys are not read as classes.

**Should:** read only the values of such records as classes.

### 5. Replacements for dead classes that change something else

Where a class truly does not exist, some suggestions are wrong:

- `font-inherit` → `text-inherit`: the element already has `text-inherit`, and `font: inherit` is already set by
  the theme's nested rule. The right fix is to delete the class.
- `rounded-mu-space-3` → `inset-mu-space-0`: a different property altogether.
- `text-ink-dim` → `text-ink!`: a different colour, and `!important` added.

**Should:** suggest only replacements for the same property, and say when deleting is the fix.

### 12. Tokens used through sizing, transform, ring and shadow utilities are reported as unused

Tailwind v4 builds sizing utilities from `--spacing-*` too. Plumber counts a spacing token as used when a padding,
margin, gap or inset utility uses it, but not `w-*`, `h-*`, `size-*`, `min-h-*`, `max-w-*` or `translate-*`; and a
colour token used by `ring-*` or `shadow-*` is reported unused too. In the second project, one token per utility in
one class string: `--spacing-qh`, `-qw`, `-qsize`, `-qminh`, `-qmaxw`, `-qtranslatey`, `--color-zring` and
`--color-zshadow` were reported "never used"; `m-`, `p-`, `px-`, `gap-`, `top-`, `inset-x-`, `rounded-*`, `text-`,
`bg-`, `stroke-`, `fill-`, `border-`, `outline-`, `decoration-` and `caret-` counted.

In MetalUI, 327 theme tokens reported unused ship in a class the build contains, for example
`--spacing-accordion-trigger-height` behind `h-accordion-trigger-height` at `accordion.tsx:24`. The doc first blamed
`@theme inline`; the second project shows the utility is what matters. Not every one of the 327 was traced to this
cause, and the radius example given before (`rounded-surface-radius-card`) did not reproduce in a simple case.

**Should:** map every utility Tailwind builds from a namespace back to its token.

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

The second project narrows it: `:root { --lift: var(--shadow-raise) }` used as `box-shadow: var(--lift)` passes, and so
does an alias of a raw value that a theme token also uses. Once that raw value has a dark-mode override
(`[data-theme="dark"] { --raise-raw: … }`), the alias is reported: "box-shadow var(--lift2) isn't one of your shadow
tokens". MetalUI's raw layer has a value per colourway, so every alias of it is reported. Any app with a dark mode
that aliases its raw layer would see this.

**Should:** compare an alias and a token by the variable they resolve to, not by one theme's value; and if an alias is
debt, report its definition once, not each use.

*Likely cause in Plumber's code* (`decisions/css.js`): a variable is marked as a dark value only under the exact selector `.dark`. `[data-theme="dark"]` and MetalUI's `[data-mu-colorway]` count as theme scopes but not as dark, which fits the second project's result; not traced line by line.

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

### 15. The site's own font token is labelled as Tailwind's default

`--sans: var(--mu-sans)` (`kds.css:38`) and `--mono: var(--mu-mono)` (`kds.css:24`) are reported as using
"Tailwind's default font (`--font-sans`)". The site sets `--font-sans: var(--mu-sans)` itself, in `@theme inline` in
`src/styles.css:12`, so pointing at `--font-sans` is right; calling it Tailwind's default is wrong. The config's
`decisions.type.from` lists only the library's `theme.css`, so Plumber took the name from Tailwind's own list instead
of the project's override. (First written as "nothing here reads `--font-sans`", which was wrong; neon caught it.)

**Should:** prefer a project's own definition of a framework variable, wherever in the CSS it is made, over the
framework's.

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

**Should:** read font shorthand tokens, and any utility or class that sets only typography, as the type scale, and
offer the exact match. (MetalUI's are named `type-*`; the name should not matter.)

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

### 27. A fix changes the value and does not say so

In the second project, `padding: 13px` (new, off the scale) got `Apply: npx plumber fix 06858ee84fb0`, and running it
wrote `padding: var(--spacing-card-icon-nudge)`, a 15px token made for one component's icon. The output says
"Applied --spacing-card-icon-nudge … in 1 place", with no word that 13px became 15px. The MetalUI probe did the same
for colour, choosing the link Button's ink for an unrelated green.

**Should:** show the old and new value in the output, and never apply a different value without `--token` naming it.

### 28. `outline: none` is flagged when a parent draws the focus ring

A Card's title link has `outline-none`; the card draws the ring itself, `:has(:focus-visible)` on the card. In the
running site the card gets a 2px green outline when its link has keyboard focus (seen on the Card page, both cards).
Plumber reports `card.tsx` as removing the focus outline. The second project reproduces it with
`.card2:has(.card2-link:focus-visible) { outline: 2px solid … }`. A keyboard walk of 31 docs pages (3,088 stops,
each compared with and without focus) points the same way for 13 more flagged places in the calendar, combobox,
number field, radio, switch and textarea: every stop inside those components changed visibly on focus. The walk
matched stops by component, not by the flagged line, so those 13 are likely wrong, not proven. One flagged place was a real gap: the Selection frame page's text block showed nothing when
it had keyboard focus (`SelectionFrame.tsx:80`, fixed in 3fd60281).

**Should:** before reporting, look for a `:focus-visible`, `:focus-within` or `:has(:focus-visible)` rule on the
element's ancestors that draws an outline, ring or border.

## Learning a project's shape from the project

Most entries above share a cause: Plumber assumes a shape (one token layer, one scale, every class styled, every
token public, focus drawn on the element) and judges the project against it. An existing project already says what
its shape is: in how its variables resolve, which files read which tokens, what its tests select, which package
imports which, and the rules it has written down. Each proposal below reads one of those signals and says which entries
it would fix. Where the reading could be wrong (2, 4, 6), `init` should confirm it with one question, so that a guess
becomes a decision the team made. None of them names a MetalUI convention; MetalUI appears only as what the method would find.

1. **Resolve tokens as a graph, not by value.** Follow every `var()` from use to definition, across files and under
   each theme selector (`:root`, `.dark`, `[data-theme]`, `@media (prefers-color-scheme)`), and compare an alias and
   a token by the variable they reach. Fixes 13 and 17 (a per-element variable has no definition in CSS and is set
   from code: report it as runtime, not raw).
2. **Find the layers from who reads them.** A custom property that components read directly is a decision layer,
   whatever its name; one reached only through a theme token is raw material. Offer each layer at `init`: "Your
   components read 442 `--mu-r-*` variables in `tokens.css` directly. Are these design decisions?" Fixes 1 and A.
3. **Take utilities from Tailwind, not from a list.** Ask Tailwind's own compiler which variable each used class
   reads, so every namespace use counts, sizing, transforms, rings and shadows included. Fixes 12.
4. **Find the scale among the tokens, not as all of them.** Today a token that references another token of the same
   family is tagged "semantic" and one holding a literal "primitive" (`decisions/index.js`, the `tier` assignment).
   In a three-layer system (raw values, a shared scale, component recipes) that inverts: a recipe referencing the
   scale counts as the meaningful token, and Plumber recommends `--mu-r-icon-button-tool-transition` over the shared
   `--mu-spring-release-d` (14). A scale is a family that varies in one step: a numeric
   ladder (`--space-4`, `--space-8` …) or t-shirt sizes, used across many components. Tokens with a component's name
   in them, or used by one component only, are recipe values: allowed where they belong, never the scale and never
   a suggestion elsewhere. Ask which family is the scale when there is more than one. Fixes 25, 21, 26 and 27.
5. **Tell public tokens from private ones by fan-out and by package.** A token used by one component's files, or
   sharing a component's prefix with many others, is private to it. A token exported by a package that apps install is
   public API: unused inside the package is not dead. Fixes B and part of E, and keeps suggestions on public tokens.
6. **Learn hook classes from what selects them.** A class no CSS styles but code or tests select (`querySelector`,
   `closest`, Playwright and Testing Library locators) is a hook, not dead. If most unstyled classes share a prefix,
   ask whether that prefix names parts. Fixes 3 and C.
7. **Find the boundary between design system and app.** Read `package.json` `exports` and workspace links: classes
   passed to a component imported from another package are a consumer override (E); findings inside a workspace
   package belong to that package's ledger, not the app's (10, D).
8. **Read the rules the project already wrote.** Stylelint and ESLint configs, a project's own lint scripts, and
   rule documents agents are pointed at (`AGENTS.md`, `CLAUDE.md`, a CSS guide) state rules Plumber often has as
   habits. MetalUI writes 16 CSS rules in `docs/CSS_HABITS.md` and enforces them with its own linter; Plumber has a
   habit for 10 of them (hover gate, focus outline, named transitions, no `ease-in`, logical sides, dynamic
   viewport, safe-area fallback, `overflow: clip`, scroll containment, composited motion). `init` turned on 4 and
   left `safe-area-fallback` and `overflow-clip` off with 0 breaks each, though the project's own linter
   (`scripts/lint-css-habits.mjs`) already enforces both. Map each written rule to a habit and propose it with its source. Without any written rules, the
   code says the same: `init` already counts each habit's breaks, then turns on the same four for every project
   (`adoption/init.js`, `defaults`). It could measure how often the code already follows each habit and propose the
   ones it follows almost everywhere. Written prose should only draft config for `init` to confirm, not run as a rule at check time.
9. **Judge by the rendered page when the source cannot tell.** Where a rule depends on the cascade (focus drawn on a
   parent, 28; a shadow that is really a ring, 24), confirm in the browser it already drives (`check --page`): focus
   each element by keyboard and compare. Our walk did this for 3,088 stops in 31 pages.
10. **Read generated files, but don't ask anyone to hand-edit them.** Files with a "generated, do not edit" header,
    a `*.generated.*` name or a codegen script in `package.json` still count for resolving tokens, classes and
    habits (MetalUI's own linter checks the generated icon CSS), but their values are not reported as hand-written
    drift. Fixes most of what remains of 1.
11. **Learn from decisions, not only from the first scan.** Every `ledger accept --why`, every refused suggestion and
    every hand edit that pays down debt is the team saying what it means. When the same kind of exception is accepted
    several times (a ring width, a hook prefix), propose the rule change instead of the next exception.
12. **Fix only what keeps the value,** unless a person picks the token; show old and new values; let `fix` take debt
    keys (20, 27).

**Guarding against one project:** every heuristic here was shaped by MetalUI and checked against one small second
project. Before any of them ships it should be measured on a corpus of real projects of different shapes (a shadcn
app with a raw `:root` layer, a Tailwind v3 app, a CSS-modules app, a design-system monorepo, an app consuming an npm
component library), each with findings judged by hand: right, wrong, or setup. A heuristic stays if it removes wrong
findings in several of them and adds no new wrong ones anywhere. Because cutting wrong findings can also blind the
tool, each project in the corpus also gets planted drift (an off-scale value equal to a private token, a consumer
override of an imported component, a real typo in a class, a missing focus ring, a raw colour), and the heuristics
must still catch it. A fix that keeps the value must leave every computed style unchanged, as the proof below did.

## Tool behaviour

### 6. The overlay collides with the page's own roles

On the dev server the overlay adds a dock with `role="toolbar"` (named "React Plumber") and a live region with
`role="status"` to every page. Any test or script that asks for the page's toolbar or status finds two; seven of
MetalUI's browser tests failed this way. There is no documented switch to keep the overlay out of a test server;
MetalUI now leaves `plumb()` out of the Vite config when `METALUI_E2E` is set.

**Should:** keep the overlay out of the page's accessibility tree until it is opened, and document a switch to turn
it off for test runs. (Hiding it from every automated browser would also hide it from Plumber's own page checks.)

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

*Cause in Plumber's code* (`project.js`, `defaultSourceSelectors`): with no `source` set, an app's files include its own code reached through links, a workspace package among them, so the site audits the library's source as its own.

### 11. The site's config says it found no components

`apps/docs/plumber.config.ts` was written with "Components: 0 found", though the site has reusable components in
`src/ui` and `src/blocks`. (Pages in `src/pages` are not components with a contract and should not count.) The bigger
miss is the components the site imports from the library (E).

*Cause in Plumber's code* (`adoption/init.js`, `componentSource`): `init` looks for components only in `src/components/ui` or `src/components`.

### 12a. Values it cannot check are recorded as debt

All 242 `provenance/opaque-inline` sites in the docs site are runtime expressions (`borderRadius: R`, ternaries,
template strings), and Plumber says so: "computed at runtime, so it can't be checked". The ledger still records 243
of them as `debt`, so the debt count includes values nobody has judged.

**Should:** keep it in the ledger, so wrapping a raw value in a variable can't hide drift, but count it on its own
line, apart from proven debt.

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

See 1. Narrowed by the second project, this is a setup gap: the recipe layer was not registered as decisions.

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
components, and apply ownership to them. Inside the design system, let a part declare that its composer sizes it,
rather than weighing all internal ownership lower: 4 of the 40 internal findings were real.

The site also reaches into a component's private recipe from a stylesheet. The home page's call to action
(`.landing-cta`, `kds.css:670-681`) sets five of the Button's private tokens, `--mu-r-button-primary-ink`,
`-background`, `-shadow`, `-pressed-background` and `-pressed-shadow`, to its own red gradient and shadows. Plumber
reports those lines as a raw shadow and raw colours. It never says that `--mu-r-*` names belong to the Button, which
is the part that breaks when the library renames or retunes its recipe.

**Should:** let a design system declare which of its tokens are private (MetalUI would give `--mu-r-*`; Plumber cannot
know the pattern on its own), and report a consumer that sets one as an ownership finding.

The missed override itself is not MetalUI's setup: in the second project, which installs the library from npm like
any app, `<Button className="px-0! bg-transparent shadow-none">` gave no finding either.

*Cause in Plumber's code* (`presets/index.js`, `moduleTarget`): an installed package's components are known only when its `package.json` has a `plumb` field or a `./plumb` export. MetalUI publishes neither, so a plain npm consumer gets no ownership checks.

### F. Dangerous-looking code that is safe

The 9 `security/dom-sink` sites are right to review once, and none is a bug: the code card (`tintCode`) and the docs
highlighter escape `& < > " '` before adding markup; the icons insert the catalogue's own drawing with the title's
`<` and `&` removed; the feelings composer inserts a drawing it composes; `new Function` in the x-ray snippet runner
is called only by the browser tests, to prove copied code runs. `ledger accept --why` is the
right tool for these; recognising a project's own escaping function would be brittle and out of a drift checker's
scope.

## Second opinion

This note went to neon (Gemini 4 Neon, read-only, given the evidence and Plumber's code but not my proposals) for its
own list. Its full answer is in [plumber-neon-review.md](plumber-neon-review.md). For 0.11, its second answer ([plumber-neon-review-0.11.md](plumber-neon-review-0.11.md)) found N5, N6 and N7 and the partial verdicts on 3, 6, 8, 11, 16, 17, 25 and 28, each checked and folded in above. Where I differ: it lists 20, 22, 23 and 27 as resting on source alone, but each was run here; and it counts F as left, where F was never a Plumber fault. For 0.10, where it changed this note: entry 15
was wrong (the site does set `--font-sans`), and 6, 11, 12a, 18, E, F and proposal 10 were overstated or tied to
MetalUI's names; each is corrected above. It found the two-tier inversion (proposal 4) and the fixed habit defaults
in Plumber's code; both are checked there. Where I differ: its sample `init` questions quote counts nobody measured,
and its precision targets (95% and so on) are its own picks, not derived from anything; the corpus should set them.
It filed 2, 4, 12, 24 and 28 as parser bugs rather than heuristics, and 6 to 9, 16, 20, 22, 23 and 26 as CLI bugs.

## Proof of the hand fixes

The fixes Plumber could not apply (20), 27 recorded findings in the site and 1 in the library, were made by hand in
commit 1063d068 and proven on vm-agent: both builds
of the docs site served side by side, every element's computed style and box fingerprinted on all 309 pages in both
colourways (618 captures each), then compared.

- Every page differed at first, by two elements in the header and sidebar. That was the build, not the fixes: the
  site bakes the live GitHub star count in at build time, and the earlier build got 27 where the later got none, so
  the star badge was missing. Builds of this site are not reproducible while that count is fetched live.
- Outside the header and sidebar, 51 captures differ. 34 are the fixes taking effect: the studio-week light renders
  (6px to 8px, with its lamp, on its page and in the blocks index), cue fields gain their 11px corners, the Link and Progress paragraphs stop at the
  reading width (640px), status captions take the caption style (15px to 12.5px), prose takes the prose style, the
  scroll-area readout takes the second ink, the Menu, Popover and Select hosts grow by their new padding (every
  element below moves 14px), and the Numeric cue's code sample loses `font-inherit`.
- The other 17 are not the fixes. The landing page's 2 are the star badge again, in its own header. Day and Past
  banner (4) differ between two runs of the same build (a date drawn from the clock, a slider settling). The 11 icon
  captures each differ by one animated group of the icon on show, in one colourway only; 3 of them differed in a
  rerun of the same build, and none of the fixes touch icons.
- The crops of Status, Colour cue and Link were compared by eye and show the change and nothing else.

## Still to judge

The site's colour, shadow, spacing and radius findings without suggestions; the 48 focus-outline flags the walk did
not reach; the 57 provenance findings in the library's components; and, for each heuristic in "How Plumber could learn
a project", a corpus of other projects to measure it on.
