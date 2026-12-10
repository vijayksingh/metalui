# Neon on how React Plumber could learn a project (2026-12-10)

Gemini 4 Neon (XHigh), read-only, asked for its own list from the evidence in `plumber-accuracy.md`, the second project and Plumber's built code, before seeing my proposals. Kept as it answered, with local paths shortened. What changed because of it is in `plumber-accuracy.md`, "Second opinion".

## 1. Mechanisms to learn an unseen project’s shape

### A. Token-graph layering (replaces flat prefix + 2-tier heuristic)
*Fixes: **1, A, 13, 14, 15, 18, 21, 25, 26, 27***

Today [decisions/index.js](node_modules/@unlocalhosted/react-plumber/dist/decisions/index.js#L116-L141) drops non-Tailwind `:root` variables whenever a family already has `@theme` keys (`declared.has(...)`), while letting `motion`/`opacity`/`z` ingest every `:root` recipe variable. Worse, [decisions/index.js](node_modules/@unlocalhosted/react-plumber/dist/decisions/index.js#L236-L239) + [decisions/callers.js](node_modules/@unlocalhosted/react-plumber/dist/decisions/callers.js#L14-L33) infer a 2-tier model (`var()` ref ⇒ `semantic`, literal ⇒ `primitive`). In any 3-tier system (foundations → shared scales → component recipes), layer 3 references layer 2, so Plumber inverts them: it bans the shared scale (`--mu-spring-release-d`) and recommends a private recipe (`--mu-r-icon-button-tool-transition`).

Replace this with a **token dependency & usage graph**:
1. **Classify tokens into 4 roles by graph topology + usage spread, not naming:**
   - **Backing/theme-switched roots:** referenced only by other custom properties, or redefined across theme scopes (generalize [decisions/css.js](node_modules/@unlocalhosted/react-plumber/dist/decisions/css.js#L87) from `/^\.dark$/` to all theme/attribute/media overrides).
   - **Shared scale / semantic tokens:** referenced across ≥ *K* distinct components/files (high fan-in), or belonging to a monotonic/stepped stem (`*-0..80`, `*-xs..xl`, `*-1..12`, `--font-*`, composite typography roles).
   - **Component-scoped / private recipes:** referenced in only 1 component directory/file (fan-in = 1), or carrying a discovered component slug (`--*-button-*`, `--*-card-*`).
   - **Runtime/per-element vars:** assigned in JSX `style={{ '--c': ... }}` or never statically defined in CSS → treat as opaque, never as a raw colour (**17**).
2. **Decouple *allowed decision* from *global scale* and *suggestion pool*:**
   - Component recipes are **allowed decisions** inside their owning component (no raw-value noise, **1, A**), **excluded** from the global spacing/radius ladder (**25**), and **never suggested** outside their owning component (**14, 21, 26, 27**).
   - Only a **shared scale** token can make a literal "on scale" or win as a suggestion. When an exact match exists, public/shared beats component-private (**26**).
3. **Symbolic alias equivalence:** in [rules/attribution.js](node_modules/@unlocalhosted/react-plumber/dist/rules/attribution.js#L82-L120) and [rules/provenance.js](node_modules/@unlocalhosted/react-plumber/dist/rules/provenance.js#L117-L128), follow single-var aliases (`--lift2: var(--raise-raw)`) symbolically to their canonical root variable before comparing against decisions, so multi-theme/dark-mode overrides don’t break alias matching (**13**).
4. **Composite type-role detection:** keep `font`-shorthand variables (`fontParts()` in [rules/families.js](node_modules/@unlocalhosted/react-plumber/dist/rules/families.js#L224) already parses them) even when `--font-*`/`--tracking-*` exist, and index any `@utility` (or class) whose body sets only typography properties as a composite type decision (**18**).
5. **Project override precedence over framework defaults:** never let `frameworkVariables` shadow a project-declared `@theme` override (`--font-sans: var(--mu-sans)`) anywhere in the entry CSS graph just because `decisions.*.from` lists a different file (**15**).

### B. Package boundaries: separate *Resolution Graph* from *Audit Scope*
*Fixes: **10, 11, B, C, D, E***

Today [project.js](node_modules/@unlocalhosted/react-plumber/dist/project.js#L22-L25) pulls `linkedSourceFolders(root)` into the consumer’s `projectSourceFiles` (so `apps/docs` audits all of `packages/metalui`), while [adoption/init.js](node_modules/@unlocalhosted/react-plumber/dist/adoption/init.js#L43-L48) only looks in `src/components{/ui}` and ignores npm/workspace UI packages unless they ship a `plumb` preset ([presets/index.js](node_modules/@unlocalhosted/react-plumber/dist/presets/index.js#L272-L283)).

1. **Nearest `package.json` = ownership boundary:** workspace dependencies stay in the **resolution graph** (tokens, CSS classes, components, variants), never in the consumer’s findings/ledger (`inScope: false`) (**10, D**).
2. **Infer published API from `package.json`:** when `private !== true` or `exports`/`files` exposes CSS (`./theme.css`, `./tokens.css`), mark exported public tokens as `exported` by default (report "unused internally, exported" separately from debt, or check usage across sibling workspace consumers) (**B**).
3. **Zero-config UI dependency & local component discovery:**
   - Any dependency (workspace or `node_modules`) imported in JSX that ships CSS (`exports`/`sideEffects`/`files`) or exports React components accepting `className` + union/variant props (via source or `.d.ts`) is auto-discovered as a `package:<name>` ownership source, even without a `plumb` preset (**E**).
   - Auto-load a sibling workspace dependency’s `plumber.config.*` as an implicit preset (inheriting its public/private token layers, `markers`, and contracts).
   - For local components (**11**), detect directories of exported PascalCase components reused across ≥ 2 files with `className` + variant props instead of hardcoding `src/components{/ui}`.
4. **Private-token boundary rule:** once a dependency’s tokens are classified as component-private (via Mechanism A or package preset), a consumer setting or reading one emits `ownership/<Component>` rather than plain `provenance/*` (**E**).

### C. Compiler-truthful extraction & CSS/JSX semantics
*Fixes: **2, 4, 12, 24, 28***

These are structural parser/lowering bugs reproduced in [repro/](scratch/repro/src/app.css), not heuristics:
1. **`@utility` nested selectors (2):** [lower/css.js](node_modules/@unlocalhosted/react-plumber/dist/lower/css.js#L227-L250) relies on LightningCSS, which skips unknown `@utility` blocks. Unwrap `@utility <name> { … }` bodies into synthetic style rules (or inspect Tailwind’s compiled AST) before extracting declared classes.
2. **Complete Tailwind utility→token tracing (12):** [lower/tailwind.js](node_modules/@unlocalhosted/react-plumber/dist/lower/tailwind.js#L246-L257) hand-maps emitted CSS props and misses `width`/`height`/`min-*`/`max-*`/`translate`/`--tw-ring-color`/`--tw-shadow-color`. Trace `system.theme` lookups directly during `compileAstNodes` (or cover Tailwind v4’s full namespace table) so `@theme inline` usage is exact.
3. **Lookup-object values only (4):** in [collect/classes.js](node_modules/@unlocalhosted/react-plumber/dist/collect/classes.js), only collect `Property.key` as a class inside boolean-map helpers (`clsx({ 'cls': cond })`); for indexed string records (`POPUP[side]`), collect `Property.value` only.
4. **Ring vs. elevation & single-counting (24):** treat spread-only `box-shadow` (`0 0 0 <spread> <color>`) as ring/outline (judged on width + colour), and emit one finding per shadow instead of double-counting `elevation` + `color`.
5. **Ancestor focus rings (28):** extend [habits/index.js](node_modules/@unlocalhosted/react-plumber/dist/habits/index.js#L217-L224) from same-element `focusKey` to JSX ancestors styled with `:focus-within` or `:has(...:focus-visible)`.

### D. Hook classes & safe suggestion invariants
*Fixes: **3, 5, 19, 21, 27, C***

1. **Repo-wide hook scanning:** expand [collect/selector-hooks.js](node_modules/@unlocalhosted/react-plumber/dist/collect/selector-hooks.js) beyond `root`’s `src` to repo-level test suites (`e2e/`, `*.spec.*`, `*.test.*`), sibling workspace consumers, and dotless DOM/test APIs (`classList.contains`, `getElementsByClassName`, `toHaveClass`).
2. **Prefix clustering (proposal, not silent ignore):** when ≥ *N* unstyled classes (e.g. ≥ 10 across ≥ 3 files) share a prefix (`mu-*`, `ds-*`) and co-occur on elements alongside valid styling utilities, propose `markers: ['<prefix>*']` in `init` (**3, C**).
3. **Hard suggestion guardrails:**
   - Same CSS property / value kind only (`rounded-*` never suggests `inset-*`; shorthands never replace single properties) (**5, 14, 21**).
   - Never add `!important`, never flip polarity suffixes (`on`/`off`, `live`/`off`, `open`/`closed`), and recommend *deletion* when the element already sets the property (**5, 19**).
   - Never suggest a constant token for a computed expression (`borderRadius: R`, `HH * 0.64`) (**21**).
   - Always print `old → new` in `plumber fix` and refuse value-changing rewrites unless `--token` explicitly names the target (**27**).

### E. Learning from the project’s own rules & empirical compliance
*Fixes: **1, A, habit selection & rule proposals***

1. **Empirical habit activation (works with zero docs):** [adoption/init.js](node_modules/@unlocalhosted/react-plumber/dist/adoption/init.js#L25) hardcodes 4 default habits while throwing away the break counts it already computes. Instead, compute **compliance rate** (`conforming / (conforming + breaks)`) for every habit (plus whether custom helpers like `@custom-variant pointer-hover` exist). Propose enabling habits where the project already conforms at ≥ 85% (and ask before enabling defaults with ~0% adoption).
2. **Generated-file awareness:** detect `Generated by … Do not edit` headers, `*.generated.*`, and `package.json` codegen scripts. Read generated files for token/selector resolution and habit checks, but do not treat them as hand-editable provenance targets (**1, A**).
3. **Written-rule & config mining as *init-time proposals*:** scan existing configs (`tokens.json`/DTCG, `stylelint`/`eslint` rules, custom lint scripts) and markdown guides (`AGENTS.md`, `docs/CSS_*.md`) *only* to draft candidate `plumber.config.ts` settings (token sources, `markers`, `habits`, `contracts`) that are immediately verified against the codebase and confirmed in `init`. Prose never executes as a rule at `check` time.

*(Note: **6, 7, 8, 9, 16, 20, 22, 23, 26** are orthogonal CLI/key-identity/overlay bugs — canonical key across `check`/`why`/`fix`, `--debt` support in `agent`/`fix`, `--token` parsing leading `--`, `--family` filtering JSON, per-site titles — not project-adaptation heuristics.)*

---

## 2. What `init` should ask the person

Ask **only** what static inference cannot settle with high confidence (0–5 questions total, each displaying the inferred default + concrete counts/samples):

1. **Package role & boundary** *(shown only in workspaces or publishable packages)*:
   > Detected publishable library (`exports`: `./theme.css`, `./tokens.css`) / workspace consumer of `@unlocalhosted/metalui`. Judge only files in `<root>`, mark exported CSS tokens as public API, and check overrides of `@unlocalhosted/metalui`? `[Y/n]`
2. **Token layers & scale** *(shown when non-`@theme` token files, generated files, or high-cardinality `@theme` namespaces exist)*:
   > Found 14 shared spacing steps (`--spacing-mu-space-*`), 859 single-component `--spacing-*` tokens, and 1,200 `--mu-r-*` tokens in generated `tokens.css`. Use the 14 shared steps as your spacing scale, and treat `--mu-r-*` / single-component tokens as component-private (allowed internally, excluded from suggestions, forbidden for consumers)? `[Y / edit stems]`
3. **Hook / marker prefixes** *(shown only when an unstyled prefix cluster is detected)*:
   > Found 555 unstyled `mu-*` classes beside utility classes (302 also queried in `e2e/`). Treat `mu-*` as public hook names (`markers`), not dead classes? `[Y/n]`
4. **Owned components** *(shown when `components.json` is absent or UI packages / non-standard dirs exist)*:
   > Enforce component ownership on: `[x] package:@unlocalhosted/metalui (42)`, `[ ] local src/ui (14)`? *(In a library: allow internal composers to style low-level parts without variants?)*
5. **Empirically adopted habits** *(shown when non-default habits have ≥ 85% compliance, or a default habit has ~0% adoption)*:
   > Your code already follows `overflow-clip` (100%), `overscroll-contain` (95%), `viewport-dynamic` (92%). Enable these habits too? `[Y / pick]`

---

## 3. What to measure to prove it generalises

Test on a **held-out corpus of 8–10 real projects** (never tuned on during rule design) spanning distinct archetypes:
1. Design-system monorepo (library + docs/consumer, e.g. a non-MetalUI monorepo like Radix/Base-UI/Catalyst-style).
2. Plain Tailwind v4 app with `[data-theme="dark"]` + local CSS variable aliases.
3. `shadcn/ui` app (`components.json`, `@theme inline`, `cva`, `cn`).
4. Consumer app importing a published npm UI library **without** a `plumb` preset.
5. Plain CSS / CSS Modules app with 3-tier custom properties (primitive → semantic → component).
6. App with DTCG `tokens.json` / Style Dictionary generated CSS.
7. App with BEM/QA hook classes (`qa-*`, `js-*`) + repo-root Playwright/Vitest tests.

**Metrics (run both zero-touch `init --yes` and post-`init`):**
- **Precision per rule family** (audited sample per repo): `existence/dead-class` ≥ 95% (MetalUI today: 6%), `dead/*` ≥ 95%, `provenance/elevation` ≥ 95%, `ownership/*` ≥ 90%, `habits/focus-outline` ≥ 90%.
- **Planted-drift recall (anti-blindness gate):** inject 10–15 known regressions into every held-out repo (off-scale spacing equal to a component-private nudge, consumer overriding an npm component’s padding/colour, consumer setting a private token, real dead-class typo, ungated `:hover`, genuinely missing focus ring, raw hex, literal `z-index`). Require **≥ 90% recall** — ensures FP reduction didn’t weaken detection.
- **Suggestion & autofix safety:**
  - `Safe-Top1` ≥ 95% (same CSS property, never another component’s private token, never flips polarity or adds `!important`).
  - **Silent-value-change rate = 0%** on `plumber fix`.
  - **Computed-style diff = 0** on all exact-match autofixes.
- **Boundary & `init` fidelity:**
  - **0%** cross-package debt leakage in monorepos.
  - Scale-inference F1 vs. human ground truth (measures private tokens leaking into scales and real scales missed).
  - Median `init` prompt count ≤ 4; ≥ 80% of inferred defaults accepted unchanged.
- **Ablation check:** zero MetalUI-specific tokens/paths in inference code; precision/recall on held-out repos within 5 points of MetalUI.

---

## 4. Findings in `evidence.md` that look wrong, overstated, or MetalUI-specific

- **Entry 15 (`--font-sans` mistaken for Tailwind default) — Wrong root-cause claim:** [evidence.md](evidence.md#L189-L194) says *"nothing here reads `--font-sans`."* In fact, [apps/docs/src/styles.css](apps/docs/src/styles.css#L10-L14) explicitly writes `@theme inline { --font-sans: var(--mu-sans); --font-mono: var(--mu-mono); }`. Plumber mapped `var(--mu-sans)` to `--font-sans` because `styles.css` aliased it, then mislabeled `--font-sans` as `framework` only because [apps/docs/plumber.config.ts](apps/docs/plumber.config.ts#L8-L11) pinned `decisions.type.from` exclusively to `theme.css#--font-*`. The real bug is config-scoped `from` letting `frameworkVariables` shadow a project override in `styles.css`.
- **Entry 11 (`Components: 0 found` vs. `src/ui`, `src/blocks`, `src/pages`) — Overstated:** App pages (`src/pages`) and one-off docs wrappers are **not** design-system components with ownership contracts; discovering all of them would generate false ownership errors. The real miss in `apps/docs` is `package:@unlocalhosted/metalui` (Entry E), plus optionally reusable wrappers in `src/ui`.
- **Entry E ("weigh ownership inside the design system’s own source lower, or not at all") — Overstated & MetalUI-specific:** `evidence.md` itself notes 4 of 40 internal findings were real bugs (`px-0!`, `bg-transparent`). The 36 false positives reflect MetalUI’s specific `Parts` layer (`Surface`, `Well`, `Label`, `Chip` designed to be sized by composers). Blanket-disabling ownership inside libraries would hide real internal component overrides in ordinary design systems; the general fix is per-component contracts (or distinguishing unstyled/variantless parts) and publishing a `plumb` preset (which Plumber already supports in [presets/index.js](node_modules/@unlocalhosted/react-plumber/dist/presets/index.js), though zero-config npm consumer detection is still genuinely needed per `repro/`).
- **Entry 12a (exclude `opaque-inline` from debt) — Overstated:** Dropping runtime-computed inline styles from the ledger completely creates an easy escape hatch (wrapping raw values in JS variables silences drift). They should stay ratcheted, just reported on a separate *"unverified/runtime"* line rather than mixed into proven debt.
- **Entry 18 (`read type-* utilities`) — MetalUI-specific naming:** Looking for `type-*` would overfit to MetalUI; the general detector must match any `@utility`/class containing only typography declarations (plus `font`-shorthand custom properties).
- **Entry 25 (`--spacing-toolbar-tool-radius` inside `--spacing-*`) — Partially MetalUI-specific:** The core bug (component-private dimensions polluting the spacing scale) is general and reproduced in `repro/`, but putting a corner radius and 859 component-recipe dimensions into Tailwind’s `--spacing-*` namespace is an unusual MetalUI codegen choice that amplifies the severity here.
- **Entry 3 (auto-inferring a hook prefix like `mu-`) — Overstated if automatic:** Silently ignoring any common prefix hides real typos in projects that use a custom utility prefix (`prefix(ds)` / `@utility ds-*`). Prefix clustering should only *propose* `markers` in `init` when unstyled classes consistently co-occur with styling utilities.
- **Entry 1 ("skip generated files unless asked") — Overstated if blanket:** Skipping generated files entirely would lose `@theme` tokens, `@utility` selectors, and genuine CSS habit bugs inside generated icon sheets (which MetalUI’s own [lint-css-habits.mjs](scripts/lint-css-habits.mjs#L58-L65) checks). Generated files should still be *read* for resolution and habits, just excluded as hand-edit provenance targets.
- **Entry 6 (`navigator.webdriver` to hide the overlay) — Wrong mechanism:** Sniffing `navigator.webdriver` breaks Plumber’s own Playwright-based `--page` checks and intentional browser inspection. Keep the overlay out of the accessibility tree while closed (no `role="toolbar"`/`role="status"` until opened) and add an explicit env/plugin switch.
- **Entry F (detect escaping before `security/dom-sink`) — Overstated / wrong scope:** `evidence.md` itself grades all 9 hits as *"right to review once."* Building interprocedural sanitizer/taint verification for custom escapers (`tintCode`) is brittle, high-risk for false negatives, and out of scope for a design-drift checker; `ledger accept --why` is the right mechanism.
