# MetalUI agent rules

MetalUI is an open-source React and SwiftUI component library in the "Soft Hardware" style. Read `docs/PLAN.md` before you change structure. Production is `https://metalui.dev`. On npm it is `@unlocalhosted/metalui`, and on GitHub it is `vijayksingh/metalui`.

## Layout

```
apps/docs/                 metalui.dev: Vite + React Router + Tailwind v4 + DialKit
  src/app/                 shell, navigation, colorway
  src/pages/               one file per route (foundations/*, components/*, icons)
  src/ui/                  docs-only building blocks (PageHeader, Section, Bench, Rules, Code)
packages/metalui/          the published package, @unlocalhosted/metalui
  src/components/<name>/   <name>.tsx, <name>.css, <name>.agent.md, meta.json
  src/components/tokens.css, theme.css   generated (--mu-* variables; Tailwind @theme)
  src/icons/               Icon runtime + generated catalog, CSS and components
  icons/src/               icon geometry and motion source (icons.mjs, tuned16.mjs)
  public/                  generated registry (r/), icon SVGs, AI.md, llms.txt, manifests
tokens/tokens.json         the one source for materials, colorways, springs and foundations
swift/ + Package.swift     MetalUI for SwiftUI (tokens generated from tokens.json)
scripts/                   generators: tokens, icons (product + life), SF Symbols, registry, agent docs
e2e/                       Playwright feature slices; captures land in docs/captures/
```

## Load-bearing rules

- **One source per fact.** Tokens live in `tokens/tokens.json` and icons in `packages/metalui/icons/src/icons.mjs`. Never hand-edit generated files (`tokens.css`, `theme.css`, `*.generated.*`, `MetalTokens.generated.swift`, `public/`); run `npm run generate`.
- **CSS and layout contract** (`docs/CSS_SYSTEM.md`): keep Tailwind v4; arrange content with generated `mu-stack`, `mu-cluster`, `mu-auto-grid`, semantic `gap-mu-*`, and named `*-mu-space-N` steps. Preserve recipe-specific control dimensions. Read the guide for responsive layout, typography rhythm, cascade precedence, npm/source differences, and host-safe overrides before extending styles.
- **Six layers** (`docs/COMPOSITION.md`): Foundations → Parts → Components → Objects → Instruments → Places. Parts are pieces with a look and no job (well, plate, label, glyph, LED, keycap). Components are controls you operate (button, select, tabs). Objects are things with a body that stand for a person's stuff (folder, card, connector). Instruments exist only while you act (selection frame, lasso, cursor). Places have area and hold objects (region, lens, the past). Everything is Soft Hardware, so "it looks physical" never decides the layer; what it is to the person does. Place every new thing with the tests in that document before building it, and never call anything a "primitive".
- **Foundations first, then one component at a time.** Follow the owner's global rules: atomic layered changes, every state and transition of a component thought through before the next one starts.
- **Every component ships three things together:** React (`.tsx` + `.css`), SwiftUI (`swift/Sources/MetalUI/Components/Metal<Name>.swift`) and the agent guide (`<name>.agent.md`), plus `meta.json` and a docs page under `apps/docs/src/pages/components/`.
- **React components wrap Base UI.** Don't reimplement focus management, keyboard handling or ARIA that a Base UI part already provides. The component layer moves to Tailwind v4 utilities from `theme.css`.
- **Swift types are prefixed `Metal`.** Target platforms are macOS 14 and iOS 17. CI builds macOS and the iOS Simulator; keep platform-specific adapters behind `canImport(AppKit)` / `canImport(UIKit)` guards.
- **Material recipes are shared.** CSS and SwiftUI render the same fill and shadow stack; never tune one platform alone.
- **One shape, many states** (`docs/ONE-SHAPE.md`): when a thing changes what it shows (a capsule opening into a panel, a trigger becoming its popover, a bar winding into a dial) it is one shape that morphs: the outline travels on the surface spring with true corners, the content dissolves inside it. Use `MorphShape` / `morphTo()` (View Transitions); never fake a size with clip-path or scale, never hang a panel off its trigger, never animate width or height.
- **Performance rules live in `docs/PERFORMANCE.md`.** Nothing runs at rest, only transform and opacity animate, one low-power switch, one import ships one component. `npm run check` lints transitions; `npm run bench:gate` and `npm run bench:bundle:gate` hold the numbers.
- **CSS habits live in `docs/CSS_HABITS.md`.** Hover only for a fine pointer (`pointer-hover:`, never `hover:`), focus is an outline, inner scrollers contain their scroll, timing from tokens, logical inline sides, `dvh`/`svh`, named stacking, `overflow-clip`. `npm run lint:habits` (part of `npm run check`) checks the shipped CSS; its allowlist only shrinks.
- **Hard values are part of every component** (`docs/ROBUSTNESS.md`). Words yield, numbers and dates are checked before they're drawn, repeated ids both show, and a bad value never stops the page. Use the helpers in `src/text/words.tsx` and `src/text/values.ts` (SwiftUI: `MetalGuards.swift`). Try to break a new or changed component with `e2e/break/` before calling it done.
- **How it should feel** (`docs/FEEL.md`): a surface grows from its trigger, can be read in 140 ms and is gone in 100 ms; what a key opens is there at once; a selection lands exactly; a cap answers the pointer. Look at any new or changed motion in slow motion with a real mouse, and measure it with `e2e/break/feel.tsx`.
- **How it should feel** (`docs/FEEL.md`): a surface grows from its trigger, can be read in 140 ms and is gone in 100 ms; what a key opens is there at once; a selection lands exactly; a cap answers the pointer. Look at any new or changed motion in slow motion with a real mouse, and measure it with `e2e/break/feel.tsx`.
- **Design drift is checked by React Plumber** (`@unlocalhosted/react-plumber`, the `plumber` CLI). The library (`packages/metalui`) and the docs site (`apps/docs`) each have a `plumber.config.ts` built from their own tokens and a committed ledger of known debt, so only new drift fails: run `npx plumber --root <app> check` before committing styling, press Alt+B on the running docs site to see drift on the page, and expect the edit hook and the pull-request check to report it. Fix the code; never edit the config or ledger to make a finding pass. A real exception is recorded with `npx plumber --root <app> ledger accept <key> --why "…"`. Each app's `AGENTS.md` has Plumber's own instructions.
- **Tests are integration or e2e only** (Playwright feature slices). No unit tests.
- **X-ray cards are handled, not slid.** Every x-ray card holds a specimen: the real component, changed by handling it, never sliders. Follow `docs/EDITING_LAYER.md` (the Button x-ray is the reference) and build on `apps/docs/src/ui/edit`.
- **Every docs page is real documentation.** No throwaway demo pages. Tunable values go in a DialKit panel on the page.

## Commands

```bash
npm ci
npm run dev          # docs on http://127.0.0.1:4193
npm run generate     # tokens, icons, registry, agent docs
npm run check        # generated files are fresh
npm run symbols      # SF Symbols for both icon sets (macOS, Xcode toolchain); symbols:check to verify
npm run test:e2e     # Playwright feature slices against the docs site (captures are not written)
npm run test:e2e:captures   # the same, writing docs/captures/web
npm run typecheck
npx plumber --root packages/metalui check   # new design drift in the library (and --root apps/docs for the site)
npm run build        # check + package (packages/metalui/dist) + docs (apps/docs/dist)
swift build
```

## Working style

- Make atomic, layered changes: one foundation or one component at a time, finished and reviewed before the next. Run targeted checks, then one full `npm run build` plus `swift build`.
- Commit each coherent chunk with a conventional commit message. Don't push unless asked.
- Keep `docs/journey.md` current in the same turn as the work: a new entry when a gap is found, feedback lands, a fix ships or a direction changes, a line under that ISO week's **Shipped** heading, and the **Open gaps** list kept true. Commit it with the work.
- Visual changes: verify them in the running site in both colorways and with reduced motion before calling them done.
- Don't publish to npm, tag, or deploy without an explicit request.
