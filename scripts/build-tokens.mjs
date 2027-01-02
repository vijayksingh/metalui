// tokens/tokens.json → tokens.css (--mu-* + type roles), theme.css (Tailwind v4) and the SwiftUI tokens.
// `--check` fails instead of writing when an output is stale.
import { readFileSync } from 'node:fs';
import { root, emit, finish } from './lib/emit.mjs';
import { buildRecipes } from './lib/recipes.mjs';

const RECIPES = buildRecipes(JSON.parse(readFileSync(root('tokens/tokens.json'), 'utf8')).recipes);

const T = JSON.parse(readFileSync(root('tokens/tokens.json'), 'utf8'));

// ---------- feelings tints (foundations.tint) ----------
// Each family has a stroke color per colorway; they join the colorway blocks as --mu-tint-<family>.
const TINT = T.foundations.tint;
const TINTS = Object.keys(TINT).filter((k) => !k.startsWith('$') && k !== 'field-shift');
const CW = Object.fromEntries(Object.entries(T.colorways).map(([cw, c]) => [cw, { ...c, ...Object.fromEntries(TINTS.map((t) => [`tint-${t}`, TINT[t][cw]])) }]));

// ---------- CSS ----------
const decl = (obj, prefix = '') =>
  Object.entries(obj).map(([k, v]) => `  --mu-${prefix}${k}: ${v};`).join('\n');

// A damped spring (mass 1) sampled as a CSS linear() curve over its settle time.
function springCurve(k, c, duration, n = 48) {
  const w0 = Math.sqrt(k), z = c / (2 * Math.sqrt(k));
  const displacement = t => {
    if (Math.abs(z - 1) < 1e-7) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    if (z > 1) {
      const root = Math.sqrt(z * z - 1);
      const r1 = -w0 * (z - root), r2 = -w0 * (z + root);
      return 1 + (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r1 - r2);
    }
    const wd = w0 * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
  };
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * duration;
    const x = i === n ? 1 : displacement(t);
    pts.push(+x.toFixed(4));
  }
  return `linear(${pts.join(', ')})`;
}
const springs = Object.entries(T.springs)
  .map(([k, s]) => [
    `  /* ${k}: k=${s.stiffness} c=${s.damping} ζ=${s.zeta} · ${s.use} */`,
    `  --mu-spring-${k}: ${s.css ?? springCurve(s.stiffness, s.damping, s.duration)};`,
    `  --mu-spring-${k}-d: ${s.duration}s;`,
    `  --mu-spring-${k}-half: ${s.half};`,
    `  --mu-spring-${k}-near: ${s.near};`,
  ].join('\n'))
  .join('\n') + '\n' +
  // A slider has physical hard stops: derive its curve from the authored part spring,
  // clipping sample progress only. The generic spring and its timing remain unchanged.
  `  --mu-spring-part-clamped: ${(T.springs.part.css ?? springCurve(T.springs.part.stiffness, T.springs.part.damping, T.springs.part.duration)).replace(/-?\d*\.?\d+/g, value => String(Math.max(0, Math.min(1, Number(value)))))};`;
// Reduce Motion, per spring class (foundations.reduced-motion). Components multiply enter and
// exit offsets by --mu-travel-<class>, and ride --mu-spring-<class>-d; both resolve here, from
// the media query or from data-mu-motion="reduce" on any ancestor.
const travel = Object.keys(T.springs).map((k) => `  --mu-travel-${k}: 1;`).join('\n');
const reducedDecls = Object.entries(T.springs)
  .map(([k, s]) => [
    s.reduced !== 'unchanged' ? `  --mu-travel-${k}: 0;` : null,
    s.reduced === 'instant' ? `  --mu-spring-${k}-d: 0s;` : null,
  ].filter(Boolean).join('\n'))
  .filter(Boolean)
  .join('\n');
const reducedMotion = `/* Reduce Motion: ${Object.entries(T.springs).map(([k, s]) => `${k} ${s.reduced}`).join(', ')}. */
@media (prefers-reduced-motion: reduce) {
  :root {
${reducedDecls.replace(/^/gm, '  ')}
  }
}
[data-mu-motion="reduce"] {
${reducedDecls}
}`;

const caps = Object.entries(T.caps).map(([k, c]) => decl(c, `${k}-`)).join('\n');
const motion = Object.entries(T.motion)
  .filter(([k]) => !k.startsWith('$'))
  .map(([k, v]) => `  --mu-motion-${k}: ${v.value}; /* ${v.use} */`)
  .join('\n');
// Lamp gesture timing as variables (status.gestures), so the motion and power switches can reach it.
const lampTimes = Object.entries(T.status.gestures).filter(([k]) => !k.startsWith('$') && k !== 'dim' && T.status.gestures[k].ms > 0)
  .map(([k, g]) => `  --mu-led-${k}-d: ${g.ms}ms;\n  --mu-led-${k}-ease: ${g.ease ?? 'linear'};`).join('\n');
const swap = Object.entries(T.swap).filter(([k]) => !k.startsWith('$')).map(([k, v]) => `  --mu-swap-${k}: ${v};`).join('\n');

// ---------- foundations ----------
const F = T.foundations;
const LAYOUT = F.layout;
const TARGET = F.target;
if (!Number.isFinite(TARGET?.min) || TARGET.min <= 0) throw new Error('foundations.target.min must be a positive finite size');
const WAITING = F.waiting;
for (const [name, duration] of Object.entries(WAITING)) {
  if (!Number.isFinite(duration) || duration < 0) throw new Error(`foundations.waiting.${name} must be a non-negative finite duration`);
}
if (!Number.isFinite(LAYOUT['column-min']) || LAYOUT['column-min'] <= 0) {
  throw new Error('foundations.layout.column-min must be a positive finite width');
}
for (const [name, step] of Object.entries(LAYOUT.gap)) {
  if (!F.space.includes(step)) throw new Error(`foundations.layout.gap.${name}: ${step} is not in foundations.space`);
}
const FAMILY = { sans: 'var(--mu-sans)', mono: 'var(--mu-mono)', pixel: 'var(--mu-pixel)' };
const foundationVars = [
  ...Object.entries(WAITING).map(([k, v]) => `  --mu-waiting-${k}: ${v}ms;`),
  ...Object.entries(F.radius).map(([k, v]) => `  --mu-radius-${k}: ${v}px;`),
  ...F.space.map((v) => `  --mu-space-${v}: ${v}px;`),
  ...Object.entries(LAYOUT.gap).map(([k, v]) => `  --mu-layout-gap-${k}: var(--mu-space-${v});`),
  `  --mu-layout-column-min: ${LAYOUT['column-min']}px;`,
  `  --mu-target-min: ${TARGET.min}px;`,
  `  --mu-nest: ${F.nest}px;`,
  ...Object.entries(F.ring).map(([k, v]) => `  --mu-${k}: ${v}px;`),
].join('\n');

// A type role as declarations; font-stretch comes after the shorthand, which resets it.
function typeDecls(role, scale = F.type) {
  const r = scale[role];
  const out = [
    `font: ${r.weight} ${r.size}px/${r.line}px ${FAMILY[r.family]}`,
    `letter-spacing: ${r.tracking}`,
  ];
  if (r.family === 'mono') out.push(`font-stretch: var(--mu-${r.stretch === 'code' ? 'mono-code-stretch' : 'mono-stretch'})`);
  if (r.uppercase) out.push('text-transform: uppercase');
  if (r.tabular) out.push('font-variant-numeric: tabular-nums');
  return out;
}
// Feelings tints: the glyph takes the family's stroke color; its duotone body follows through
// currentColor. Increase Contrast and [data-mu-untinted] return the glyph to the surrounding ink.
const tintSel = TINTS.map((t) => `.mu-tint-${t}`).join(', ');
const tintClasses = `/* Feelings tints (foundations.tint): the stroke carries the feeling. Glyphs only, never words. */
${TINTS.map((t) => `.mu-tint-${t} { color: var(--mu-tint-${t}); } /* ${TINT[t].kind} */`).join('\n')}
/* A tinted glyph is stroke only: its vessel (.v, the feelings circle) is not filled. */
:is(${tintSel}) .v:is(.d, .f) { fill-opacity: 0; }
[data-mu-untinted] :is(${tintSel}),
[data-mu-untinted]:is(${tintSel}) { color: inherit; }
@media (prefers-contrast: more) {
  ${tintSel} { color: inherit; }
}`;

// ---------- frost (tokens.json frost) ----------
// A value that names a colorway key reads that key (so it follows the colorway where it is used);
// anything else is a literal, the same in both colorways, emitted once on :root.
const FR = T.frost;
const FROSTS = Object.keys(FR.recipes);
const isCw = (v) => Object.prototype.hasOwnProperty.call(T.colorways.bone, v);
const frostRef = (r, part) => (isCw(FR.recipes[r][part]) ? `var(--mu-${FR.recipes[r][part]})` : `var(--mu-frost-${r}-${part})`);
const frostVars = [
  `  --mu-backdrop-blur: ${FR.backdrop.blur}px;`,
  `  --mu-backdrop-saturate: ${FR.backdrop.saturate};`,
  `  --mu-backdrop: blur(${FR.backdrop.blur}px) saturate(${FR.backdrop.saturate});`,
  ...FROSTS.flatMap((r) => ['fill', 'opaque', 'shadow'].filter((part) => !isCw(FR.recipes[r][part])).map((part) => `  --mu-frost-${r}-${part}: ${FR.recipes[r][part]};`)),
].join('\n');
const frostDecls = (r) => [
  `background: ${frostRef(r, 'fill')}`,
  `box-shadow: ${frostRef(r, 'shadow')}`,
  `-webkit-backdrop-filter: var(--mu-backdrop)`,
  `backdrop-filter: var(--mu-backdrop)`,
];
const opaqueDecls = (r) => [`background: ${frostRef(r, 'opaque')}`, '-webkit-backdrop-filter: none', 'backdrop-filter: none'];
// A recipe with a fixed finish (graphite chrome) takes that finish's contrast edge in either colorway.
const edgeColor = (r) => (FR.recipes[r].finish ? T.colorways[FR.recipes[r].finish]['contrast-edge'] : 'var(--mu-contrast-edge)');
const edgeDecl = (r) => `box-shadow: inset 0 0 0 1px ${edgeColor(r)}, ${frostRef(r, 'shadow')}`;
const frostClasses = `/* Frost (tokens.json frost): ${FR.$use.split('.')[0]}. */
${FROSTS.map((r) => `.mu-frost-${r} { ${frostDecls(r).join('; ')}; } /* ${FR.recipes[r].use} */`).join('\n')}
@media (prefers-reduced-transparency: reduce), (prefers-reduced-data: reduce) {
${FROSTS.map((r) => `  .mu-frost-${r} { ${opaqueDecls(r).join('; ')}; }`).join('\n')}
}
${FROSTS.map((r) => `:is([data-mu-transparency="reduce"], [data-mu-power="low"]) .mu-frost-${r}, .mu-frost-${r}:is([data-mu-transparency="reduce"], [data-mu-power="low"]) { ${opaqueDecls(r).join('; ')}; }`).join('\n')}
@media (prefers-contrast: more) {
${FROSTS.map((r) => `  .mu-frost-${r} { ${edgeDecl(r)}; }`).join('\n')}
}`;

// ---------- presence (tokens.json presence): object sheet selection and hover presence ----------
const PR = T.presence;
const PR_KEYS = Object.keys(PR).filter((k) => !k.startsWith('$') && k !== 'ring-dark');
const UNITLESS = new Set(['enter-scale', 'readout-writing', 'corner-glow']);
const prValue = (k, v) => (typeof v === 'number' ? (k.endsWith('-ms') ? `${v}ms` : UNITLESS.has(k) ? `${v}` : `${v}px`) : v);
const presenceVars = PR_KEYS.map((k) => `  --mu-presence-${k}: ${prValue(k, PR[k])};`).join('\n');
// ---------- cue (tokens.json cue): recognition cues on the text ----------
const CU = T.cue;
const CU_KEYS = Object.keys(CU).filter((k) => !k.startsWith('$'));
const CU_UNITLESS = new Set(['doing-opacity']);
const cueVars = CU_KEYS.map((k) => {
  const v = CU[k];
  return `  --mu-cue-${k}: ${typeof v === 'number' ? (k.endsWith('-ms') ? `${v}ms` : CU_UNITLESS.has(k) ? v : `${v}px`) : v};`;
}).join('\n');

// Type roles as custom properties too, for places a class cannot reach (::before, ::after):
// font: var(--mu-type-label); letter-spacing: var(--mu-type-label-tracking).
// ---------- suggestion (tokens.json suggestion) ----------
const SG = T.suggestion;
const SG_KEYS = Object.keys(SG).filter((k) => !k.startsWith('$'));
const SG_UNITLESS = new Set(['rest-opacity', 'enter-scale']);
const suggestionVars = SG_KEYS.map((k) => `  --mu-suggestion-${k}: ${typeof SG[k] === 'number' ? (SG_UNITLESS.has(k) ? SG[k] : `${SG[k]}px`) : SG[k]};`).join('\n');

// ---------- engraving (tokens.json engraving) ----------
const EG = T.engraving;
const EG_KEYS = Object.keys(EG).filter((k) => !k.startsWith('$'));
const engravingVars = EG_KEYS.map((k) => `  --mu-engraving-${k}: ${k.endsWith('-ms') ? `${EG[k]}ms` : `${EG[k]}px`};`).join('\n');

// ---------- provenance (tokens.json provenance) ----------
const PV = T.provenance;
const PV_KEYS = Object.keys(PV).filter((k) => !k.startsWith('$'));
const provenanceVars = PV_KEYS.map((k) => `  --mu-provenance-${k}: ${typeof PV[k] === 'number' ? (k.endsWith('-ms') ? `${PV[k]}ms` : `${PV[k]}px`) : PV[k]};`).join('\n');

// ---------- region (tokens.json region) ----------
const RG = T.region;
const RG_KEYS = Object.keys(RG).filter((k) => !k.startsWith('$'));
const regionVars = RG_KEYS.map((k) => `  --mu-region-${k}: ${typeof RG[k] === 'number' ? (k === 'dim' ? RG[k] : `${RG[k]}px`) : RG[k]};`).join('\n');

// ---------- spatial field (tokens.json spatial-field) ----------
const SF = T['spatial-field'];
const SF_KEYS = Object.keys(SF).filter((k) => !k.startsWith('$'));
const SF_UNITLESS = new Set(['base-opacity', 'carry-opacity', 'target-opacity']);
const spatialFieldVars = SF_KEYS.map((k) => `  --mu-spatial-field-${k}: ${SF_UNITLESS.has(k) ? SF[k] : `${SF[k]}${k.endsWith('-ms') ? 'ms' : 'px'}`};`).join('\n');

// ---------- switcher (tokens.json switcher) ----------
const SE = T.switcher;
const SE_KEYS = Object.keys(SE).filter((k) => !k.startsWith('$'));
const switcherVars = SE_KEYS.map((k) => `  --mu-switcher-${k}: ${SE[k]}px;`).join('\n');

// ---------- lens bar (tokens.json lensbar) ----------
const LB = T.lensbar;
const LB_KEYS = Object.keys(LB).filter((k) => !k.startsWith('$'));
const lensbarVars = LB_KEYS.map((k) => `  --mu-lensbar-${k}: ${k === 'enter-scale' ? LB[k] : `${LB[k]}px`};`).join('\n');

// ---------- scrubber (tokens.json scrubber) ----------
const SC = T.scrubber;
const SC_KEYS = Object.keys(SC).filter((k) => !k.startsWith('$'));
const SC_UNITLESS = new Set(['fill-opacity', 'snap', 'step-ms', 'large-step-ms']);
const scrubberVars = SC_KEYS.map((k) => `  --mu-scrubber-${k}: ${typeof SC[k] === 'number' ? (SC_UNITLESS.has(k) ? SC[k] : `${SC[k]}px`) : SC[k]};`).join('\n');

// ---------- past banner (tokens.json pastbanner) ----------
const PB = T.pastbanner;
const PB_KEYS = Object.keys(PB).filter((k) => !k.startsWith('$'));
const pastbannerVars = PB_KEYS.map((k) => `  --mu-pastbanner-${k}: ${typeof PB[k] === 'number' ? `${PB[k]}px` : PB[k]};`).join('\n');

// ---------- settings (tokens.json settings) ----------
const SETTINGS = T.settings;
const SETTINGS_KEYS = Object.keys(SETTINGS).filter((k) => !k.startsWith('$'));
const settingsVars = SETTINGS_KEYS.map((k) => `  --mu-settings-${k}: ${typeof SETTINGS[k] === 'number' ? `${SETTINGS[k]}px` : SETTINGS[k]};`).join('\n');

// ---------- tool strip (tokens.json toolstrip) ----------
const TS = T.toolstrip;
const TS_KEYS = Object.keys(TS).filter((k) => !k.startsWith('$'));
const toolstripVars = TS_KEYS.map((k) => `  --mu-toolstrip-${k}: ${typeof TS[k] === 'number' ? `${TS[k]}px` : TS[k]};`).join('\n');

// ---------- kbd (tokens.json kbd) ----------
const KB = T.kbd;
const KB_KEYS = Object.keys(KB).filter((k) => !k.startsWith('$'));
const kbdVars = KB_KEYS.map((k) => `  --mu-kbd-${k}: ${typeof KB[k] === 'number' ? `${KB[k]}px` : KB[k]};`).join('\n');

// ---------- status (tokens.json status): LEDs and the status badge ----------
const ST = T.status;
const ST_KEYS = Object.keys(ST).filter((k) => !k.startsWith('$') && k !== 'gestures');
const statusVars = ST_KEYS.map((k) => `  --mu-status-${k}: ${typeof ST[k] === 'number' ? `${ST[k]}px` : ST[k]};`).join('\n');

// ---------- toast (tokens.json toast) ----------
const TT = T.toast;
const TT_KEYS = Object.keys(TT).filter((k) => !k.startsWith('$'));
const toastVars = TT_KEYS.map((k) => `  --mu-toast-${k}: ${typeof TT[k] === 'number' ? (k.endsWith('-ms') ? `${TT[k]}ms` : k === 'enter-scale' ? TT[k] : `${TT[k]}px`) : TT[k]};`).join('\n');

// ---------- toolbar (tokens.json toolbar) ----------
const TB = T.toolbar;
const TB_KEYS = Object.keys(TB).filter((k) => !k.startsWith('$'));
const toolbarVars = TB_KEYS.map((k) => `  --mu-toolbar-${k}: ${typeof TB[k] === 'number' ? (k.endsWith('-ms') ? `${TB[k]}ms` : `${TB[k]}px`) : TB[k]};`).join('\n');

// ---------- button (tokens.json button) ----------
const BT = T.button;
const BT_KEYS = Object.keys(BT).filter((k) => !k.startsWith("$"));
const buttonVars = BT_KEYS.map((k) => `  --mu-button-${k}: ${k.endsWith("-ms") ? `${BT[k]}ms` : k === "disabled" ? BT[k] : `${BT[k]}px`};`).join("\n");

// ---------- tooltip (tokens.json tooltip) ----------
const TP = T.tooltip;
const TP_KEYS = Object.keys(TP).filter((k) => !k.startsWith("$"));
const tooltipVars = TP_KEYS.map((k) => `  --mu-tooltip-${k}: ${typeof TP[k] === "number" ? (k.endsWith("-ms") ? `${TP[k]}ms` : `${TP[k]}px`) : TP[k]};`).join("\n");

// ---------- menu (tokens.json menu) ----------
const MN = T.menu;
const MN_KEYS = Object.keys(MN).filter((k) => !k.startsWith("$"));
const menuVars = MN_KEYS.map((k) => `  --mu-menu-${k}: ${MN[k]}px;`).join("\n");

// ---------- palette (tokens.json palette): the command palette ----------
const PL = T.palette;
const PL_KEYS = Object.keys(PL).filter((k) => !k.startsWith("$"));
const PL_RAW = new Set(["top", "list-max", "mark-weight", "enter-scale", "z"]); // z is a layer, not a length
const paletteVars = PL_KEYS.map((k) => `  --mu-palette-${k}: ${typeof PL[k] === "number" ? (PL_RAW.has(k) ? PL[k] : `${PL[k]}px`) : PL[k]};`).join("\n");

const typeVars = Object.entries(F.type).map(([role, r]) => [
  `  --mu-type-${role}: ${r.weight} ${r.size}px/${r.line}px ${FAMILY[r.family]};`,
  `  --mu-type-${role}-tracking: ${r.tracking};`,
  `  --mu-type-${role}-line: ${r.line}px;`,
].join('\n')).join('\n');

const typeClasses = Object.keys(F.type)
  .map((role) => `.mu-type-${role} { ${typeDecls(role).join('; ')}; }`)
  .join('\n');

const css = `/* Generated by scripts/build-tokens.mjs from tokens/tokens.json. Do not edit. */
/* Materials: the approved Soft Hardware object sheet (Rev B). Foundations: FOUNDATIONS.md. */
:root {
${decl(T.shared)}
${springs}
${caps}
${motion}
${lampTimes}
${swap}
${foundationVars}
${frostVars}
${presenceVars}
${cueVars}
${suggestionVars}
${engravingVars}
${provenanceVars}
${regionVars}
${spatialFieldVars}
${switcherVars}
${lensbarVars}
${scrubberVars}
${pastbannerVars}
${toolstripVars}
${settingsVars}
${kbdVars}
${statusVars}
${toastVars}
${toolbarVars}
${buttonVars}
${tooltipVars}
${menuVars}
${paletteVars}
${typeVars}
${travel}
}

${reducedMotion}

/* Type roles: the only sizes, weights and trackings components use. */
${typeClasses}

:root,
[data-mu-colorway="bone"] {
  color-scheme: light;
${decl(CW.bone)}
}

[data-mu-colorway="graphite"] {
  color-scheme: dark;
${decl(CW.graphite)}
  --mu-presence-ring: ${PR['ring-dark']};
}

@media (prefers-color-scheme: dark) {
  :root:not([data-mu-colorway="bone"]) {
    color-scheme: dark;
${decl(CW.graphite).replace(/^/gm, '  ')}
    --mu-presence-ring: ${PR['ring-dark']};
  }
}

${tintClasses}

${frostClasses}

/* Object recipes (tokens.json recipes): every layer of each object's look, from the reference design. */
:root {
${RECIPES.css.root}
}
/* Layers in an object's own colour resolve where --mu-self is set (data-mu-self on the object). */
[data-mu-self] {
${RECIPES.css.self}
}
:root,
[data-mu-colorway="bone"] {
${RECIPES.css.bone}
}
[data-mu-colorway="graphite"] {
${RECIPES.css.graphite}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-mu-colorway="bone"]) {
${RECIPES.css.graphite.replace(/\/\* mu-recipe:[^*]+\*\/ /g, '').replace(/^/gm, '  ')}
  }
}
/* Per-colorway layers in an object's own colour resolve on the object too. */
:root [data-mu-self],
[data-mu-colorway="bone"] [data-mu-self],
[data-mu-self][data-mu-colorway="bone"] {
${RECIPES.css.selfBone}
}
[data-mu-colorway="graphite"] [data-mu-self],
[data-mu-self][data-mu-colorway="graphite"] {
${RECIPES.css.selfGraphite}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-mu-colorway="bone"]) [data-mu-self] {
${RECIPES.css.selfGraphite.replace(/^/gm, '  ')}
  }
}
`;
// A value kept on the page can only read other values the page has. One that leans on a variable set further down
// (inside a component) is thrown away whole by the browser, without a word: the toast lost its motion that way.
// The object's own colour is the exception: those recipes are written again on the element that sets it.
{
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, ''), known = new Set([...plain.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])), lost = [];
  for (const [, name, value] of plain.matchAll(/(--[\w-]+)\s*:\s*([^;{}]*);/g)) for (const [, read] of value.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)) if (!known.has(read) && read !== '--mu-self') lost.push(`${name} reads ${read}`);
  if (lost.length) throw new Error(`tokens.css: nothing on the page sets these, so the browser drops the whole value:\n  ${lost.join('\n  ')}`);
}
emit('packages/metalui/src/components/tokens.css', css);

// ---------- Tailwind v4 theme ----------
// Spacing is 1px per unit, so the utility number is the token value: h-32, gap-12, p-6.
// Colors and materials reference the --mu-* variables, so they follow the colorway.
const inks = ['ink', 'ink2', 'ink3', 'engrave', 'icon', 'danger'];
const surfaces = ['s-hi', 's', 's-lo', 'rule', 'stage-bar'];
const synKeys = Object.keys(T.colorways.bone).filter((k) => k.startsWith('syn-'));
const ED = T.editorial;
// The layout groups (presence, suggestion, engraving, …) as theme values: a px value is spacing
// (h-presence-readout-height), a colour is a colour, a duration or an opacity a utility. A name a recipe
// already gives is left to the recipe.
const GROUPS = ['presence', 'cue', 'suggestion', 'engraving', 'provenance', 'region', 'lensbar', 'scrubber', 'pastbanner', 'toolstrip', 'settings', 'palette', 'toast', 'toolbar', 'menu', 'kbd', 'status', 'switcher', 'button', 'tooltip'];
const recipeNames = new Set([...RECIPES.theme.vars.matchAll(/--([\w-]+):/g)].map((m) => m[1]));
const groupVars = [];
const groupUtils = [];
const seen = new Set();
for (const m of css.matchAll(new RegExp(String.raw`^\s+--mu-((?:${GROUPS.join('|')})-[\w-]+): ([^;]+);`, 'gm'))) {
  const [, n, v] = m;
  if (seen.has(n)) continue;
  seen.add(n);
  if (/^-?[\d.]+px$/.test(v) && !recipeNames.has(`spacing-${n}`)) groupVars.push(`  --spacing-${n}: var(--mu-${n});`);
  if (/^-?[\d.]+px$/.test(v) && n.includes('radius') && !recipeNames.has(`radius-${n}`)) groupVars.push(`  --radius-${n}: var(--mu-${n});`);
  else if (/^(#|rgba?\()/.test(v) && !recipeNames.has(`color-${n}`)) groupVars.push(`  --color-${n}: var(--mu-${n});`);
  else if (/^[\d.]+ms$/.test(v)) groupUtils.push(`@utility duration-${n} {\n  --tw-duration: var(--mu-${n});\n  transition-duration: var(--mu-${n});\n}`);
  else if (/^0$|^0?\.\d+$|^1$/.test(v)) groupUtils.push(`@utility opacity-${n} {\n  opacity: var(--mu-${n});\n}`);
}
// A group's $utilities: raw declarations a block needs that no theme value spells (a multi-property
// transition), emitted verbatim.
for (const g of [...GROUPS, 'motion', 'swap']) for (const [k, v] of Object.entries(T[g]?.$utilities ?? {})) groupUtils.push(`@utility ${k} {\n  ${v}\n}`); // group $utilities
const GROUP_THEME = `@theme inline {\n${groupVars.join('\n')}\n}\n${groupUtils.join('\n')}`;
// Motions as data (tokens.json animations): a block's entrance, written against the spring and travel
// variables, as @keyframes and an animate-<name> utility.
const ANIMATIONS = Object.entries(T.animations ?? {}).filter(([k]) => !k.startsWith('$'))
  .map(([k, a]) => `@keyframes mu-${k} {\n  ${a.keyframes}\n}\n@utility animate-${k} {\n  animation: mu-${k} ${a.animation};\n}`).join('\n');
// Lamp gestures (status.gestures): one keyframe track per gesture on the lit lamp's glow.
const GESTURES = Object.entries(T.status.gestures).filter(([k]) => !k.startsWith('$') && k !== 'dim' && T.status.gestures[k].ms > 0);
const DIM = T.status.gestures.dim;
const lampLevel = (l) => +(DIM.brightness + (1 - DIM.brightness) * l).toFixed(3);
const LAMP_GESTURES = GESTURES.map(([k, g]) => `@keyframes mu-led-${k} {\n${g.keys.map(([t, l]) => `  ${+(t * 100).toFixed(2)}% { opacity: ${lampLevel(l)}; }`).join('\n')}\n}\n@utility animate-led-${k} {\n  animation: mu-led-${k} var(--mu-led-${k}-d) var(--mu-led-${k}-ease) ${g.loop ? 'infinite' : 'both'};\n}`).join('\n');
const springDurations = Object.keys(T.springs).map((k) => `@utility duration-${k} {\n  --tw-duration: var(--mu-spring-${k}-d);\n  transition-duration: var(--mu-spring-${k}-d);\n}`).join('\n');
const theme = `/* Generated by scripts/build-tokens.mjs from tokens/tokens.json. Do not edit. */
/* Tailwind v4 theme for Soft Hardware. Import after "tailwindcss" and ./tokens.css. It adds names of its own
   and never redefines one the host app already has (--spacing, --font-sans, --font-mono), so importing it
   leaves the host's layout and fonts alone. check-host-safe enforces that. */
@theme {
  --font-pixel: ${T.shared.pixel};
${Object.entries(F.radius).map(([k, v]) => `  --radius-${k}: ${v}px;`).join('\n')}
}

@theme inline {
  --radius-round: var(--mu-round);
  --spacing-press: var(--mu-motion-press);
${F.space.map((v) => `  --spacing-mu-space-${v}: var(--mu-space-${v});`).join('\n')}
${Object.keys(LAYOUT.gap).map((k) => `  --spacing-mu-${k}: var(--mu-layout-gap-${k});`).join('\n')}
${inks.map((k) => `  --color-${k}: var(--mu-${k});`).join('\n')}
${surfaces.map((k) => `  --color-${k}: var(--mu-${k});`).join('\n')}
${synKeys.map((k) => `  --color-${k}: var(--mu-${k});`).join('\n')}
  --color-page: var(--mu-page);
  --color-page-dark: var(--mu-page-dark);
  --color-green: var(--mu-green);
  --color-green-deep: var(--mu-green-deep);
  --color-red: var(--mu-red);
  --color-success: var(--mu-success);
  --color-warning: var(--mu-warning);
  --color-photon: var(--mu-photon);
${TINTS.map((t) => `  --color-tint-${t}: var(--mu-tint-${t});`).join('\n')}
  --shadow-raise: var(--mu-raise);
  --shadow-raise-sm: var(--mu-raise-sm);
  --shadow-cap: var(--mu-btn-sh);
  --shadow-well: var(--mu-well);
  --shadow-stage: var(--mu-stage-sh);
  --container-measure: ${ED.measure}px;
  --container-stage: ${ED.stage}px;
${Object.keys(T.springs).map((k) => `  --ease-${k}: var(--mu-spring-${k});`).join('\n')}
}

/* Type roles */
${Object.keys(F.type).map((role) => `@utility type-${role} {\n  ${typeDecls(role).join(';\n  ')};\n}`).join('\n')}

/* Editorial roles (tokens.json editorial): the documentation site's reading scale. Components never use these. */
${Object.keys(ED.type).map((role) => `@utility type-doc-${role} {\n  ${typeDecls(role, ED.type).join(';\n  ')};\n}`).join('\n')}

/* Layout rules arrange content only. Gaps remain separate single-property utilities so callers
   can override them without depending on HTML class order. Intrinsic grids fit their parent,
   including a parent narrower than one track; DOM order remains the reading/focus order. */
@utility mu-stack {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: var(--mu-layout-gap-related);
}
@utility mu-cluster {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  min-width: 0;
  gap: var(--mu-layout-gap-related);
}
@utility mu-auto-grid {
  display: grid;
  min-width: 0;
  gap: var(--mu-layout-gap-group);
  grid-template-columns: repeat(auto-fit, minmax(min(var(--mu-layout-column-min), 100%), 1fr));
}

/* Materials: a fill and its shadow stack, as one utility (FOUNDATIONS §8). */
@utility material-raised {
  background: linear-gradient(180deg, var(--mu-s-hi), var(--mu-s) 55%, var(--mu-s-lo));
  box-shadow: var(--mu-raise);
}
@utility material-cap {
  background: var(--mu-btn-bg);
  box-shadow: var(--mu-btn-sh);
}
@utility material-well {
  background: linear-gradient(var(--mu-well-top), var(--mu-well-bot));
  box-shadow: var(--mu-well);
}
/* A dot display (recipe dot-display): the SVG draws whole cells in grid units; this mask cuts each
   cell down to its square dot, centred on the pitch, so the geometry lives in the recipe alone. */
@utility dot-display {
  --dot-pitch: var(--mu-r-dot-display-self-pitch);
  --dot-size: var(--mu-r-dot-display-self-dot);
  --dot-in: calc((var(--dot-pitch) - var(--dot-size)) / 2);
  --dot-out: calc(var(--dot-in) + var(--dot-size));
  display: block;
  shape-rendering: crispEdges;
  mask-image: linear-gradient(90deg, transparent var(--dot-in), black var(--dot-in) var(--dot-out), transparent var(--dot-out)),
    linear-gradient(transparent var(--dot-in), black var(--dot-in) var(--dot-out), transparent var(--dot-out));
  mask-size: var(--dot-pitch) var(--dot-pitch);
  mask-composite: intersect;
}
/* The mini size: a glyph in a row of text (an hour's weather). */
@utility dot-display-mini {
  --dot-pitch: var(--mu-r-dot-display-mini-pitch);
  --dot-size: var(--mu-r-dot-display-mini-dot);
}
@utility material-pressed {
  background: var(--mu-pressed-bg);
  box-shadow: var(--mu-pressed-sh);
}
@utility material-thumb {
  background: linear-gradient(var(--mu-thumb-hi), var(--mu-thumb-lo));
  box-shadow: var(--mu-raise-sm);
}
/* A stage: a light object that holds a specimen, with a hairline edge and a soft contact shadow. */
@utility material-stage {
  background: linear-gradient(var(--mu-s-hi), var(--mu-s));
  box-shadow: var(--mu-stage-sh);
}
/* Frost: the same recipes as .mu-frost-*, with their Reduce Transparency and Increase Contrast twins. */
${FROSTS.map((r) => `@utility material-frost-${r} {
  ${frostDecls(r).join(';\n  ')};
  @media (prefers-reduced-transparency: reduce), (prefers-reduced-data: reduce) {
    ${opaqueDecls(r).join(';\n    ')};
  }
  :is([data-mu-transparency="reduce"], [data-mu-power="low"]) &, &:is([data-mu-transparency="reduce"], [data-mu-power="low"]) {
    ${opaqueDecls(r).join(';\n    ')};
  }
  @media (prefers-contrast: more) {
    ${edgeDecl(r)};
  }
}`).join('\n')}
/* The floating level (E2) is the frosted plate. */
@utility material-float {
  @apply material-frost-plate;
}
@utility engraved {
  color: var(--mu-engrave);
  text-shadow: var(--mu-lip-shadow);
}
@utility tap-highlight-none {
  -webkit-tap-highlight-color: transparent;
}
/* Reduce Transparency (the system setting, or data-mu-transparency="reduce" on an ancestor): frosted
   surfaces turn opaque and lose their backdrop. Low power (prefers-reduced-data, or data-mu-power="low"
   set from Save-Data or a low battery) does the same: a blur is re-rendered every frame anything moves under it. */
@custom-variant reduce-transparency {
  @media (prefers-reduced-transparency: reduce), (prefers-reduced-data: reduce) {
    @slot;
  }
  :is([data-mu-transparency="reduce"], [data-mu-power="low"]) & {
    @slot;
  }
}
/* Hover where a fine pointer can hover (docs/CSS_HABITS.md). Tailwind's hover: checks (hover: hover) only;
   a tap on a touch screen still leaves :hover stuck on. Named, so a host's own hover: is untouched. */
@custom-variant pointer-hover {
  @media (hover: hover) and (pointer: fine) {
    &:hover {
      @slot;
    }
  }
}
/* Reduce Motion (the system setting, or data-mu-motion="reduce" on an ancestor). */
@custom-variant reduced-motion {
  @media (prefers-reduced-motion: reduce) {
    @slot;
  }
  [data-mu-motion="reduce"] & {
    @slot;
  }
}
@utility opaque-frost {
  background: var(--mu-frost-opaque);
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
}
@utility opaque-frost-graphite {
  background: var(--mu-frost-graphite-opaque);
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
}
/* An empty label shows its placeholder (data-placeholder), as an input shows its own. */
@utility label-placeholder {
  &:empty::before {
    content: attr(data-placeholder);
    color: var(--mu-r-label-placeholder-color);
    font-weight: var(--mu-r-label-placeholder-weight);
  }
  &::placeholder {
    color: var(--mu-r-label-placeholder-color);
    font-weight: var(--mu-r-label-placeholder-weight);
    opacity: 1;
  }
}
/* The focus ring (foundations): the focus ink at its width, off the edge, flush on it, or inside it where words or
   another control begin right at the edge. */
@utility focus-ring {
  outline: var(--mu-focus-width) solid var(--mu-focus);
  outline-offset: var(--mu-focus-offset);
}
@utility focus-ring-flush {
  outline: var(--mu-focus-width) solid var(--mu-focus);
  outline-offset: var(--mu-zero);
}
@utility focus-ring-inside {
  outline: var(--mu-focus-width) solid var(--mu-focus);
  outline-offset: calc(var(--mu-focus-width) * -1);
}
/* A text entry on a touch screen is at least 16px: Safari zooms the page into a smaller one on focus and
   leaves it zoomed (docs/CSS_HABITS.md). The doubled class outranks the entry's own type role. */
@utility text-entry {
  @media (pointer: coarse) {
    && {
      font-size: max(16px, 1em);
    }
  }
}
/* A focus shown as a fill (a row, a strip key) still carries a ring: transparent, inside the edge, so it
   is unseen until forced colors paints it in the system's highlight, where fills and shadows are dropped. */
@utility focus-ring-forced {
  outline: var(--mu-focus-width) solid transparent;
  outline-offset: calc(var(--mu-focus-width) * -1);
}
@utility row-list-focus {
  @apply recipe-row-list-hover focus-ring-forced;
}
@utility row-panel-focus {
  @apply recipe-row-panel-hover focus-ring-forced;
}
@utility row-option-focus {
  @apply recipe-row-option-on focus-ring-forced;
}
@utility button-strip-focus {
  @apply recipe-button-strip-focus focus-ring-forced;
}
/* The invalid ring (foundations): a hairline in the invalid ink inside the control's edge, drawn on its
   own layer so it never replaces the control's shadow stack, and never the focus ring's job. */
@utility invalid-ring {
  &::before { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; box-shadow: inset 0 0 0 var(--mu-invalid-width) var(--mu-invalid); }
}

/* Recipes (tokens.json recipes) as theme values and utilities. Sizes are spacing (h-button-height,
   px-button-pad), inks are colors (text-button-link-ink), each part's type is type-<object>[-<part>],
   durations duration-<object>-<part>-<key>, and each layered look (fills and shadow stacks, per state)
   is recipe-<object>[-<part>][-<state>]. They read the --mu-r-* variables, so they follow the colorway. */
@theme inline {
${RECIPES.theme.vars}
}
${RECIPES.theme.utilities}
${RECIPES.theme.keyframes}

/* The layout groups as theme values, and each spring's duration (duration-settle, …). */
${GROUP_THEME}
${springDurations}

/* Motions (tokens.json animations): each block's entrance. */
${ANIMATIONS}

/* Lamp gestures (status.gestures): how an LED behaves over time. */
${LAMP_GESTURES}
`;
emit('packages/metalui/src/components/theme.css', theme);

// Standalone CSS consumers get the public base layout/gap/padding contract, even when no
// library component happens to use a class. Source consumers compile variants themselves.
const layoutCandidates = [
  'mu-stack', 'mu-cluster', 'mu-auto-grid',
  ...Object.keys(LAYOUT.gap).map((k) => `gap-mu-${k}`),
  ...F.space.flatMap((v) => ['gap', 'p', 'px', 'py'].map((p) => `${p}-mu-space-${v}`)),
];
emit('packages/metalui/styles.layout.generated.css', `/* Generated by scripts/build-tokens.mjs from tokens/tokens.json. Do not edit. */\n@source inline("${layoutCandidates.join(' ')}");\n`);

// ---------- springs for JS-driven motion (morph glyphs) ----------
emit('packages/metalui/src/motion/springs.generated.ts', `// Generated by scripts/build-tokens.mjs from tokens/tokens.json. Do not edit.
// The mass-class springs for motion driven from JS (mass 1). CSS uses the sampled curves.
export const SPRINGS = {
${Object.entries(T.springs).map(([k, s]) => `  ${k}: { stiffness: ${s.stiffness}, damping: ${s.damping}, duration: ${s.duration} },`).join('\n')}
} as const;
export type SpringName = keyof typeof SPRINGS;
`);

// Shared tag identity: NFC Unicode scalars, UInt32 wraparound on both platforms.
const cuePalette = CU['$identity-palette'];
emit('packages/metalui/src/components/enum-cue/gesture.generated.ts', `// Generated from tokens/tokens.json. Do not edit.
export const ENUM_CUE_STOP = ${F.space.find(value => value === 24)};
`);
emit('packages/metalui/src/components/mark/identity.generated.ts', `// Generated from tokens/tokens.json. Do not edit.
export const MARK_GLYPH_SIZE = ${T.recipes.button.props.compact.glyph};
export const TAG_PALETTE = ${JSON.stringify(cuePalette.map(k => `var(--mu-${k})`))} as const;
export function tagIdentity(text: string): number {
  let hash = 0;
  for (const scalar of String(text ?? '').normalize('NFC')) hash = (Math.imul(hash, 31) ^ scalar.codePointAt(0)!) >>> 0;
  return hash % TAG_PALETTE.length;
}
export function tagColor(text: string): string { return TAG_PALETTE[tagIdentity(text)]; }
`);
// ---------- CSS value parsing (for Swift) ----------
function splitTop(s, sep = ',') {
  const out = []; let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === sep && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function color(s) {
  s = s.trim();
  let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) {
    const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1);
  }
  m = s.match(/^rgba?\(([^)]*)\)$/);
  if (m) {
    const p = m[1].split(',').map((x) => parseFloat(x));
    return [p[0], p[1], p[2], p[3] ?? 1];
  }
  throw new Error(`unparsed color: ${s}`);
}
const num = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(+n.toFixed(4)));
const rgbaSwift = ([r, g, b, a]) => `MetalRGBA(${r}, ${g}, ${b}, ${num(a)})`;

function shadows(s) {
  return splitTop(s).map((layer) => {
    const inset = /\binset\b/.test(layer);
    const rest = layer.replace(/\binset\b/, '').trim();
    const colorStart = rest.search(/(#|rgba?\()/);
    const lengths = rest.slice(0, colorStart).trim().split(/\s+/).map((x) => parseFloat(x));
    const [x = 0, y = 0, blur = 0, spread = 0] = lengths;
    return `MetalShadow(inset: ${inset}, x: ${num(x)}, y: ${num(y)}, blur: ${num(blur)}, spread: ${num(spread)}, color: ${rgbaSwift(color(rest.slice(colorStart)))})`;
  });
}
function linear(s) {
  const inner = s.match(/^linear-gradient\((.*)\)$/)[1];
  const parts = splitTop(inner);
  let angle = 180;
  if (/deg$/.test(parts[0])) angle = parseFloat(parts.shift());
  const stops = parts.map((p, i) => {
    const m = p.match(/^(.*?)(?:\s+([\d.]+)%)?$/);
    const loc = m[2] !== undefined ? +m[2] / 100 : i / Math.max(1, parts.length - 1);
    return `.init(${rgbaSwift(color(m[1]))}, ${num(loc)})`;
  });
  return `MetalGradient(angle: ${num(angle)}, stops: [${stops.join(', ')}])`;
}
function radial(s) {
  const inner = s.match(/^radial-gradient\((.*)\)$/)[1];
  const parts = splitTop(inner);
  const at = parts.shift().match(/at ([\d.]+)% ([\d.]+)%/);
  const stops = parts.map((p) => {
    const m = p.match(/^(#[0-9a-f]+|rgba?\([^)]*\))(?:\s+[\d.]+)?(?:\s+([\d.]+)%)?$/i);
    const pcts = p.match(/([\d.]+)%/g) ?? ['0%'];
    return `.init(${rgbaSwift(color(m[1]))}, ${num(parseFloat(pcts.at(-1)) / 100)})`;
  });
  return `MetalRadialGradient(center: .init(x: ${num(+at[1] / 100)}, y: ${num(+at[2] / 100)}), stops: [${stops.join(', ')}])`;
}
function swiftValue(v) {
  if (/^linear-gradient/.test(v)) return ['MetalGradient', linear(v)];
  if (/^radial-gradient/.test(v)) return ['MetalRadialGradient', radial(v)];
  if (/^-?[\d.]+$/.test(v)) return ['Double', num(+v)];
  if (/\d+px/.test(v) || /^inset|^0 /.test(v)) return ['[MetalShadow]', `[\n            ${shadows(v).join(',\n            ')},\n        ]`];
  return ['MetalRGBA', rgbaSwift(color(v))];
}
const camel = (k) => k.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

// ---------- Swift ----------
const cwKeys = Object.keys(CW.bone);
const cwFields = cwKeys.map((k) => `    public let ${camel(k)}: ${swiftValue(CW.bone[k])[0]}`).join('\n');
const cwInstance = (cw) => `MetalColorwayTokens(\n${cwKeys.map((k) => `        ${camel(k)}: ${swiftValue(CW[cw][k])[1]}`).join(',\n')}\n    )`;

const swiftShared = Object.entries(T.shared)
  .filter(([, v]) => !/^cubic-bezier|"|,\s*sans-serif|monospace|%$|px$/.test(v))
  .map(([k, v]) => { const [type, val] = swiftValue(v); return `    public static let ${camel(k)}: ${type} = ${val}`; })
  // Named curves (--mu-ease-*) as their control points, for Animation.timingCurve.
  .concat(Object.entries(T.shared).filter(([, v]) => /^cubic-bezier\(/.test(v)).map(([k, v]) => {
    const [x1, y1, x2, y2] = v.slice(v.indexOf('(') + 1, -1).split(',').map((n) => num(parseFloat(n)));
    return `    /// ${v}\n    public static let ${camel(k)} = MetalCurve(x1: ${x1}, y1: ${y1}, x2: ${x2}, y2: ${y2})`;
  }))
  .join('\n');
const capKeys = Object.keys(T.caps.primary);
const swiftCaps = Object.entries(T.caps).map(([k, c]) =>
  `    public static let ${camel(k)} = MetalCapTokens(\n${capKeys.map((ck) => `        ${camel(ck)}: ${swiftValue(c[ck])[1]}`).join(',\n')}\n    )`).join('\n');
const swiftSprings = Object.entries(T.springs)
  .map(([k, s]) => `    /// ${s.use}\n    public static let ${k} = MetalSpring(stiffness: ${num(s.stiffness)}, damping: ${num(s.damping)}, duration: ${num(s.duration)}, native: .${s.native ?? 'smooth'})`)
  .join('\n');

const swift = `// Generated by scripts/build-tokens.mjs from tokens/tokens.json. Do not edit.
// Values are the approved Soft Hardware object sheet (Rev B); the CSS twin is components/tokens.css.

/// Every value one colorway supplies. Mirrors the \`--mu-*\` colorway custom properties.
public struct MetalColorwayTokens: Sendable {
${cwFields}
}

/// A signal cap (primary, destructive) that looks the same in both colorways.
public struct MetalCapTokens: Sendable {
${capKeys.map((k) => `    public let ${camel(k)}: ${swiftValue(T.caps.primary[k])[0]}`).join('\n')}
}

public enum MetalTokens {
    public static let bone = ${cwInstance('bone')}

    public static let graphite = ${cwInstance('graphite')}
}

public enum MetalShared {
${swiftShared}
}

public enum MetalCaps {
${swiftCaps}
}

public enum MetalSprings {
${swiftSprings}
}

/// Travel values shared with the web motion helpers.
public enum MetalMotionTokens {
    public static let nest: Double = ${num(parseFloat(T.motion.nest.value))}
    public static let content: Double = ${num(parseFloat(T.motion.content.value))}
    public static let fanStagger: Double = ${num(parseFloat(T.motion['fan-stagger'].value) / 1000)}
    /// A whole surface summoned over other work fades in this long (seconds), under Reduce Motion too.
    public static let appear: Double = ${num(parseFloat(T.motion.appear.value) / 1000)}
    /// …and fades out this long when put away.
    public static let vanish: Double = ${num(parseFloat(T.motion.vanish.value) / 1000)}
    public static let hopDuration: Double = ${num(parseFloat(T.motion['hop-duration'].value) / 1000)}
    public static let hopDurationFar: Double = ${num(parseFloat(T.motion['hop-duration-far'].value) / 1000)}
    public static let hopLift: Double = ${num(parseFloat(T.motion['hop-lift'].value))}
    public static let hopLiftFar: Double = ${num(parseFloat(T.motion['hop-lift-far'].value))}
    public static let hopRise: Double = ${num(parseFloat(T.motion['hop-rise'].value))}
    public static let hopRiseShadow: MetalShadow = ${shadows(T.motion['hop-rise-shadow'].value)[0]}
    public static let hopCrouch: Double = ${num(parseFloat(T.motion['hop-crouch'].value) / 1000)}
    public static let hopLand: Double = ${num(parseFloat(T.motion['hop-land'].value) / 1000)}
    public static let hopSquash: Double = ${num(parseFloat(T.motion['hop-squash'].value))}
    public static let hopArcRatio: Double = ${num(parseFloat(T.motion['hop-arc-ratio'].value))}
}

/// How a spring class resolves under Reduce Motion (foundations.reduced-motion).
public enum MetalReducedMotion: String, Sendable {
    /// Plays as authored: the motion is feedback, not decoration.
    case unchanged
    /// Travel and scale go; opacity stays and rides the crossfade spring.
    case crossfade
    /// The new state applies at once.
    case instant
}

/// The mass classes. Pick the class; the spring and its Reduce Motion policy follow.
public enum MetalSpringClass: String, CaseIterable, Sendable {
${Object.entries(T.springs).map(([k, s]) => `    /// ${s.use}\n    case ${k}`).join('\n')}

    public var spring: MetalSpring {
        switch self {
${Object.keys(T.springs).map((k) => `        case .${k}: return MetalSprings.${k}`).join('\n')}
        }
    }

    public var reducedMotion: MetalReducedMotion {
        switch self {
${Object.entries(T.springs).map(([k, s]) => `        case .${k}: return .${s.reduced}`).join('\n')}
        }
    }

    /// The class whose spring carries a crossfade under Reduce Motion.
    public static let crossfade: MetalSpringClass = .${F['reduced-motion'].crossfade}
}

/// ${TINT.$use}
public enum MetalTint: String, CaseIterable, Sendable {
${TINTS.map((t) => `    /// ${TINT[t].kind}: ${[...TINT[t].feelings, ...TINT[t].moments].join(', ')}\n    case ${t}`).join('\n')}

    /// The stroke color in a colorway; the glyph's duotone body follows it.
    public func color(in colorway: MetalColorway) -> MetalRGBA {
        switch self {
${TINTS.map((t) => `        case .${t}: return colorway.tokens.${camel(`tint-${t}`)}`).join('\n')}
        }
    }

    /// The kind of feeling the tint names.
    public var kind: String {
        switch self {
${TINTS.map((t) => `        case .${t}: return ${JSON.stringify(TINT[t].kind)}`).join('\n')}
        }
    }

    public var valence: String {
        switch self {
${TINTS.map((t) => `        case .${t}: return ${JSON.stringify(TINT[t].valence)}`).join('\n')}
        }
    }
}
`;
// Frost recipes in Swift: the same fill, opaque twin, shadow stack and backdrop as .mu-frost-*.
const swiftFrostPart = (r, part) => {
  const v = FR.recipes[r][part];
  if (isCw(v)) return part === 'shadow' ? `t.${camel(v)}` : `.solid(t.${camel(v)})`;
  const [type, val] = swiftValue(v);
  return type === 'MetalRGBA' ? `.solid(${val})` : val;
};
const swiftFrost = `
/// ${FR.$use}
public enum MetalFrost: String, CaseIterable, Sendable {
${FROSTS.map((r) => `    /// ${FR.recipes[r].use}\n    case ${r}`).join('\n')}

    /// The blur behind every frosted recipe (CSS \`--mu-backdrop\`).
    public static let blur: Double = ${num(FR.backdrop.blur)}
    public static let saturation: Double = ${num(FR.backdrop.saturate)}

    /// The recipe in a colorway: translucent fill, shadow stack, backdrop, opaque twin and contrast edge.
    public func recipe(in colorway: MetalColorway) -> MetalRecipe {
        let t = colorway.tokens
        switch self {
${FROSTS.map((r) => {
  const fin = FR.recipes[r].finish;
  return `        case .${r}:
            return MetalRecipe(
                fill: ${swiftFrostPart(r, 'fill')},
                shadows: ${swiftFrostPart(r, 'shadow').replace(/\n {12}/g, '\n                    ').replace(/\n {8}\]/, '\n                ]')},
                backdrop: MetalBackdrop(blur: Self.blur, saturation: Self.saturation, dark: ${fin ? (fin === 'graphite') : 'colorway == .graphite'}),
                opaqueFill: ${swiftFrostPart(r, 'opaque')},
                contrastEdge: ${fin ? `MetalTokens.${fin}.contrastEdge` : 't.contrastEdge'}
            )`;
}).join('\n')}
        }
    }
}
`;
const swiftPresence = `
/// ${PR.$use}
public enum MetalPresence {
${Object.keys(PR).filter((k) => !k.startsWith('$')).map((k) => {
  const v = PR[k];
  if (typeof v === 'number') return `    public static let ${camel(k)}: Double = ${num(v)}`;
  if (/em$/.test(v)) return `    /// In em.\n    public static let ${camel(k)}: Double = ${num(parseFloat(v))}`;
  const [type, val] = swiftValue(v);
  return `    public static let ${camel(k)}: ${type} = ${val.replace(/\n {8}\]/, '\n    ]').replace(/\n {12}/g, '\n        ')}`;
}).join('\n')}

    /// The ring colour in a colorway: green-deep on bone, green on graphite.
    public static func ringColor(in colorway: MetalColorway) -> MetalRGBA { colorway == .graphite ? ringDark : ring }
}
`;
const swiftCue = `
/// ${CU.$use}
public enum MetalCue {
    public static let identityPalette: [MetalRGBA] = [${cuePalette.map(k => `MetalShared.${camel(k)}`).join(', ')}]
    public static func tagIdentity(_ text: String) -> Int {
        let hash = text.precomposedStringWithCanonicalMapping.unicodeScalars.reduce(UInt32.zero) { ($0 &* 31) ^ $1.value }
        return Int(hash % UInt32(identityPalette.count))
    }
    public static func tagColor(_ text: String) -> MetalRGBA { identityPalette[tagIdentity(text)] }
${CU_KEYS.map((k) => {
  const v = CU[k];
  if (typeof v === 'number') return `    public static let ${camel(k)}: Double = ${num(v)}`;
  if (/%$/.test(v)) return `    /// A fraction.\n    public static let ${camel(k)}: Double = ${num(parseFloat(v) / 100)}`;
  const [type, val] = swiftValue(v);
  return `    public static let ${camel(k)}: ${type} = ${val.replace(/\n {8}\]/, '\n    ]').replace(/\n {12}/g, '\n        ')}`;
}).join('\n')}
}
`;
const swiftSuggestion = `
/// ${SG.$use}
public enum MetalSuggestion {
${SG_KEYS.map((k) => { const v = SG[k]; if (typeof v === 'number') return `    public static let ${camel(k)}: Double = ${num(v)}`; const [type, val] = swiftValue(v); return `    public static let ${camel(k)}: ${type} = ${val}`; }).join('\n')}
}
`;
const swiftEngraving = `
/// ${EG.$use}
public enum MetalEngraving {
${EG_KEYS.map((k) => `    public static let ${camel(k)}: Double = ${num(EG[k])}`).join('\n')}
}
`;
const swiftProvenance = `
/// ${PV.$use}
public enum MetalProvenance {
${PV_KEYS.map((k) => { const v = PV[k]; if (typeof v === 'number') return `    public static let ${camel(k)}: Double = ${num(v)}`; if (/em$/.test(v)) return `    /// In em.\n    public static let ${camel(k)}: Double = ${num(parseFloat(v))}`; const [type, val] = swiftValue(v); return `    public static let ${camel(k)}: ${type} = ${val}`; }).join('\n')}
}
`;
const swiftRegion = `
/// ${RG.$use}
public enum MetalRegion {
${RG_KEYS.map((k) => { const v = RG[k]; if (typeof v === 'number') return `    public static let ${camel(k)}: Double = ${num(v)}`; const [type, val] = swiftValue(v); return `    public static let ${camel(k)}: ${type} = ${val}`; }).join('\n')}
}
`;
const swiftSpatialField = `
/// ${SF.$use}
public enum MetalSpatialField {
${SF_KEYS.map((k) => `    public static let ${camel(k)}: Double = ${num(SF[k])}`).join('\n')}
}
`;
emit('swift/Sources/MetalUI/Tokens/MetalTokens.generated.swift', swift + RECIPES.swift + swiftFrost + swiftPresence + swiftCue + swiftSuggestion + swiftEngraving + swiftProvenance + swiftRegion + swiftSpatialField + `
/// ${BT.$use}
public enum MetalButtonMetrics {
${BT_KEYS.map((k) => `    public static let ${camel(k)}: Double = ${num(BT[k])}`).join("\n")}
}

/// ${MN.$use}
public enum MetalMenuMetrics {
${MN_KEYS.map((k) => `    public static let ${camel(k)}: Double = ${num(MN[k])}`).join("\n")}
}

/// ${TP.$use}
public enum MetalTooltipMetrics {
${TP_KEYS.map((k) => { const v = TP[k]; if (typeof v === "number") return `    public static let ${camel(k)}: Double = ${num(v)}`; const [type, val] = swiftValue(v); return `    public static let ${camel(k)}: ${type} = ${val}`; }).join("\n")}
}

/// ${PL.$use}
public enum MetalPaletteMetrics {
${PL_KEYS.map((k) => { const v = PL[k]; if (typeof v === "number") return `    public static let ${camel(k)}: Double = ${num(v)}`; const [type, val] = swiftValue(v); return `    public static let ${camel(k)}: ${type} = ${val}`; }).join("\n")}
}

/// ${LB.$use}
public enum MetalToolbarMetrics {
${TB_KEYS.map((k) => { const v = TB[k]; if (typeof v === 'number') return `    public static let ${camel(k)}: Double = ${num(v)}`; const [type, val] = swiftValue(v); return `    public static let ${camel(k)}: ${type} = ${val.replace(/\n {8}\]/, '\n    ]').replace(/\n {12}/g, '\n        ')}`; }).join('\n')}
}

/// ${TT.$use}
public enum MetalToastMetrics {
${TT_KEYS.map((k) => { const v = TT[k]; if (typeof v === 'number') return `    public static let ${camel(k)}: Double = ${num(v)}`; const [type, val] = swiftValue(v); return `    public static let ${camel(k)}: ${type} = ${val.replace(/\n {8}\]/, '\n    ]').replace(/\n {12}/g, '\n        ')}`; }).join('\n')}
}

/// ${ST.$use}
public enum MetalStatusMetrics {
${ST_KEYS.map((k) => { const v = ST[k]; if (typeof v === 'number') return `    public static let ${camel(k)}: Double = ${num(v)}`; const [type, val] = swiftValue(v); return `    public static let ${camel(k)}: ${type} = ${val.replace(/\n {8}\]/, '\n    ]').replace(/\n {12}/g, '\n        ')}`; }).join('\n')}
}

/// ${KB.$use}
public enum MetalKbdMetrics {
${KB_KEYS.map((k) => { const v = KB[k]; if (typeof v === 'number') return `    public static let ${camel(k)}: Double = ${num(v)}`; const [type, val] = swiftValue(v); return `    public static let ${camel(k)}: ${type} = ${val.replace(/\n {8}\]/, '\n    ]').replace(/\n {12}/g, '\n        ')}`; }).join('\n')}
}

/// ${TS.$use}
public enum MetalToolStripMetrics {
${TS_KEYS.map((k) => { const v = TS[k]; if (typeof v === 'number') return `    public static let ${camel(k)}: Double = ${num(v)}`; const [type, val] = swiftValue(v); return `    public static let ${camel(k)}: ${type} = ${val}`; }).join('\n')}
}

/// ${SETTINGS.$use}
public enum MetalSettingsMetrics {
${SETTINGS_KEYS.map((k) => `    public static let ${camel(k)}: Double = ${num(SETTINGS[k])}`).join('\n')}
}

/// ${PB.$use}
public enum MetalPastBannerMetrics {
${PB_KEYS.map((k) => { const v = PB[k]; if (typeof v === 'number') return `    public static let ${camel(k)}: Double = ${num(v)}`; const [type, val] = swiftValue(v); return `    public static let ${camel(k)}: ${type} = ${val}`; }).join('\n')}
}

/// ${SC.$use}
public enum MetalScrubberMetrics {
${SC_KEYS.filter((k) => typeof SC[k] === 'number').map((k) => `    public static let ${camel(k)}: Double = ${num(SC[k])}`).join('\n')}
    public static let knobSh: [MetalShadow] = ${swiftValue(SC['knob-sh'])[1].replace(/\n {8}\]/, '\n    ]').replace(/\n {12}/g, '\n        ')}
    public static let fill: MetalGradient = ${swiftValue(SC.fill)[1]}
    /// The knob's anodized sweep, as colours around a conic gradient from 200°.
    public static let knobSweep: [MetalRGBA] = [${SC['knob-bg'].match(/#[0-9A-F]{6}/gi).map((h) => swiftValue(h)[1]).join(', ')}]
}

/// ${LB.$use}
public enum MetalLensBarMetrics {
${LB_KEYS.map((k) => `    public static let ${camel(k)}: Double = ${num(LB[k])}`).join('\n')}
}

/// ${SE.$use}
public enum MetalSwitcherMetrics {
${SE_KEYS.map((k) => `    public static let ${camel(k)}: Double = ${num(SE[k])}`).join('\n')}
}
`);

// ---------- Swift foundations ----------
const em = (v) => num(parseFloat(v));
const STRETCH = { mono: parseFloat(T.shared['mono-stretch']) / 100, code: parseFloat(T.shared['mono-code-stretch']) / 100 };
const role = ([name, r]) => {
  const stretch = r.family === 'mono' ? (r.stretch === 'code' ? STRETCH.code : STRETCH.mono) : 1;
  return `    /// ${r.size}/${r.line} · ${r.weight}${r.max ? ` · scales with the host's text size up to ${r.max} pt` : ''}
    public static let ${camel(name)} = MetalTypeRole(
        name: ${JSON.stringify(name)}, family: .${r.family}, size: ${num(r.size)}, line: ${num(r.line)}, weight: ${r.weight},
        tracking: ${em(r.tracking)}, stretch: ${num(stretch)}, uppercase: ${!!r.uppercase}, tabular: ${!!r.tabular}, maxSize: ${r.max ? num(r.max) : 'nil'}
    )`;
};
const foundationsSwift = `// Generated by scripts/build-tokens.mjs from tokens/tokens.json (foundations). Do not edit.
// The same ladders the CSS reads: FOUNDATIONS.md §1–7.

/// The radius ladder in points. Nest a radius inside another by subtracting \`nest\`.
public enum MetalRadius {
${Object.entries(F.radius).map(([k, v]) => `    public static let ${camel(k)}: Double = ${num(v)}`).join('\n')}
    /// The inset between a radius and the one nested inside it.
    public static let nest: Double = ${num(F.nest)}
}

/// The spacing ladder in points (4 pt base, with 2 and 6 for tight optics).
public enum MetalSpace {
    public static let steps: [Double] = [${F.space.map(num).join(', ')}]
${F.space.map((v) => `    public static let s${v}: Double = ${num(v)}`).join('\n')}
}

/// Content layout relationships. Controls continue to use their own recipe dimensions.
/// Use gapRelated with VStack/HStack, gapGroup between groups, and gapSection between sections.
/// Adaptive GridItem tracks should clamp columnMin to the available width of their parent.
public enum MetalLayout {
${Object.entries(LAYOUT.gap).map(([k, v]) => `    public static let ${camel(`gap-${k}`)}: Double = MetalSpace.s${v}`).join('\n')}
    public static let columnMin: Double = ${num(LAYOUT['column-min'])}
}

/// Pointer targets: the smallest square a control takes to hit, whatever its drawn size.
public enum MetalTarget {
    public static let min: Double = ${num(TARGET.min)}
}

/// Waiting policy, in seconds. Fast work has no wait face; shown waits retain a minimum.
public enum MetalWaiting {
${Object.entries(WAITING).map(([k, v]) => `    public static let ${camel(k)}: Double = ${num(v / 1000)}`).join('\n')}
}

/// Control heights in points.
public enum MetalHeight {
    public static let steps: [Double] = [${F.height.map(num).join(', ')}]
${F.height.map((v) => `    public static let h${v}: Double = ${num(v)}`).join('\n')}
}

/// Icon size by the height of the control that holds it.
public enum MetalIconSize {
    public static let byControlHeight: [Double: Double] = [${Object.entries(F.icon).map(([h, v]) => `${num(+h)}: ${num(v)}`).join(', ')}]

    /// The icon size for a control height; heights between steps take the step below.
    public static func forControl(height: Double) -> Double {
        let keys = byControlHeight.keys.sorted()
        let step = keys.last(where: { $0 <= height }) ?? keys[0]
        return byControlHeight[step]!
    }
}

/// Focus and selection rings in points.
public enum MetalRing {
${Object.entries(F.ring).map(([k, v]) => `    public static let ${camel(k)}: Double = ${num(v)}`).join('\n')}
}

/// The type roles: the only sizes, weights and trackings components use.
public enum MetalType {
${Object.entries(F.type).map(role).join('\n')}

    public static let all: [MetalTypeRole] = [${Object.keys(F.type).map(camel).join(', ')}]
}
`;
emit('swift/Sources/MetalUI/Tokens/MetalFoundations.generated.swift', foundationsSwift);
emit('packages/metalui/src/motion/waiting.generated.ts', `// Generated from tokens/tokens.json foundations.waiting. Do not edit.\nexport const WAITING_TIMING = ${JSON.stringify(Object.fromEntries(Object.entries(WAITING).map(([k, v]) => [camel(k), v])), null, 2)} as const;\n`);

// ---------- Lamp gestures for SwiftUI (status.gestures) ----------
const allGestures = Object.entries(T.status.gestures).filter(([k]) => !k.startsWith('$') && k !== 'dim');
emit('swift/Sources/MetalUI/Tokens/MetalLampGestures.generated.swift', `// Generated by scripts/build-tokens.mjs from tokens/tokens.json (status.gestures). Do not edit.
// The same keyframes the web plays as @keyframes mu-led-*.

/// How a lamp behaves over time.
public enum MetalLampGesture: String, CaseIterable, Sendable {
${allGestures.map(([k]) => `    case ${k}`).join('\n')}

    /// Seconds for one run (0: holds).
    public var duration: Double { switch self { ${allGestures.map(([k, g]) => `case .${k}: return ${num(g.ms / 1000)}`).join('; ')} } }
    public var loops: Bool { switch self { ${allGestures.map(([k, g]) => `case .${k}: return ${!!g.loop}`).join('; ')} } }
    /// (progress 0–1, level 0–1)
    public var keys: [(Double, Double)] { switch self { ${allGestures.map(([k, g]) => `case .${k}: return [${g.keys.map(([t, l]) => `(${num(t)}, ${num(l)})`).join(', ')}]`).join('; ')} } }
    /// Eased in and out between keys (breathe, rise), or linear.
    public var eased: Bool { switch self { ${allGestures.map(([k, g]) => `case .${k}: return ${!!g.ease}`).join('; ')} } }
}

public enum MetalLampDim {
    public static let brightness: Double = ${num(DIM.brightness)}
    public static let saturate: Double = ${num(DIM.saturate)}
}
`);

// ---------- sound (tokens.sound): the material and beeper recipes both engines play ----------
const S = T.sound;
const strip = (v) => Array.isArray(v) ? v.map(strip)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => !k.startsWith('$')).map(([k, x]) => [camel(k), strip(x)]))
  : v;
const SOUND_MATERIALS = Object.keys(S.materials).filter((k) => !k.startsWith('$'));
const EARCONS = Object.keys(S.beeper.earcons).filter((k) => !k.startsWith('$'));
emit('packages/metalui/src/sound/recipes.generated.ts', `// Generated by scripts/build-tokens.mjs from tokens/tokens.json (sound). Do not edit.
// The recipes the Web Audio engine plays; MetalSound.generated.swift carries the same table.
export const SOUND = ${JSON.stringify(strip(S), null, 2)} as const;
export type SoundMaterial = ${SOUND_MATERIALS.map((m) => `'${m}'`).join(' | ')};
export type Earcon = ${EARCONS.map((e) => `'${e}'`).join(' | ')};
export type Reach = ${Object.keys(S.reach).filter((k) => !k.startsWith('$')).map((r) => `'${r}'`).join(' | ')};
export const SOUND_MATERIALS: readonly SoundMaterial[] = [${SOUND_MATERIALS.map((m) => `'${m}'`).join(', ')}];
export const EARCONS: readonly Earcon[] = [${EARCONS.map((e) => `'${e}'`).join(', ')}];
`);

const opt = (v) => (v === undefined ? 'nil' : num(v));
const swiftMode = ([ratio, gain, ms, glideTo, glideMs]) => `.init(ratio: ${num(ratio)}, gain: ${num(gain)}, decayMs: ${num(ms)}, glideTo: ${opt(glideTo)}, glideMs: ${opt(glideMs)})`;
const swiftNoise = (n) => `.init(kind: .${n.type}, frequency: ${num(n.f)}, q: ${opt(n.q)}, ms: ${num(n.ms)}, gain: ${num(n.gain)})`;
const swiftMaterial = ([k, m]) => `        case .${k}: // ${m.hear}
            return MetalMaterialSound(
                f0x: ${num(m.f0x)}, tone: ${num(m.tone)}, loud: ${num(m.loud)}, attackMs: ${num(m['attack-ms'])}, maxMs: ${num(m['max-ms'])},
                noisyModes: ${!!m['noisy-modes']}, thump: ${m.thump !== false},
                modes: [${m.modes.map(swiftMode).join(', ')}],
                noise: [${m.noise.map(swiftNoise).join(', ')}],
                grit: ${m.grit ? `.init(count: ${m.grit.n}, spreadMs: ${num(m.grit['spread-ms'])}, frequency: ${num(m.grit.f)}, level: ${num(m.grit.level)})` : 'nil'},
                bounce: ${m.bounce ? `.init(ms: ${num(m.bounce.ms)}, level: ${num(m.bounce.level)})` : 'nil'}
            )`;
const soundSwift = `// Generated by scripts/build-tokens.mjs from tokens/tokens.json (sound). Do not edit.
// The recipes MetalSound plays; recipes.generated.ts carries the same table for Web Audio.

/// The materials a part can be cut from, as they sound when struck.
public enum MetalSoundMaterial: String, CaseIterable, Sendable {
${SOUND_MATERIALS.map((m) => `    case ${m}`).join('\n')}

    public var recipe: MetalMaterialSound {
        switch self {
${Object.entries(S.materials).filter(([k]) => !k.startsWith('$')).map(swiftMaterial).join('\n')}
        }
    }
}

/// Where an act goes: toward yourself it is dry and close; toward others or the world it has room.
public enum MetalSoundReach: String, CaseIterable, Sendable {
${Object.keys(S.reach).filter((k) => !k.startsWith('$')).map((r) => `    case ${r}`).join('\n')}

    public var send: Double { switch self { ${Object.entries(S.reach).filter(([k]) => !k.startsWith('$')).map(([r, v]) => `case .${r}: return ${num(v.send)}`).join('; ')} } }
    public var pan: Double { switch self { ${Object.entries(S.reach).filter(([k]) => !k.startsWith('$')).map(([r, v]) => `case .${r}: return ${num(v.pan)}`).join('; ')} } }
}

/// How each material sounds sliding: its contact band, and the grit a rough surface adds.
public struct MetalScrapeRecipe: Sendable { public let f: Double, q: Double, gain: Double, grit: Double, gritLevel: Double }
extension MetalSoundMaterial {
    public var scrape: MetalScrapeRecipe {
        switch self {
${SOUND_MATERIALS.map((m) => { const r = S.scrape.materials[m]; return `        case .${m}: return .init(f: ${num(r.f)}, q: ${num(r.q)}, gain: ${num(r.gain)}, grit: ${num(r.grit)}, gritLevel: ${num(r['grit-level'])})`; }).join('\n')}
        }
    }
}

/// The beeper's messages: a change of state, never an act.
public enum MetalEarcon: String, CaseIterable, Sendable {
${EARCONS.map((e) => `    case ${e}`).join('\n')}

    public var label: String { switch self { ${EARCONS.map((e) => `case .${e}: return ${JSON.stringify(S.beeper.earcons[e].label)}`).join('; ')} } }
    /// [midi, at ms, length ms, level]
    public var notes: [MetalEarconNote] {
        switch self {
${EARCONS.map((e) => `        case .${e}: return [${S.beeper.earcons[e].notes.map(([m, at, len, lv]) => `.init(midi: ${m}, atMs: ${num(at)}, lengthMs: ${num(len)}, level: ${num(lv)})`).join(', ')}]`).join('\n')}
        }
    }
    public var levelDb: Double { switch self { ${EARCONS.map((e) => `case .${e}: return ${num(S.policy['level-db'][S.beeper.earcons[e].level ?? 'beep'])}`).join('; ')} } }
}

/// The rest of the sound foundation: policy, pitch, room, thump and the beeper's timbre.
public enum MetalSoundTokens {
    public static let gapMs: Double = ${num(S.policy.rate['gap-ms'])}
    public static let burst: Int = ${S.policy.rate.burst}
    public static let burstWindowMs: Double = ${num(S.policy.rate['burst-window-ms'])}
    public static let varyF0: Double = ${num(S.policy.vary.f0)}
    public static let varyDecay: Double = ${num(S.policy.vary.decay)}
    public static let varyFilter: Double = ${num(S.policy.vary.filter)}
    /// [plays, dB]: a part that has played this often in a session plays this much quieter.
    public static let decayAfter: [(plays: Int, db: Double)] = [${S.policy['decay-after'].map(([n, d]) => `(${n}, ${num(d)})`).join(', ')}]
    public static let actDb: Double = ${num(S.policy['level-db'].act)}
    public static let limitDb: Double = ${num(S.policy['level-db'].limit)}
    /// [rendered size in points, gain]
    public static let sizeGain: [(size: Double, gain: Double)] = [${S.policy['size-gain'].map(([s, g]) => `(${num(s)}, ${num(g)})`).join(', ')}]
    public static let pitchBase: Double = ${num(S.pitch.base)}
    public static let pitchRef: Double = ${num(S.pitch.ref)}
    public static let pitchHeavy: Double = ${num(S.pitch.heavy)}
    public static let bodySize: Double = ${num(S.pitch.body)}
    public static let roomSeconds: Double = ${num(S.room.seconds)}
    public static let roomCurve: Double = ${num(S.room.curve)}
    public static let thumpFrom: Double = ${num(S.thump.from)}
    public static let thumpTo: Double = ${num(S.thump.to)}
    public static let thumpMs: Double = ${num(S.thump.ms)}
    public static let thumpAbove: Double = ${num(S.thump.above)}
    public static let thumpLevel: Double = ${num(S.thump.level)}
    public static let contactAttackMs: Double = ${num(S.render['contact-attack-ms'])}
    public static let bandQ: Double = ${num(S.render['band-q'])}
    public static let bandGain: Double = ${num(S.render['band-gain'])}
    public static let gritQ: Double = ${num(S.render['grit-q'])}
    public static let gritMs: Double = ${num(S.render['grit-ms'])}
    public static let gritSpread: Double = ${num(S.render['grit-spread'])}
    public static let bouncePitch: Double = ${num(S.render['bounce-pitch'])}
    public static let ceilingHz: Double = ${num(S.render['ceiling-hz'])}
    public static let beeperResonance: Double = ${num(S.beeper.resonance)}
    public static let beeperQ: Double = ${num(S.beeper.q)}
    public static let beeperBoostDb: Double = ${num(S.beeper['boost-db'])}
    public static let beeperSquare: Double = ${num(S.beeper.square)}
    public static let beeperAttackMs: Double = ${num(S.beeper['attack-ms'])}
    /// A part sliding: level at full speed, how fast the level follows the speed and dies away, and how much the band rises with speed.
    public static let scrapeLevelDb: Double = ${num(S.scrape['level-db'])}
    public static let scrapeSmoothMs: Double = ${num(S.scrape['smooth-ms'])}
    public static let scrapeReleaseMs: Double = ${num(S.scrape['release-ms'])}
    public static let scrapeSpeedPitch: Double = ${num(S.scrape['speed-pitch'])}
    public static let scrapeGritMs: Double = ${num(S.scrape['grit-ms'])}
    public static let scrapeGritBand: Double = ${num(S.scrape['grit-band'])}
}
`;
emit('swift/Sources/MetalUI/Tokens/MetalSound.generated.swift', soundSwift);
finish('tokens');
