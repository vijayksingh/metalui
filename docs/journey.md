# Journey

How MetalUI got built, in the order it happened. Chapters 1 to 7 were rebuilt on 2026-12-10 from the git history (1,280 commits, 24 September to 23 November 2026), the package changelog, the backlog and the launch checklist. The owner's exact words from that period weren't written down, so those chapters quote commit messages and the backlog, not conversations. From chapter 8 on, entries are written in the same turn as the work.

Each entry says what was wrong or missing, how we found out, the system behind it, what we chose, the proof, and what would show it best.

---

## 1. A library from a reference sheet (24–25 September)

**The itch.** The owner's own app had an approved look called Soft Hardware: raised keys, sunk wells, engraved labels, frosted plates. It lived in one app and a reference sheet. No other app could use it, and nothing kept the web and SwiftUI versions the same.

**What we chose.** One source for every fact. Materials, colourways (Bone and Graphite), springs and foundations went into `tokens/tokens.json`; generators write the CSS variables, the Tailwind theme and the Swift tokens from it. Every component ships React, SwiftUI and an agent guide together. The first commit scaffolded tokens taken exactly from the sheet, a Button and 31 icons.

**Dead end.** The first motion scale and icon set were borrowed. Both were replaced on day one: motion was worked out again from Soft Hardware's own physics (things with mass, on springs), and the icons were redrawn as a set that morphs from one glyph into the next.

**What happened in two days.** About 600 commits. Parts (well, plate, label, glyph, LED, keycap), the first components (button, tooltip, toolbar, segmented control, status badge), the objects that app needed (selection frame, suggestion chip, provenance tooltip, past banner, size readout), and a second icon set for life tracking (feelings, sleep, steps). Every component then moved off hand-written stylesheets onto Tailwind v4 utilities generated from the tokens. Each one is a commit titled "Tailwind v4 utilities from the theme; no stylesheet".

**Proof.** `v0.1.0` tagged and published on 25 September; metalui.dev deployed on Cloudflare Pages the same day (`docs/DEPLOYMENT.md`).

**Media hooks.** The first commit beside the 0.1.0 home page. The icon morph gallery (`/icons` on the site). `docs/captures/web` holds 600-odd component screenshots in both colourways.

## 2. X-ray docs (25–26 September)

**The itch.** A component page with a props table doesn't show what makes Soft Hardware feel right: the press depth, the spring, the timing.

**What we chose.** X-ray cards. Each one holds the real component, and you change it by handling it (press it, drag it, hover it), with callouts naming each layer. An early version used sliders; it was replaced on 26 September ("the checkbox x-ray is handled, not slid", and the same for link card, chip, slider, snap guides). That rule now lives in `docs/EDITING_LAYER.md`, with the Button x-ray as the reference.

**Also.** Icon motion became data: one act per icon, played the same way by CSS and SwiftUI from the same file ("icon motion as data, one act per icon"). Each icon got its own act: the clock passes an hour on hover, the tag swings on its eyelet, the document's corner folds.

**Media hooks.** The Button x-ray on metalui.dev; a screen recording of pressing a key while its layers are called out.

## 3. Gadgets and the launch film (26–30 September)

**The itch.** We wanted to show what the library is for, so we tried gadgets: small devices assembled from parts, with rigs and an emotion study kit. A launch film was also started (`apps/launch-video`), on a white canvas of rippling dots, built from the real components and cut to a track by a pipeline that reads the music into beats and bars.

**What we chose.** On 30 September the gadget engine, its sixteen parts, their tokens and generators were removed, on web and SwiftUI. They were a second product inside the library. Sound stayed. The film's music tooling later became its own public repository, beatboard.

**Media hooks.** The animatic in `apps/launch-video` (Remotion); the commit that removes the gadget engine, for its size.

## 4. Becoming a full library (30 September – 1 October)

**The itch.** The library had that app's controls but not what any app needs: radio, textarea, popover, alert dialog, progress, combobox, form fields, accordion, sheet, table, sidebar, calendar, date picker, avatar, pagination, menubar, navigation menu.

**How we found the next gaps.** Six blocks were built as real screens (metrics dashboard, share panel, AI composer, availability picker, task inbox, settings). Each block's missing pieces went into `docs/BACKLOG.md` ("gaps from the share panel block", and so on).

**What we chose.** Every new component wraps Base UI for focus, keyboard and ARIA, and is drawn in Soft Hardware. Some redesigns ran in parallel worktrees: the slider redesign, toasts as a deck in depth, a checkbox tick drawn by a pen, the button's icon slot. Tests became feature slices in Vitest browser mode, beside Playwright.

**Proof.** 0.3.0 on 1 October added more than 30 components and put the six blocks in the shadcn registry. A clean machine with no access to the repo then installed all 92 registry items from metalui.dev: 0 type errors, 1,836 `--mu-` variables in the built CSS (launch checklist, run log). That run found three bugs, all fixed in 0.3.1 and 0.3.2. `theme.css` was shrinking a host app's spacing to a quarter. The CSS import path failed in Next.js. `Icon` lacked `'use client'`.

**Media hooks.** The six blocks on the site; a before/after of a host's `p-4` with and without the spacing fix.

## 5. Speed and contrast gates and release 0.4 (1–8 October)

**The itch.** The look was there; the numbers weren't held. Tertiary text read at 2.5:1 on Bone.

**What we chose.** Benchmarks with gates: bundle bytes per file, tree-shake cost per export, idle cost across every route (`npm run bench:gate`, `docs/PERFORMANCE.md`). One low-power switch turns frost opaque and drops every blur. Ink and engraved labels were raised to 4.5:1 in both colourways (0.3.3). The CSS habits were written down and linted on the shipped CSS (`docs/CSS_HABITS.md`).

**What shipped.** 0.4.0 (6 October): SwiftUI on iOS 17 as well as macOS, 30 new glyphs, morphing in SwiftUI using the web's own planner, hold-to-confirm, async states in a button, a shared waiting foundation, calendar ranges, date-picker forms with time zones, range and vertical sliders, cues you operate inside text (colour, number, choice, date, tag), status lamps re-cut into a socket, and the button group as one machined bar. 0.4.1 the next day: 0.4.0 compiled only on Swift 6.4, so Xcode 16 and CI's macOS build failed; four implicit expressions were made explicit.

**One shape, many states.** When a thing changes what it shows (a capsule opening into a panel, a tray unfolding) it is one shape whose outline travels on a spring while its content dissolves inside. The Island and the Fan were rebuilt on it (`docs/ONE-SHAPE.md`).

**Media hooks.** The Island opening into its panel; the Dial winding from a slider; `docs/captures/performance`.

## 6. The quiet month and 0.5.1 (9 October – 4 November)

Few commits: about ten fixes in a month. 0.5.0 was tagged on 4 November, but its publish stopped on a type error in the docs build config, so nothing reached npm. 0.5.1 shipped the same day with the fix: the Island, the Dial, one-shape morphing, and CSS habits on every component.

## 7. What a host app needs (18–23 November)

**The itch.** The owner's app, using MetalUI as a host, kept meeting small gaps: a pointer target smaller than it should be, menu rows without their plate, tooltips a container couldn't hold back, an Island capsule that the keyboard couldn't reach.

**How we found it.** In the host app's QA build, where Tab put a ring on the Island's pill.

**What we chose.** Each gap as a small opt-in on the component, so hosts that don't opt in see no change. A `target.min` token for the smallest pointer square. Menu section headings. A tooltip side a container names. Tab and Shift-Tab through the command palette's rows. Keyboard stops for tool buttons and the island capsule (`metalKeyboardStops`). The last three commits (21–23 November) gave the capsule its own focus ring when a host's Tab lands on it.

**Not yet proven.** One of those commits says it compiles in the host app but hadn't been seen running. None of this is released; the last release is still 0.5.1.

## 8. Back to the launch checklist (10 December)

The launch checklist was written on 1 October, at 0.3.3, and hadn't been touched since. On 10 December the owner asked to pick it up again. Three of its five "fix before launch" gaps were already done or out of date: the repository files and GitHub Releases existed. Main is 34 commits ahead of GitHub, so the November work hasn't been pushed.

**Every export renders from the tarball.** *The itch:* the consumer check rendered Button, Surface, the cues and one icon. A component that crashed when imported from npm would have shipped unnoticed. *The fix:* `npm run verify:package` now packs the package, installs it in an empty folder and renders every exported component on the server, both as installed and after a bundler tree-shakes it. The 45 components that need props or a parent get the smallest props their types require. *Proof:* 335 components across the main entry and both icon sets render. The first run failed on 5 (Tabs parts outside Tabs, icon wrappers without a name), which shows the check catches a crash. The same check now runs a second time on React 18, because the package promises React 18 or later: all 335 render on React 18.3.1 too. *Limit:* it proves markup, not styling. Styling is still checked only for Button and Surface.

**Descriptions a person can read.** *The itch:* component descriptions were written as specs ("A frosted plate of 30 rows (frost-strong at .92, radius 18, padding 6 …"), and 56 of 85 ran past the 160 characters a search result shows, so they were cut mid-clause on Google, in the shadcn registry and in `llms.txt`. *The fix:* 78 rewritten as one sentence about what the component is for, none over 105 characters; the detail stays in each agent guide. *Proof:* on the component library page, none of the 51 cards cuts its text, at desktop width or at 375 px; looked at in Bone and Graphite. *Found on the way:* `npm run check` had been failing on main since 18 November, because Swatch used `gap-1.5`, which follows the host app's spacing scale. It now uses the named 6 px step, and the check passes.

**Danger words that can be read.** *The itch:* the checklist had measured the red "Delete" row in Graphite's menu at 3.7:1, under the 4.5:1 that text needs. *The system behind it:* one shared red, `#D8453B`, served two jobs: a fill (the destructive button, the ink bead) and words on the colourway's own surface. A red that works as a fill is too dark on Graphite and a little too light on Bone, so it failed on both menus (4.1:1 on Bone). Five components drew danger words with it. *The fix:* a `danger` ink per colourway, `#B8352C` on Bone and `#FF8A7E` on Graphite (the strip button already used these values), as a token, a `text-danger` utility and a SwiftUI token. All five components use it on web and SwiftUI. *Proof:* worked out on each menu's backdrop at 5.2:1 or better on Bone and 6.3:1 or better on Graphite. On the menu page the Delete row reads `rgb(184,53,44)` on Bone and `rgb(255,138,126)` on Graphite; looked at in both. `swift build` passes. The destructive button had the same root: white on its red read 3.6:1 at the top of the gradient. That red now runs `#D2443A` to `#BC362D`, 4.5:1 at its lightest; side by side with the old cap it is a step deeper and the same enamel. *Media hook:* the old and new Delete keys side by side.

**A shadcn install, seen and clicked.** *The itch:* the checklist's own words: a shadcn-installed component had been "built, type-checked, server-rendered HTML, never seen". *How:* on vm-agent, in an empty folder with no access to this repository, a Vite + Tailwind 4 + React 19 app took Button, Switch and Select from metalui.dev through the real shadcn CLI. It type-checked with TypeScript 7 and built, then a headless Chromium pressed the key, flipped the switch and chose from the select in both colourways. *Proof:* every interaction changed the app's state, with no console errors or warnings; the screenshots match the docs site. *Checked:* the labels were drawn in Linux's default sans, which looked like a missing font, but the package's sans and mono are system stacks by design, and no shipped component uses the pixel face. A consumer needs no font install. *Media hook:* the two four-frame strips, rest to chosen, in each colourway.

**CI's browser tests weren't running at all.** *The itch:* the plan was to make CI's browser tests block a merge once they'd been green for a few runs. They had failed on every run since 4 November. *The system behind it:* the jobs ran on `ubuntu-latest`, which GitHub moved to Ubuntu 26.04, and Playwright 1.60 can't install Chromium there. So the failures were the machine, not the product, and nobody had looked because the jobs were allowed to fail. *The fix:* both browser jobs are pinned to Ubuntu 24.04. *Still open:* main's last real run had 4 failing tests out of 1,159 and failed the idle-performance gate.

**A changelog for November.** The 34 commits since 0.5.1 had no changelog lines, and a release can't go out without them. The Unreleased section now has one line per user-visible change. Most of November's work reached SwiftUI only (menus, tooltips, palette keys, keyboard stops), so each line says which platform it reaches. Writing them turned up one more gap: the Island, shipped in 0.5.1, has no docs page.

**The full browser suite, run and sorted.** *The itch:* with CI's browser jobs dead since 4 November, nobody knew what failed today. *How we found it:* the whole suite on vm-agent, four at a time: 1,147 of 1,159 passed in 28 minutes. *The system behind it:* the 12 failures were three different things.
- Two were the machine: my copy on vm-agent hadn't built the package, so the host-CSS test had no stylesheet to read. CI builds first.
- Nine were tests that had fallen behind the product. One pinned the old shared red, which changed today. Three read the Swatch's paint from its outer box, which became a chip with a label on 18 November. One still said the sunk keycap has one set of colours; it has followed the colorway since 18 October. Two compared a copied menu with the specimen pixel by pixel and missed the 1% bar by 0.2%: the two menus sit a fraction of a pixel apart. They now compare at the best one-pixel alignment, as the button's test already did; 0.5 to 0.65% of pixels differ. The bell test moved the pointer onto the page before checking rest, and Chromium counts a pointer anywhere over a standalone SVG as a hover. The person cue's footprint check asked for 1/200 px and got a 1/64 px rounding.
- One was the product, hidden behind the machine failure until the package was built: `styles.unlayered.css`, the file for Tailwind v3 apps, overrode the host's own theme. Its `:root` block sets Tailwind's `--spacing`, and with no cascade layer around it, importing it after the host's CSS shrank every host `p-4` from 28px to 16px in the test. *The fix:* the build puts that block inside `:where()`, so it weighs nothing and the host wins in either order, as with the layered file.

*The proof:* each failing file rerun on vm-agent, the flaky-looking ones three times each: 78 of 78, then the host-CSS test twice in each of its three modes, 6 of 6. The menu pictures were looked at side by side: the only differences are anti-aliasing at glyph edges. *Media hook:* the specimen and the copied menu side by side with their difference map. *Still open:* the idle-performance gate passes on all 309 pages as of 10 December.

**A Tailwind 3 app, tried for real.** *The itch:* the README tells Tailwind 3 users to import `styles.unlayered.css`, and no Tailwind 3 app had ever done it. The bug fixed just above lived in that file. *How we found out:* a fresh Next.js 16 App Router app with Tailwind 3.4 and React 19 on vm-agent, MetalUI installed from the packed tarball, built with `next build`, served with `next start` and driven in a browser. *What it showed:* it works. Tailwind 3 accepts the stylesheet; Button, Switch and Select render straight from a server component without the app writing `"use client"`; the switch flips and the select opens; the host's serif heading and its own padding are untouched; the console stays empty in both colourways. *Media hook:* the four screenshots (rest and open select, Bone and Graphite), from the vm-agent run.

**Useless tests removed.** *The itch:* the owner asked to "remove all useless tests". *How we found them:* every test title, with the colourway copies folded together, plus a count of each test's assertions; then the suspects read side by side. *The rule used:* a test is useless when it guards nothing a person or caller would notice, or guards it a second time. *What went:*
- The second test suite. On 30 September the browser tests began moving from Playwright to Vitest's browser mode. 54 suites were ported, every Playwright original stayed, and the port stopped there. CI never ran the copies, and the project rules name Playwright. The copies, their runner and config, and three dev dependencies (254 packages) are gone.
- Five icon-family files that were one file with the glyph names swapped; the catalog test already plays every glyph from its key.
- A phone-width file for six pages that the all-pages phone sweep already covers.
- Three tests that only took a screenshot and asserted nothing.
- 48 per-component copies of tests for the x-ray's shared machinery: scrubbing a readout, copying the code, the code panel on a phone. Each drove the same shared code. The Button x-ray keeps the one copy, as the project's reference.

*What stayed, and why:* the "at defaults the code is…" tests pin exact snippets, but they are the only check on the SwiftUI code and on copied code carrying no overrides. *The proof:* typecheck clean; Playwright lists 1,077 tests in 216 files, down from 1,159 in 222; the 36 edited files pass on vm-agent, 219 of 219. *Not done:* tests that repeat a keyboard check in both colourways where the colourway can't change the result. Folding those means editing each loop, so it's left for later.

**Driven by React Plumber.** *The itch:* the owner asked whether MetalUI is driven with React Plumber, their own design-drift tool, and to use it if not. It wasn't: MetalUI was Plumber's first test bed in October, but never installed it. *What changed:* Plumber 0.10.0 is a dev dependency. The library and the docs site each have rules taken from their own 1,630 tokens and a ledger of today's state as known debt: 4,304 places in 100 files of the library and 5,705 in 228 files of the site. Most of it is values written by hand where a token exists (2,321 and 3,820), then tokens nothing uses, then class names no stylesheet defines. From here only new drift fails. On the running docs site, Alt+B opens Plumber's bar; on the Button page it counts 75 concerns and points at each on the page. An edit hook checks changed files after every agent edit (4 to 6 seconds per app), and a pull-request workflow checks both apps. *First thing it noticed:* white written by hand at 6 to 8% opacity in 70 places in the library, where theme tokens exist. *Limits:* the ledger holds the debt, it doesn't pay it; fixing it is its own work. *A correction:* the first count given to the owner (5,892 and 7,324) also counted the 1,630 token decisions each ledger records beside the debt. *Found by the full browser run:* the overlay's dock and live status sit on every dev-server page, so seven tests found a second toolbar or status and failed. The browser tests now start their own server on port 4195 without the overlay; the seven passed twice each.

**The idle gate passes again.** *The itch:* CI's idle-performance gate failed on 4 November and nobody looked, because the job was allowed to fail. *How we found it:* the gate run on vm-agent across all 309 pages failed on the same two pages as in November. *The system behind it:* the budgets were set on 7 October; two front-door changes on 9 October added motion at rest without a budget review. One added a rim glint on the home page's red button that turned forever, which breaks the rule that nothing runs at rest. The other hung a live dial under the brand, making the overview's drifting field 19 objects against a budget of 18. *What we chose:* the glint now holds still at rest and travels only while the button is hovered or focused; reduced motion stops it. The dial is a deliberate object of the same kind as the other 18, so its budget became 19. *The proof:* the two pages re-benched and the gate rerun: "309 pages within budget". In the running site the glint is paused at rest, runs on hover and stops where it was when the pointer leaves, in both colourways.

**Colourway copies folded.** *The itch:* after the useless tests went, the owner asked to "fold the colourway duplicates too". Many tests ran twice, once in Bone and once in Graphite, to check keys, focus, values or words, none of which can differ by colourway. *How we found them:* a script read every colourway loop and kept those whose body uses the colourway only to open the page, name the test or name a screenshot, and checks no colour, shadow, pixel or colourway attribute. *What changed:* 102 such loops in 87 files now run once, through one helper, `ONE_COLORWAY` (Bone), so the choice is visible and can be undone in one place. The 104 loops that check how something looks keep both colourways. 1,077 tests become 959. *Cost:* those tests' Graphite screenshots are no longer taken on a capture run; the committed ones stay as they were. *The proof:* the full browser suite on vm-agent: 952 passed; the 7 failures were React Plumber's overlay (above) and passed twice each once the tests ran without it.

**React Plumber, checked against the site it judges.** *The itch:* the owner asked to let Plumber fix its own findings, prove every fix, and write down everything it gets wrong, "as i want plumber to be the most accurate shit out there"; then whether those results hold beyond one project, and how Plumber could learn a project's shape instead of assuming one. *How we found things:* every finding judged against the code; fixes proven on vm-agent by fingerprinting each element's computed style on all 309 pages in both colourways, before and after; a keyboard walk of 31 pages (3,088 focus stops); and each claim rebuilt in a small second project with its own tokens and an npm install of MetalUI. *What we found:* Plumber cannot apply a fix to anything already recorded as debt (it refused 81 of 81), so the 27 real fixes in the site and 1 in the library were made by hand: a status light that never lit, three scoped demo hosts with no surface, cue fields with square corners, captions and prose with no style, a width that never applied. The proof: 34 captures changed, each one a fix taking effect, and the rest were the live GitHub star count baked into each build, a clock and icon motion. The walk found one real focus gap, the Selection frame's text block, now fixed. Most of Plumber's wrong findings come from assuming one shape: one token layer, every token public, every class styled, focus drawn on the element itself. 20 of the note's entries reproduce in the second project, 5 of them narrower than first written; 12 were seen only in MetalUI, and 3 depend on MetalUI's own conventions; each is marked. *What we chose:* the research note ([plumber-accuracy.md](research/plumber-accuracy.md)) now says for each entry how it was established and how far it reaches, and proposes twelve ways Plumber could read a project's shape (how its variables resolve, who reads which tokens, what tests select, which package imports which, which rules it already wrote), confirming the uncertain ones with a question at setup. *Still open:* none of those heuristics is measured on other projects yet.

**React Plumber 0.11, checked against the same list.** *The itch:* the owner released Plumber 0.11 and asked to install it, compare, and say whether it still has gaps. *How we checked:* on the same commit, the full check under 0.10 and then 0.11 for both apps; a fresh setup under 0.11 (configs put back after); the second project rebuilt with one probe per entry; and Plumber's own fix command run on the site's debt. *What 0.11 fixed:* 21 of the note's 35 entries (13 and E with exceptions left), plus the "read the rules the project wrote" proposal. Setup now finds the site's component folders, the library's `mu-` part names and the 11 CSS habits in `docs/CSS_HABITS.md`, quoting the line for each; the site stops counting the library's debt; rings, aliases, runtime values and parent focus rings are judged right; overrides of the npm Button are caught; and `fix --debt` can pay down recorded debt once a person names the token. *What it left:* the spacing scale is still every token (873), suggestions still reach for another component's private token (4 of the 5 value-keeping offers on the site), the type scale has no sizes, the motion-tier rule still calls system springs raw, and `--family` still doesn't filter JSON. *New faults:* upgrading with no code change reports 130 new findings in the site and 214 in the library, 136 of them old debt under a new rule name, so CI fails on upgrade; and `fix --debt` once rewrote a generated file while reporting failure. *What we chose:* the note ([plumber-accuracy.md](research/plumber-accuracy.md)) gets a 0.11 table above the 0.10 entries. The owner chose to take 0.11 and re-record both ledgers, accepting that the renamed debt and the real new findings are recorded together. `ledger --migrate` moved the library's lines out of the site's ledger but carried no renamed finding across, and re-recording put 429 of the library's lines back until a second `--migrate`. Both apps now check clean: 1,259 places of known debt in the site (it was 5,677, most of them the library's) and 3,657 in the library (it was 4,330). No accepted exceptions existed to lose. Neon's independent read found three more faults, each checked here: filters ignored on a cached JSON run, an installed Button read with no variants, and setup applying the repository's library-only CSS habits to the docs site. *Still open:* the setup changes 0.11 proposes (the site's component folders, the library's `mu-` part names) are not yet in the configs.

---

## 9. The frosted icons come over (27 December)

**The itch.** "Take all the frosted icons from Crafting UI and package them well in a page and release them on MetalUI." Crafting UI, the owner's site about interface craft, had 100 icons nobody else could install: a dark shape behind a sheet of frosted glass, each acting out what a click does. The play mark splits into pause bars. A needle drops and the record starts to turn.

**What stood in the way.** The drawings were ready to use as they were. The package around them had four problems. Importing one icon brought all 100 with it. They needed React 19, and MetalUI supports 18. They answered the pointer only when it was over the icon itself, not over the button around it. A quarter of the names meant something only on Crafting UI ("Volume II", "The builder's drawings"), and the source comments held private working notes.

**What we chose.** The drawings and acts moved over unchanged. Around them:
- Each icon is its own component and its own file in the package, so an app that imports one should ship one. The motion library they run on is an optional install that only this import needs.
- They listen to the control they sit in, like MetalUI's other icons, and they follow its motion switch.
- 26 icons got names that say what is drawn or done: Keyframe, Toolbox, Snow globe, Newton's cradle. The old names still find them in search.
- One catalog file holds every name, search word and one-line description. The components, the manifest, the site's pages and the still SVGs are generated from it.

**What looking at it changed.** The first version let the glass blur the page behind it. On the dark page that turned the frost the grey of concrete. Three icons in the header still blurred a pale ground by mistake, and they looked right, so the pale ground became the default everywhere. On the light page the tray went a shade deeper, because the pale edges of the glass were getting lost.

**The icons on their own.** The owner then asked for MetalUI's icons in a package of their own. `@unlocalhosted/metalui-icons` publishes all three sets, 287 icons, without the components. It has no source of its own; it builds from the same files, so there is still one drawing of each icon.

**A favicon.** The owner noticed the site had none; browser tabs showed a blank page. The wordmark can't be read at 16 pixels, so the favicon is one letter of it: a chrome M on the same enamel, red meeting graphite at the M's last stem. Three versions were drawn and compared in a light and a dark tab. All red lost the graphite half, and an even split lost the wordmark's proportion.

**Proof so far.** Every icon was opened and clicked in the running site, in light and dark, on a wide screen and a phone: 100 of 100 reached their held result with no page errors. The package build, the types and the size of a single import had not been checked when this was written.

**Media hooks.** The gallery with every icon clicked at once. The tone switch across the whole page. The pencil flipping over to rub out its mistake. The dark tray before and after (concrete, then glass).

### The open security alerts (27 December)

- **The itch:** GitHub listed 92 open security alerts, 8 of them critical, and Dependabot had opened 18 pull requests that nobody was reading. The owner had them closed and then asked for the alerts to be fixed in one update.
- **What the alerts were:** 44 were Pillow, which only the film's music tools use. Another 22 were for packages that the unpushed work on main had already dropped. None were in Base UI, the one package that MetalUI itself depends on.
- **The system behind it:** the film's tools live in the same repository, so their old versions count against the library. Remotion also pins exact versions of ws, zod and semver, so those could only move when Remotion did.
- **What we did:** Vite 8.4.5, React Router 8.5.5, Remotion 4.0.551, Pillow 13, and the smaller packages under them. We took nothing published in the last five days. tsup still asks for an old esbuild, so an override gives it the fixed one. Pillow 13 needs Python 3.11, so the music tools now do too.
- **Proof:** each alert's version range was compared with the new lockfiles: 91 of 92 no longer match. The docs site was opened on the new versions (front page, overview, Button, the frosted gallery, one icon page and the morph page).

### Icons people can find (27 December)

- **The itch:** "surface the icons well they are kind of buried too deep in the docs". The owner also wanted the frosted and morphing icons on the homepage.
- **The system behind it:** the sidebar only lists a group's own page. Icons was one word, fourth from the top, and the frosted, life and morphing pages under it never appeared at all. The front pages showed 20 components and no icon set.
- **What we did:** Icons sits right under Components in the sidebar, with a row each for frosted, morphing and life icons. The landing page has a glass snow globe, a glass record player and a morphing key among its floating objects, plus a Browse Icons button. The overview has a section with six of each to press. The icon library opens with a wide link to each of the two sets.
- **Media hooks:** the landing page, and the overview's two trays being pressed one after another.

### Morphs with depth (27 December)

- **The itch:** "a lot of them have their choreography like very bad and like rigid 2d". The owner pointed at three or four dots moving in an arc, and how that alone gives a feeling of depth.
- **The first try, and why it was wrong:** one rule for every pair. The whole icon swung or spun in front of a camera while its parts changed shape. The owner: "you are messing up too many things and they dont look clean like the moon is totally broken the eye animation could be closing eye and open". Stopped half way, most frames were slivers and skewed boxes. A tilted 16-pixel icon looks like a mistake, whatever the maths says.
- **What was also broken:** the moon itself. At rest it had a second line inside and lopsided tips, and no animation could fix that. The hidden eye, an open eye with a slash through it, was a tangle at small sizes.
- **The system behind it:** both engines tried to be general. What lies between two different drawings is not a drawing, so a rule that blends them makes a mess of most pairs.
- **What we chose:** the pairs people press most have their own choreography, drawn shape by shape. The eye shuts and its lashes swing out. The night crosses the sun. The three dots swing round each other, near and far, and open into a cross. The satellite goes once round its core. The i turns over and is the exclamation mark. Anything becomes a tick by turning to its edge, and the edge leans over. Every other pair turns like a card, and neither icon changes shape. The moon is one crescent and the hidden eye is a shut eye.
- **What the look caught:** the satellite brushed the ring, so it got a track of its own inside it. The plus passed through a tangled X, so its two strokes now stay square to each other. A sweep of all pairs counted no choreographed ones at all, because a finished turn was overwriting the resting icon's record; without that count it would have shipped with the choreography lost after the first change.
- **Proof:** about 45 pairs were looked at frame by frame at 92 px, 11 of them at 20 px, and seven interrupted half way. All 6,006 ordered pairs draw without a broken shape, stay inside the icon's box and end on the resting icon. The live page was looked at in light and dark. SwiftUI runs the same planner. It compiles on this Mac and on GitHub's, for macOS and the iOS simulator, but nobody has watched it move yet.
- **Media hooks:** the before and after film, at real speed and four times slower; the page's trays at quarter speed; the old and new moon side by side.

### Releasing 0.6.0 (27 December)

- **The itch:** the owner asked for the release "once the build is clean", and the first build was clean for the web only. Compiling the SwiftUI library took the job past the laptop's 7 GB memory cap, so it was stopped before it finished.
- **What we did:** compiled Swift by itself two hours later, two compilers at a time. It passed in under three minutes.
- **Why main went first and the tag second:** a release tag here can't be moved or deleted, and 0.5.0 never reached npm because its tag failed a type check on GitHub. A push to main runs the same steps as the publish. We tagged the commit only after GitHub had passed its web and Swift jobs.
- **What the last look caught:** on the morphing page the frame-by-frame strips overlapped on a desktop and were cut off on a phone, because their labels had grown. Long captions under the cards ran off both sides of a phone, on every page that had one. Both were fixed before the build.
- **Proof:** 0.6.0 is npm's latest version, signed by the GitHub workflow that built it. npm took about three minutes to serve it after accepting it. The downloaded copy matches its checksum and holds the frosted icons and the new moon. The live front page, overview, frosted gallery, morphing page and changelog were opened with no errors.

### A second pair of eyes on the morphs (27 December)

- **The itch:** the choreographed icons shipped without the outside review every design here gets, because the reviewer's daily quota had run out.
- **How we found it:** we gave Gemini the frame-by-frame strips and the code, and asked for its own list before showing it ours. We had written ours first. Both lists had the three dots that shrink to a speck, the zoom mark that starts as a speck, and the sync ring that flips when it is interrupted. Gemini alone saw that most changes finished at 0.43 seconds and went on redrawing the same picture until 0.8, and that a chevron clicked twice quickly turned over a second time, slowly.
- **The system behind it:** we had judged every pair from start to finish, played once. What was left was in the time after a change looks finished, and in changes that begin before the last one ends.
- **What we changed:** a change ends when it looks finished. The outer dots go round the middle one and land on the tips of the cross. The zoom mark is pulled out of the lens's rim. A chevron goes back the way it came, and a sync icon sent on half way keeps its ring still.
- **Found while looking:** a chevron turning a quarter, as in a disclosure row, had always slid into a T shape half way. It pivots now.
- **Dead ends:** one version of the dots looked like a hockey stick half way. Of the zoom mark, one was a minus with a smudge on it and one looked exactly like a clock.
- **Where we disagreed:** Gemini wanted the whole change faster, about 0.22 seconds. We kept the pace, because the depth is what the owner asked to see, and a turn that quick can't be followed.
- **Proof:** the changed pairs were looked at frame by frame, large and at 16 px, and 12 interrupted half way. On the running page all 18 pairs stop drawing between 0.43 and 0.47 seconds after the press; part way through, they were looked at in both colourways. The first build, at midnight, stopped on a type error of ours; two hours later the package, the docs site and the SwiftUI library all compiled. The SwiftUI half has not been seen running.
- **Media hooks:** the dots at quarter speed, before and after; a disclosure chevron, T and pivot side by side.

### The icons get their own install (28 December)

- **The itch:** the owner asked for MetalUI's icons "into another package". It was built and ready with 0.6.0, but npm only takes the first version of a new package from a person, so it waited for the owner to sign in.
- **What we published:** the exact file made for 0.6.0, not a new build. Work had gone on since the release, and a fresh build would have put unreleased changes under the 0.6.0 name.
- **Found on the way:** the icons page shows 187 icons and never said how to install one. It has an Install section now, linked at the top, and the frosted page mentions the smaller package too.
- **Proof:** npm served it a few minutes after accepting it, with the same checksum. We installed it in an empty project, drew one icon from each of the three sets, and found every file the guide tells people to import. The new sections were looked at in light and dark, and the icons page at phone width too. They are not on the live site yet.
- **Media hooks:** one install line, then an icon from each set moving.

### Three controls the library lacked (31 December)

- **The itch:** the owner: "lets start working on a few components for the library, ensure they are highest quality". We compared the 80 or so parts we have with what a mature library ships. Three everyday controls were missing: a field for a sign-in code, a field that holds several tags, and a tree.
- **The code field:** every position is a socket sunk into the page, and typing a digit drops a small raised key into it. While the code is being checked, the dash between the halves gives way to an arc, and when the code is right the keys sink flush and the dash becomes a tick. A wrong code stays where it is, so it can be compared with the one that was sent. Typing at the start begins again, and typing anywhere else corrects that digit only.
- **The tag field:** the word you type doesn't move when it becomes a tag. Only the key under it arrives. The first Backspace picks up the last tag and the second removes it, because the toolkit underneath deletes a whole tag on one press.
- **The tree:** a branch opens like a drawer. Its rows slide out from under it and the rows below ride on the edge. Growing the list's height would lay out every row again on each frame, so the list takes its full height at once and only drawing positions move.
- **What using them turned up:** clicking away with the suggestions open threw away the word being typed. A comma left the first suggestion highlighted, so the next Return would have added a tag nobody asked for. The red ring of an invalid form never reached the combobox, an old fault. The shake that says no ignored the site's own motion switch in every component that uses it. All four are fixed.
- **Proof:** each was used by hand in the running site, in light and dark. The code field and the tag field were also looked at on a phone-sized screen, and all three with motion off. With motion on, six keys shake at a wrong code; with it off, none do. A tree closed at a twentieth of its speed shows the rows below meeting the drawer's edge with no gap. No tests were run, and the SwiftUI versions haven't been seen running.
- **Media hooks:** a pasted code landing key by key, then the tick. A word becoming a tag without moving. The tree's drawer at a tenth of the speed.

### Breaking everything on purpose (31 December)

- **The itch:** the owner: "please try breaking all the existing component via different input and approaches and like handle all the cases you find gracefully", then "find a systematic approach to fix this, publish a report of the kind of bugs and issues this rig found". Every component had been drawn with tidy words and good numbers.
- **How we found the faults:** a small tool in the running site mounts each component with hard values: a 240-letter word, emoji, right-to-left text, a number that isn't one, a date that doesn't exist, the same id twice. 187 of 591 mounts went wrong. A second part then clicks, types, drags and re-renders 65 of the components at random, with hosts that keep a change, refuse it, or swap in something else.
- **The system behind it:** four habits explained nearly all of it. Labels never gave way, so 54 components let a long word run out of their box. Numbers went to the screen unchecked. Dates, languages and colours were trusted, and eight components took the whole page down when one was wrong. Lists assumed that ids are unique.
- **What we chose and why:** one helper for each habit and one written rule, used everywhere. Patching each component on its own would have left the next one to make the same mistakes. A bad value in a sentence now stays as plain words with one console warning. The older cues threw an error on purpose, which tells a developer something and takes the page away from the person using it.
- **What random use turned up:** opening the island quickly cut one morph short with another. The second lost its starting shape, and the browser reported an error. The code field complained when its length changed. A two-handled slider mixed two ways of writing one style.
- **Dead ends and our own mistakes:** the first fixes were too eager. Rolling labels were cut on seven pages, partly because a label measured its drawn width, and the gallery draws its blocks at half size. A sweep of 106 pages for cut-off words caught it. The random part also pressed Alt with a double click, which opened the site's style editor and wrote one class into the header's source. We took it out, and the tool no longer holds Alt or sends anything off the page.
- **A second reader:** an independent review of the code field, tag field and tree found faults the tool can't see. A masked PIN could be read aloud in SwiftUI. The code was announced and the form sent before the page had accepted the last digit. A tag was lost when the field was full. All are changed.
- **A reviewer found what the tool couldn't:** we asked an independent reader how components could still break. It named a tree that contains itself, two tree rows with one id, a link card with a lost picture or an address that runs code, and number limits the wrong way round. It also saw that a waiting button cut a long label at both ends. The tool had passed that button because nothing ran out of its box. It now looks for words cut without an ellipsis, and it found the same fault in the sidebar and the command palette within seconds. Two of the reviewer's claims didn't hold when we measured them in the page: focus rings aren't cut, and right-to-left tabs do scroll to the chosen one.
- **Proof:** the tool now makes 600 mounts and reports 21, all explained in its guide: six are the warnings we added, and the rest are meant or belong to the tool. The random part finishes with nothing to report. No test suites were run. The web half compiled clean at 14:00. The SwiftUI side had the same faults, some of which stop an app. Those fixes were written from reading the code, one of them didn't compile the first time, and none has been seen running.
- **Media hooks:** one long word in every component, before and after. The random run playing at full speed.

### SwiftUI broken on purpose too (31 December)

- **The itch:** the owner: "fix the remaining issues". The report had one big one left. The SwiftUI fixes were written by reading, and nobody had seen them run.
- **How we found the faults:** the breaking tool got a SwiftUI half. It shows each component off screen in a 320 point place, clicks and types in it at random, takes its picture, and steps over a crash. The library compiled in full for the first time at 16:00. The first run made 812 tries.
- **What it found:** 10 crashes from four causes that reading had missed: a spinner told to wait for ever, a preview with an endless hold, page numbers at the largest count, and a spatial field with a frame far away. Long words ran out of their place in most labelled components, because about 35 places told the text never to shrink.
- **What only the pictures showed:** a meter with every lamp lit for a value that isn't a number, a chip that said "NAN", a calendar that opened in January 4713 BC, a dial that came out as a scribble, a region that cut its own placeholder with half the row free, and a small tick at each end of every round focus ring. The tool passed all of them. It reads the words in its pictures now.
- **What we chose and why:** one layout that measures like `fixedSize()` while there is room and gives way when there isn't. An independent reader took the first version apart before it reached the library: it shortened labels beside a stretchy neighbour, and it would have stuck the island at the width of its shortest message.
- **On the way:** the same class of mistake turned up on the web. A person's mark was drawn at 24 px in a 14 px slot because another class won.
- **The second run:** the fixed library compiled at 18:00. 864 tries, no crash, nothing stuck, and 26 reports, down from 167. Fifteen of those are meant: a size the host asked for, or a part that hangs over its object. Of 52 ordinary pictures, 45 are the same as before. In most of the others only the focus ring differs, and it now closes at both ends.
- **What the pictures showed the second time:** settings rows lay across each other in a short place, because a minimum height lets SwiftUI make a row shorter than its words. A tab longer than its strip was cut at both ends, and so were crumbs and menu words. The two tags on a link card were printed on top of each other. A long name left the note beside it one sliver of a letter. A connector's line ran through its own label. The tool had passed all of these, because nothing left its box.
- **What we chose and why:** a strip now tells its items how wide it is, so one that is too long ends in an ellipsis and only a row of many scrolls. Words that matter less than their neighbour's go away when less than about eight letters would be left. Both sit in the shared layout, so the next component gets them too.
- **A second run in the dark, and a second reader:** 864 more tries in the dark theme, with more random use and the picture taken afterwards, crashed nothing. They showed a tree's closing branch crossing the row above it. An independent reader then found that a strip or a time bar beside a stretchy neighbour would have been given half the row, and scrolled with room to spare.
- **The third run:** the second round compiled at 20:00, web and SwiftUI. 883 tries in light and 883 in dark, no crash, and 15 reports, all of them meant. The settings rows, tabs, crumbs, menu words and link card tags are right in the pictures. Of the 52 ordinary pictures, 46 are the same as at 18:00, and the other six are changes we meant to make.
- **What the third look found:** one of our own fixes had gone too far. The view switcher in a lens bar now took the whole row, and in a narrow place the name of the lens was gone. The web bar shortens the name and keeps the count. SwiftUI now has an order too: the source goes first, then the count, the name keeps its first letters, and the views scroll in what is left. Our first version left the sharing to SwiftUI's own row. An independent reader worked out that the count would then vanish with room to spare, and that one more digit in it could shorten the name, so the bar has a layout of its own. The same look found a tool strip with no tools drawn as a black dot, and empty bubbles for tooltips with no words.
- **A trap in the tree:** two rows with the same id both showed the focus ring, which was on the list of open items as a small fault. Reading the code for it showed a worse one. After the arrow keys reached the second of the two, the next press started again from the first, so nobody could get past it. The web tree had the same trap. Focus in SwiftUI now belongs to a row's place in the tree and not to its id. The same trap was in five other lists: tabs and the switcher, toggles, the select, the person picker and the tag field. When two entries share a value the arrow keys now pass them as one. A second reading of the change found the same trap in the number cue's units, and a new fault of ours: the keyboard lost a row that moved to another branch. It follows the row now.
- **The fourth run, and what we had walked past:** the 22:00 build made 897 tries with no crash. Two pictures were wrong all the same. A switcher with two alike values drew two thumbs, and the second covered the first one's word. A command palette whose four rows shared an id said 4 in its heading and drew one row. That picture had been looked at three times. We compared each run with the one before, so a fault that was there from the start never stood out.
- **The system behind it:** the tool checked that nothing left its box, and never that what went in came out. It has tries now that give three names one id and report a name that isn't drawn. Counting the components against the tries also showed that 26 public SwiftUI pieces had none, the dialog, the toast stack and the recent tags picker among them.
- **What that turned up before anything ran:** the recent tags picker moved a highlight nobody could see. The dialog couldn't get narrower or scroll. The web dialog and popover had the second fault too: with sixty lines in it a popover ran 700 px off the screen, and a dialog's buttons couldn't be reached. Both scroll now, tried in the browser.
- **Looking at what went in:** going over the list pages again with the input beside each picture took ten minutes and showed two more: a tag field with tags in it said its own label as if someone had typed it, and tabs with no options were a grey dot. It also caught a mistake in the fix itself. Rows had new names, and the strip still looked for the chosen tab by its old one, so a tab past the edge would have stayed there.
- **What the independent reader caught this time:** our cure for tall layers made every dialog and popover a scroller, and a scroller cuts what passes its edge: a slider's bubble, a swatch's glow, the list a tag field opens. They scroll now only when their content is taller than the room. Three of the new checks would have passed with the fault still there. One looked for "Line 1" and would have been happy with "Line 12".
- **A false alarm:** one date cue was reported as stuck. The same clicks passed when the laptop was less busy, and a sample of the program showed it opening a calendar, slowly. The tool now times each click and not the whole try.
- **The same hole on the web (1 January):** the midnight build was clean apart from the testing program itself, where two things had one name. That left two hours until the next slot, so we counted the web package's exports against the names in the web tries as well. 23 parts had no try, among them toasts, forms and right-click menus; the toast line was an empty stub.
- **What those 23 showed:** a toast with a long message ran 2,000 px and more past the window, and in SwiftUI the toast stack asked each card for its full width and never offered less. An icon name the set doesn't have took the whole page down, and icon names often come from saved data. A form, a row of radio keys and a hollow date pill grew past their place. And one with ordinary words: a tag such as #spring-season-harbour broke at its hyphen at the end of a line, lost its tab, and left a blue sliver over the word before it.
- **The commonest one, last:** nothing had ever been tried without its data. A list that hasn't loaded, a list with holes where a record was deleted, a field a response left out: 55 of 138 such tries took the page down, in 31 components ("Cannot read properties of undefined"). The types forbid it, and a page's data doesn't read types. Two helpers cover every list and every word now, and 922 web tries leave only the reports we expect.
- **What the independent reader added:** a list of about twenty more ways saved data could stop a page. A week scale of 2^53 or a cloud at minus infinity hung the tab for good. A language written "en_US", as many servers do, threw while a number was drawn. A tag's first fix was wrong as well: it held a hyphen to the letter after it, and cut a family emoji in two. A tag is one box now and its words are left alone. Two of its claims didn't hold up against the code.
- **What the 26 untried SwiftUI parts showed (02:00):** 1,001 tries in light and as many in dark, no crash. Every row with a shared id is there, long dialogs keep their title and buttons, and toasts give way. And one part drew nothing at all: the waiting shape, an empty box since it was written. It asked its recipe for a style called "field", which doesn't exist, and a recipe answers nothing for a name it doesn't know. We then checked every name the SwiftUI code asks for. Two more sunk fields were never drawn, and the focus rings of links and ink picks were zero wide, so nobody using a keyboard could see where they were. A debug build now says when a name is missing.
- **Who has the keyboard (04:00):** the 04:00 build was clean. In its pictures the waiting shape is there, and the shadows in a scrolling menu bar are whole. The keyboard fixes hadn't worked. A link and an ink pick still showed no ring, and the switcher still didn't move. The first guess was the tool. SwiftUI lets Tab reach a button only when the Mac's Keyboard navigation is on, and a program can't pretend that it is. But the ordinary button had a ring before any key was pressed.
- **What that showed:** our button takes the keyboard on every click and as a window opens, so in an app, clicking Bold takes the caret out of the text. A toggle was the opposite: Tab stopped on it, nothing showed that, and Space did nothing. Radio keys moved with the arrows and never showed where they were. The calendar made 42 stops of its days and opened with the keyboard on a day of the month before. The 02:00 fix for that hadn't worked.
- **The system behind it:** each control had settled the question for itself, in 21 places, and the pressed ones used a modifier that puts the keyboard around the button and not on it. A button inside it can't hear Space, and its style can't see the focus.
- **What we chose and why:** one rule in one file. A click never takes the keyboard, and Tab follows the Mac's setting, as with Apple's own buttons. An app that wants Tab to reach everything says so once; the library already had that switch, for tool buttons only. A calendar is one stop with a cursor inside, as the tree is.
- **What the independent reader added (04:37):** our first version brought the fault back in any app that used the switch, because a view that takes the keyboard takes it on a click as well. The keyboard now lands on an empty view behind the button, which nothing can click. Its other finds were as good: a person cue ignored Space as the toggle did, Return flipped a toggle inside a form, and a suggested word was accepted by merely reaching it with Tab. Our new tries read words, so all of them would have passed with no ring drawn. They look for the ring's green now. Two claims were wrong, and a picture settled each in a minute: the tool strip's ring does follow the arrow keys, and a fan of choices does mirror in a right-to-left layout.
- **Found by looking twice:** beside the 02:00 picture the date field had its sunk well at last, and it said 1/1/2027 with nothing chosen. The Mac's own field can't be empty, so a required date looked filled in. It says "Choose a day" now, as the web's does.
- **What we did:** a toast is one line, at most 600 wide, and its message and detail share it fairly: the short one stays whole. A tag moves to the next line in one piece. An unknown icon keeps its place, draws nothing and is mentioned once in the console.
- **Media hooks:** the before and after picture pages from the tool.

### How it feels (31 December)

- **The itch:** the owner: "also fix the behaviour of our lot of component better right now lot of them just feels very bad". The old feedback list was no help: every entry on it was done.
- **How we found the faults:** we used each component with a real mouse, played at a fifth of its speed, and photographed nine moments of every movement. A second tool lists what moves, for how long and how far it swings past its place.
- **What felt bad:** menus, selects and popovers ghosted in for 250 to 350 ms with nothing moving, and left as slowly, so choosing an option showed the old and new words on top of each other. Buttons did nothing under the pointer. The thumb of tabs ran 13 px past the end of its track on a long jump and was cut off there. The calendar went blank at every month change. A held number key showed only blur.
- **The system behind it:** the springs were chosen by what a thing is made of. Nobody had written down how long a person will wait. A bounce is a share of the distance, so it looks right on a switch and wrong across four tabs. And three of the worst faults weren't choices: the motion was written and never played. The toast's entrance read a variable the page can't see, and the browser drops such a value without a word. The select's opening lost to another class on the same element.
- **What we chose and why:** a page of rules, `docs/FEEL.md`, and one arrival and one departure shared by every surface. The token generator stops on a value nobody has set.
- **A trick that fooled us:** slowed down, chevrons seemed to turn twice. The icons run on their own clock, so the slow film was wrong. Photographs at real speed showed one clean turn. The first hover shade was a mistake as well: it made a light button sink into the page.
- **Proof:** the strips before and after. A menu can be read at 80 ms where it was still see-through at 120. Sliders, split panes and the time scrubber stay within 2 px of the pointer. No test suites were run.
- **What an independent reader found next:** a closing dialog took clicks for 150 ms. The new hover light stayed on while a button sank, lit up busy buttons and was painted twice in a group. Toggles ignored the pointer, a disabled switch stretched, and a navigation menu in a dark area opened light. We tried each claim in a browser first. Two were wrong: menus never took those clicks, and a toast already follows the finger.
- **What the last films found:** a dragged sheet moved twice as far as the finger, because Base UI moves it with one property and our style moved it again with another. Sorted rows all crossed in one spot, words on top of words. An attachment jumped when its status changed.
- **Media hooks:** the slow-motion strips, one pair for each component.

## Open gaps

As of 2026-12-10, from `docs/LAUNCH_CHECKLIST.md` and `docs/BACKLOG.md`:

- The repository weighs 352 MB, 338 MB of it old screenshots in history, and every SwiftPM user downloads it; 911 public commits carry a personal email address. Fixing either rewrites history.
- Only Button and Surface are checked for styling from the published package (every export is checked for rendering); CI's browser tests still don't block a merge. The full suite passes on vm-agent as of 10 December; the idle-performance gate failed again on 27 December, for the reasons below.
- The idle-performance check needs its budgets reviewed. The frosted gallery and its 100 icon pages have none yet. The two front pages each run three more floating animations than their budget allows: the two frosted icons and the morphing key added on 27 December. Their layout and style work stayed inside the budget. Either three older floating objects come off or the budget goes up.
- Three feature tests no longer match the morphing page. Two look for the icon's name on the big icon in Try it, which the page stopped writing when it got its own player. One presses the only More button, and there are two now.
- The SwiftUI versions of the code field, tag field and tree have been clicked and typed in at random on a Mac, off screen. Nobody has used them by hand, or on a phone. The SwiftUI code field edits only from the end, as Apple's own passcode entry does, so a wrong digit in the middle means deleting back to it.
- The three new docs pages have no idle-performance budget yet.
- Touch was tried in a simulated phone browser only. No MetalUI component from this week has been used on a real phone.
- A SwiftUI tooltip stays in the window only when the app puts `metalTooltipHost()` on its root view. Without it, a long one near the edge is cut. The guide now says so; a host that sets itself up would be better.
- Copying the three new components from the site needs a newer package than the site asks for. Raise the version named in `scripts/build-registry.mjs` (TOKENS_SINCE) at the next release, before the site deploys.
- 21 SwiftUI components are still placeholders with the web's names and arguments and the Mac's own look, the combobox, the radio group and pagination among them. The site's page of unfinished work lists them.
- The SwiftUI morphs haven't been seen running: no one has opened them in an app or the simulator since they were redrawn.
- In SwiftUI at 16 points, a few icons (pause, group, tidy, send away) have a drawing of their own for that size. A morph draws the large version and swaps when it lands, so pause widens by about a third of a point and the other three change shape. Read from the code, not seen running.
- Four more feature tests failed on GitHub for 0.6.0 (949 of 959 passed, three more on a second try): the hold-to-delete lid, the AI composer under reduced motion, the off-screen spinner and the icon detail pages. The lid, the spinner and the composer were each tried on the live site and work. The detail pages ran out of time taking screenshots. GitHub's slow machine is the likely cause of all four.
- One security alert has no fix to install: Pillow 13.0.0, its newest version, can crash on an integer division in ImageMath. Only the launch film's music tools install Pillow, through matplotlib, and nothing there calls ImageMath.
- The launch film moved from Remotion 4.0.529 to 4.0.551 for the security update and hasn't been opened or rendered since.
- The frosted icons are React only. SwiftUI has no version, and they aren't in the shadcn registry.
- npm doesn't yet let GitHub publish `@unlocalhosted/metalui-icons`. Until the owner allows it, the next release will stop at the icons package, after MetalUI itself has gone out. The command is in `docs/RELEASING.md`.
- The Island has no docs page, though every component should have one. Most of November's SwiftUI additions (menu sections, tooltip edges, palette keys, keyboard stops) have no React twin yet.
- React Plumber's ledgers hold 3,657 places of known drift in the library and 1,259 in the docs site; 29 are paid down by hand. Since 0.11 (ledgers re-recorded on 2026-12-11: 1,259 in the site, 3,657 in the library) Plumber can fix recorded debt once a person picks the token. The configs don't yet name the site's component folders or the library's `mu-` part names, which 0.11 proposes.
- The docs build bakes in the live GitHub star count, so two builds of one commit differ on every page.
- `AI.md` is 201 kB, about 50,000 tokens for an agent to read.
The November host fixes (chapter 7) are partly unseen in a running app.
- Every test run rewrites the committed captures byte-differently, which is how the repository got heavy.
- A decision on what the web does in place of a haptic is still open (backlog, "Snap guides").

---

## Shipped · 2026-W39

- MetalUI exists: tokens from one source, Button, 31 Soft Hardware icons and a life icon set, on npm as 0.1.0 to 0.2.1 and live at metalui.dev. [Ch. 1](#1-a-library-from-a-reference-sheet-2425-september)
- X-ray cards you handle with the real component inside, not sliders. [Ch. 2](#2-x-ray-docs-2526-september)
- Icon motion as data, one act per icon, played the same on web and SwiftUI. [Ch. 2](#2-x-ray-docs-2526-september)

## Shipped · 2026-W40

- 0.3.0: more than 30 new components and six installable blocks, so the library covers a whole app, not one. [Ch. 4](#4-becoming-a-full-library-30-september--1-october)
- shadcn install works on a clean machine in Vite and Next.js (92 of 92 items, 0 type errors), and no longer breaks a host's spacing. [Ch. 4](#4-becoming-a-full-library-30-september--1-october)
- Text meets 4.5:1 contrast in both colourways; Tailwind v3 apps get an unlayered stylesheet (0.3.3). [Ch. 5](#5-speed-and-contrast-gates-and-release-04-18-october)
- Performance gates and one low-power switch. [Ch. 5](#5-speed-and-contrast-gates-and-release-04-18-october)

## Shipped · 2026-W41

- 0.4.0 and 0.4.1: SwiftUI on iOS, 30 new glyphs that morph on both platforms, hold-to-confirm, async buttons, date ranges and time zones, cues you edit inside text. [Ch. 5](#5-speed-and-contrast-gates-and-release-04-18-october)
- One shape, many states: the Island and the Fan open as one body. [Ch. 5](#5-speed-and-contrast-gates-and-release-04-18-october)

## Shipped · 2026-W45

- 0.5.1 on npm: Island, Dial, one-shape morphing, CSS habits on every component. [Ch. 6](#6-the-quiet-month-and-051-9-october--4-november)

## Shipped · 2026-W47

- (on main, not released) Menu headings, tooltip sides, palette keyboard stepping, a minimum pointer target, contrast fixes for code and link paths. [Ch. 7](#7-what-a-host-app-needs-1823-november)

## Shipped · 2026-W48

- (on main, not released) Tool buttons and the Island capsule can be keyboard stops in a host app. [Ch. 7](#7-what-a-host-app-needs-1823-november)

## Shipped · 2026-W50

- Every component in the package is now checked to render from the npm tarball before a release, not only Button and Surface. [Ch. 8](#8-back-to-the-launch-checklist-10-december)
- Every component's description fits a search snippet and the library cards, in plain words. [Ch. 8](#8-back-to-the-launch-checklist-10-december)
- Danger words in menus, the palette, toasts, text areas and link cues meet 4.5:1 contrast in both colourways, on web and SwiftUI. [Ch. 8](#8-back-to-the-launch-checklist-10-december)
- A shadcn install from metalui.dev was opened in a browser and clicked for the first time; it works in both colourways. [Ch. 8](#8-back-to-the-launch-checklist-10-december)
- A Tailwind v3 app that imports MetalUI's unlayered stylesheet keeps its own spacing scale and fonts; the full browser suite passes again. [Ch. 8](#8-back-to-the-launch-checklist-10-december)
- The home page's red button no longer animates while nobody is touching it, and the idle-performance gate passes on all 309 pages. [Ch. 8](#8-back-to-the-launch-checklist-10-december)
- Styles that never applied now do: the studio-week light, the scoped Menu, Popover and Select hosts, cue field corners, status captions; and the Selection frame's text block shows keyboard focus. Found by React Plumber, each proven on every docs page. [Ch. 8](#8-back-to-the-launch-checklist-10-december)

## Shipped · 2026-W52

- (0.6.0) 100 frosted glass icons for React, each with its own page, 13 colours and an act that plays when you click it. [Ch. 9](#9-the-frosted-icons-come-over-27-december)
- (0.6.0) Morphing icons are choreographed: an eye shuts, the night crosses the sun, a sheet turns to its edge and becomes a tick. They have their own page, with pairs to press at full or quarter speed. [Ch. 9](#9-the-frosted-icons-come-over-27-december)
- Frosted and morphing icons are on both front pages, and every icon set has its own row in the docs sidebar. [Ch. 9](#9-the-frosted-icons-come-over-27-december)
- 91 of the 92 open security alerts are fixed; the last has no fix published yet. [Ch. 9](#9-the-frosted-icons-come-over-27-december)
- metalui.dev has a favicon: a chrome M on the logo's red and graphite enamel. [Ch. 9](#9-the-frosted-icons-come-over-27-december)

## Shipped · 2026-W53

- MetalUI's 287 icons install on their own, without the components: `npm install @unlocalhosted/metalui-icons`. [Ch. 9](#9-the-frosted-icons-come-over-27-december)
- (on main, not released) Three new components on web and SwiftUI: a field for sign-in codes and PINs, a field that holds several tags, and a tree whose branches open like drawers. [Ch. 9](#three-controls-the-library-lacked-31-december)
- (on main, not released) Every component takes a long word, a bad number or date, or a repeated entry without breaking the page, and `docs/ROBUSTNESS.md` says what each one does instead. [Ch. 9](#breaking-everything-on-purpose-31-december)
- (on main, not released) The same holds in SwiftUI, where a bad value used to stop the app: 864 tries, no crash. [Ch. 9](#swiftui-broken-on-purpose-too-31-december)
- (on main, not released) Menus, selects and dialogs can be read in 140 ms and are gone in 100, a selection lands exactly, and buttons answer the pointer. [Ch. 9](#how-it-feels-31-december)
