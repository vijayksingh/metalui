// Reads the frosted icons in a browser and keeps what it finds: packages/metalui/icons/src/frosted-poses.json.
//
//   npm run frosted:bake                       after changing a glyph, draw.tsx or kit.ts; commit the file it writes
//   CHROMIUM=<path> npm run frosted:bake       another browser than the one Playwright asks for
//
// An icon's act (src/icons/frosted/glyphs/*.ts) is code that writes to the drawing, so its poses can't be read from the
// source. Each icon is mounted holding each pose, and every part is read back off the page: its path, its moves as the
// list of functions they are (a turn of 540 degrees stays one), its opacity, stroke, dash, light and clip.
// `npm run generate` needs no browser: scripts/build-frosted-swift.mjs turns the file into what SwiftUI draws from.
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { FROSTED } from '../packages/metalui/icons/src/frosted.mjs';
import { root } from './lib/emit.mjs';
import { BAKE, FROSTED_SRC, POSES, plainPaths, sourcesHash } from './lib/frosted.mjs';

/** Poses that a fresh icon doesn't reach by being told to hold them: the steps that lead there instead. */
const VIA = {
  versions: { selected: ['hover', 'selected'] }, // held from rest it still shows the first version: nothing it paints from has changed
};
/** Whole turns an act makes that its held pose has lost, because it ends where it began: [icon, mark, degrees]. */
const TURNS = [['replay', 'arrow', -360]];

// ---------- in the page ----------
const page = `
import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { FrostedGlyph } from './FrostedGlyph';
import { FROSTED_GLYPHS } from './glyphs.generated';

// The same throw of the dice every time, so a second bake of the same glyphs writes the same file.
let dice = 7;
Math.random = () => { dice = (Math.imul(dice, 1664525) + 1013904223) >>> 0; return dice / 4294967296; };
const VIA = ${JSON.stringify(VIA)}, POSES = ${JSON.stringify(POSES)};
// Each pose as the icon holds it, and a second time by way of another pose. An act paints only what changes, so the second
// one has written down the parts that stay where they were.
const routes = (name) => POSES.flatMap((pose) => [[pose, VIA[name]?.[pose] ?? [pose]], [pose + '+', pose === 'hover' ? ['press', 'hover'] : ['hover', pose]]]);
const app = createRoot(document.getElementById('root'));
window.step = (i) => flushSync(() => app.render(h('div', null, Object.entries(FROSTED_GLYPHS).flatMap(([name, glyph]) => routes(name).map(([key, route]) => h(FrostedGlyph, { key: name + key, glyph, pose: route[Math.min(i, route.length - 1)], size: 48, 'data-name': name, 'data-read': key }))))));

const numbers = (text) => (String(text ?? '').match(/-?(?:\\d+\\.?\\d*|\\.\\d+)(?:e-?\\d+)?/gi) ?? []).map(Number);
const target = (value) => /url\\("?#([^")]+)"?\\)/.exec(value ?? '')?.[1];
const owned = (id) => (id.startsWith('muf') ? /-([a-z]+)$/.exec(id)?.[1] : undefined); // draw.tsx's own gradients, filters and clip

/** An element's moves, outermost first: [function, ...numbers]. */
function moves(el) {
  const css = el.style.transform, text = css && css !== 'none' ? css : el.getAttribute('transform') ?? '';
  const list = [...text.matchAll(/([a-zA-Z]+)\\(([^)]*)\\)/g)].map(([, name, args]) => [name, ...numbers(args)]);
  const [x = 0, y = 0] = css ? numbers(el.style.transformOrigin) : [];
  return list.length && (x || y) ? [['translate', x, y], ...list, ['translate', -x, -y]] : list;
}
function paint(svg, value) {
  const id = target(value);
  if (!id) return value;
  if (owned(id)) return owned(id);
  const made = document.getElementById(id);
  if (made.getAttribute('gradientUnits') !== 'userSpaceOnUse') throw new Error('a gradient that is not in the icon\\'s own units');
  return { line: ['x1', 'y1', 'x2', 'y2'].map((key) => Number(made.getAttribute(key))), stops: [...made.children].map((stop) => [Number(stop.getAttribute('offset')), getComputedStyle(stop).stopColor, Number(getComputedStyle(stop).stopOpacity)]) };
}
function clip(el) {
  const id = target(el.getAttribute('clip-path'));
  if (!id) return undefined;
  if (owned(id) === 'f') return 'glass';
  const rect = document.getElementById(id).querySelector('rect');
  return ['x', 'y', 'width', 'height'].map((key) => Number(rect.getAttribute(key)));
}
/** One drawn path and everything around it up to \`top\`. */
function part(svg, el, top) {
  const around = [];
  for (let e = el; e !== top; e = e.parentElement) around.unshift(e);
  const style = getComputedStyle(el), unit = el.hasAttribute('pathLength') ? el.getTotalLength() / Number(el.getAttribute('pathLength')) : 1;
  return {
    d: el.getAttribute('d'),
    around: around.map((e) => ({ cls: (e.getAttribute('class') ?? '').replace(/^fr-[mb]-/, ''), moves: moves(e), opacity: Number(getComputedStyle(e).opacity), filter: target(e.getAttribute('filter')) ? 'none' : getComputedStyle(e).filter, first: e === el || e.querySelector('path') === el, clip: clip(e) })),
    grain: owned(target(el.getAttribute('filter')) ?? '') === 'grain',
    fill: paint(svg, style.fill), fillOpacity: Number(style.fillOpacity),
    stroke: paint(svg, style.stroke), strokeOpacity: Number(style.strokeOpacity), width: style.stroke === 'none' ? 0 : parseFloat(style.strokeWidth), cap: style.strokeLinecap, join: style.strokeLinejoin,
    dash: style.strokeDasharray === 'none' ? undefined : numbers(style.strokeDasharray).map((n) => n * unit), offset: (parseFloat(style.strokeDashoffset) || 0) * unit,
  };
}
const parts = (svg, zone, top) => [...(zone.matches('path') ? [zone] : zone.querySelectorAll('path'))].map((el) => part(svg, el, top));
window.read = () => [...document.querySelectorAll('svg[data-read]')].map((svg) => {
  const fr = svg.querySelector('g.fr'), zones = [...fr.children].filter((el) => !el.matches('defs, clipPath'));
  const shadow = svg.querySelector('.fr-shadow'), cut = zones.findIndex((el) => el.hasAttribute('clip-path') && el.querySelector('.fr-face'));
  const ghost = zones.find((el) => el.matches('.fr-ghost'));
  return {
    name: svg.dataset.name, key: svg.dataset.read,
    back: zones.slice(0, cut - 1).flatMap((zone) => parts(svg, zone, fr)).filter((p) => !p.grain),
    glass: part(svg, svg.querySelector('.fr-face'), zones[cut]),
    light: { blur: Number(svg.querySelector('.fr-blur').getAttribute('stdDeviation')), drop: numbers(shadow.getAttribute('transform'))[1], dark: Number(shadow.getAttribute('opacity')), rim: Number(svg.querySelector('.fr-rim').getAttribute('stroke-width')), wake: numbers(svg.querySelector('.fr-face').style.filter)[0] ?? 1 },
    marks: zones.slice(cut + 1).filter((zone) => zone !== ghost).flatMap((zone) => parts(svg, zone, fr)),
    ghost: ghost && { moves: moves(ghost), opacity: Number(getComputedStyle(ghost).opacity), marks: parts(svg, ghost, ghost) },
  };
});
`;

async function read() {
  const out = await build({
    stdin: { contents: page, resolveDir: root(FROSTED_SRC), loader: 'tsx' }, bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', logLevel: 'error',
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    const tab = await browser.newPage();
    const errors = [];
    tab.on('pageerror', (error) => errors.push(String(error)));
    await tab.setContent('<body><div id="root"></div></body>');
    await tab.addScriptTag({ content: out.outputFiles[0].text });
    // a few acts finish on a timer even when held
    for (const i of [0, 1]) { await tab.evaluate((at) => window.step(at), i); await tab.waitForTimeout(1200); }
    const icons = await tab.evaluate(() => window.read());
    if (errors.length) throw new Error(errors.join('\n'));
    return icons;
  } finally { await browser.close(); }
}

// ---------- the same parts in every pose ----------
const round = (n, places = 3) => Number(n.toFixed(places)) || 0;
const TURN = Math.PI / 180;
const AS = { translate: ([x, y = 0]) => [1, 0, 0, 1, x, y], rotate: ([a]) => [Math.cos(a * TURN), Math.sin(a * TURN), -Math.sin(a * TURN), Math.cos(a * TURN), 0, 0], scale: ([x, y = x]) => [x, 0, 0, y, 0, 0], skewX: ([a]) => [1, 0, Math.tan(a * TURN), 1, 0, 0] };
const times = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const matrix = (list) => list.reduce((m, [name, ...args]) => { if (!AS[name]) throw new Error(`a move this script doesn't know: ${name}`); return times(m, AS[name](args)); }, [1, 0, 0, 1, 0, 0]);
const still = (list) => matrix(list).every((n, i) => Math.abs(n - (i === 0 || i === 3 ? 1 : 0)) < 1e-3);
const order = (list) => list.map(([name]) => name).join();
/** The same functions doing nothing: moved nowhere, and turned and scaled by nothing about the centres they have. A centre
 *  is what the move after a turn or a scale takes back. */
function idleOf(list) {
  const out = list.map(([name, ...args]) => [name, ...args.map(() => (name === 'scale' ? 1 : 0))]);
  list.forEach(([name], i) => {
    if (name === 'translate' || list[i + 1]?.[0] !== 'translate') return;
    let first = i;
    while (first > 0 && list[first - 1][0] !== 'translate') first--;
    if (first === 0) return;
    const [, x, y = 0] = list[i + 1];
    out[i + 1] = ['translate', x, y];
    out[first - 1] = ['translate', -x, -y];
  });
  return still(out) ? out : undefined;
}
/** One element's moves in every pose, with the same functions in each: a pose that never wrote any gets the ones that do nothing. */
function alignMoves(own, led, where) {
  const filled = own.filter((list) => list.length);
  if (!filled.length) return own;
  const longest = filled.reduce((a, b) => (b.length > a.length ? b : a)), names = order(longest);
  const idle = led.find((list) => order(list) === names && still(list)) ?? idleOf(longest);
  return own.map((list, i) => {
    if (order(list) === names) return list;
    if (still(list) && idle) return idle;
    throw new Error(`${where}: ${POSES[i]} moves by ${order(list) || 'nothing'}, another pose by ${names}`);
  });
}

const LIGHTS = /brightness\(([\d.]+)\)/, SHADOW = /drop-shadow\(rgba\((\d+), (\d+), (\d+), ([\d.]+)\) ([-\d.]+)px ([-\d.]+)px ([-\d.]+)px\)/;
/** The light on a part: how bright it is, and its shadow [x, y, blur, strength], black or white. */
function lightOf(around) {
  const light = { shade: 1, shadow: undefined, glow: false };
  for (const { filter, first } of around) {
    if (filter === 'none') continue;
    light.shade *= Number(LIGHTS.exec(filter)?.[1] ?? 1);
    const shadow = SHADOW.exec(filter);
    if (shadow && first) { light.shadow = [5, 6, 7, 4].map((i) => Number(shadow[i])); light.glow = Number(shadow[1]) > 128; }
  }
  return light;
}

/** One part, read once for each pose: `own` as held, `led` by way of another pose. */
function alignPart(own, led, where) {
  const filled = (key) => own.map((part, i) => part[key] ?? (own.some((other) => other[key]) ? led[i][key] : undefined));
  const name = own[0].around.map(({ cls }) => cls).filter((cls) => cls && !/^(st|fr)-/.test(cls)).at(-1);
  // a path that can't be blended with the others is taken from the second reading when that one can
  const alike = (list) => new Set(plainPaths(list).map(({ commands }) => commands)).size === 1;
  let d = own.map((part) => part.d);
  if (!alike(d)) { const swapped = d.map((path, i) => (i === 0 ? led[0].d : path)); if (alike(swapped)) d = swapped; }
  const around = own[0].around.map((_, level) => alignMoves(own.map((part) => part.around[level].moves), led.map((part) => part.around[level].moves), `${where} ${name ?? ''}`));
  const lights = own.map((part) => lightOf(part.around));
  const shadows = lights.some(({ shadow }) => shadow) ? lights.map(({ shadow }) => shadow ?? [0, 0, 0, 0]) : undefined;
  const level = own.findIndex((part) => part.around.some(({ clip }) => clip));
  const clips = (part) => part.around.find(({ clip }) => clip)?.clip;
  const clip = level < 0 ? undefined : own.map((part, i) => clips(part) ?? clips(led[i]) ?? [0, 0, 24, 24]);
  const dash = filled('dash')?.map((list, i) => list && [list[0], list[1] ?? list[0], own[i].dash ? own[i].offset : led[i].offset]);
  return {
    name, d,
    moves: own.map((_, i) => around.flatMap((lists) => lists[i])),
    opacity: own.map((part) => part.around.reduce((all, { opacity }) => all * opacity, 1)),
    fill: own.map((part) => part.fill), fillOpacity: own.map((part) => part.fillOpacity),
    stroke: own.map((part) => part.stroke), strokeOpacity: own.map((part) => part.strokeOpacity), width: own.map((part) => part.width),
    cap: own[0].cap, join: own[0].join,
    dash: dash.some(Boolean) ? dash : undefined,
    shade: lights.map(({ shade }) => shade), shadow: shadows, glow: lights.some(({ glow }) => glow) || undefined,
    clip,
  };
}

/** Four values, or one where they are all alike; the usual value is left out. */
function pack(values, usual) {
  if (!values) return undefined;
  const tidy = JSON.parse(JSON.stringify(values, (_, value) => (typeof value === 'number' ? round(value, 4) : value)));
  const first = JSON.stringify(tidy[0]);
  if (!tidy.every((value) => JSON.stringify(value) === first)) return { rest: tidy[0], hover: tidy[1], press: tidy[2], selected: tidy[3] };
  return first === JSON.stringify(usual) ? undefined : tidy[0];
}
const packPart = (part) => ({
  name: part.name, d: pack(part.d), moves: pack(part.moves, []), opacity: pack(part.opacity, 1),
  fill: pack(part.fill, 'none'), fillOpacity: pack(part.fillOpacity, 1), stroke: pack(part.stroke, 'none'), strokeOpacity: pack(part.strokeOpacity, 1), width: pack(part.width, 0),
  cap: part.cap === 'butt' ? undefined : part.cap, join: part.join === 'miter' ? undefined : part.join,
  dash: pack(part.dash), shade: pack(part.shade, 1), shadow: pack(part.shadow), glow: part.glow, clip: pack(part.clip),
});

const readings = await read();
const by = new Map();
for (const reading of readings) by.set(reading.name, { ...by.get(reading.name), [reading.key]: reading });
const notes = [];
const icons = {};
for (const { name } of FROSTED) {
  const found = by.get(name);
  if (!found) throw new Error(`${name} was not drawn`);
  const led = POSES.map((pose) => found[`${pose}+`]);
  const own = POSES.map((pose) => found[pose]);
  // an act that adds parts of its own has none of them until it first runs: its rest is the one it comes back to
  if (own[0].back.length !== own[1].back.length || own[0].marks.length !== own[1].marks.length) { own[0] = led[0]; notes.push(`${name}: rest read after a hover`); }
  const list = (zone) => own[0][zone].map((_, i) => alignPart(own.map((pose) => pose[zone][i]), led.map((pose) => pose[zone][i]), `${name} ${zone} ${i}`));
  const glass = alignPart(own.map((pose) => pose.glass), led.map((pose) => pose.glass), `${name} glass`);
  const marks = list('marks');
  for (const [icon, mark, degrees] of TURNS) if (icon === name) for (const part of marks) if (part.name === mark) part.moves[3] = part.moves[3].map(([fn, ...args]) => (fn === 'rotate' ? [fn, args[0] + degrees] : [fn, ...args]));
  const ghost = own[0].ghost && {
    moves: pack(alignMoves(own.map((pose) => pose.ghost.moves), led.map((pose) => pose.ghost.moves), `${name} ghost`), []), opacity: pack(own.map((pose) => pose.ghost.opacity), 1),
    marks: own[0].ghost.marks.map((_, i) => packPart(alignPart(own.map((pose) => pose.ghost.marks[i]), led.map((pose) => pose.ghost.marks[i]), `${name} ghost ${i}`))),
  };
  icons[name] = {
    back: list('back').map(packPart),
    glass: { d: pack(glass.d), moves: pack(glass.moves, []), ...Object.fromEntries([['blur', 1.6], ['drop', 0.8], ['dark', 0.14], ['rim', 1.3], ['wake', 1]].map(([key, usual]) => [key, pack(own.map((pose) => pose.light[key]), usual)])) },
    marks: marks.map(packPart),
    ghost,
  };
  for (const part of [...list('back'), ...marks, glass]) if (new Set(plainPaths(part.d).map(({ commands }) => commands)).size > 1) notes.push(`${name}: ${part.name ?? 'the glass'} has other path commands in another pose, so it swaps`);
}
writeFileSync(root(BAKE), `{
"$comment": "Written by scripts/bake-frosted.mjs (npm run frosted:bake): every frosted icon in every pose, read from the page. Do not edit.",
"sources": "${sourcesHash()}",
"icons": {
${Object.entries(icons).map(([name, icon]) => `"${name}": ${JSON.stringify(icon)}`).join(',\n')}
}
}
`);
console.log(`frosted icons: ${Object.keys(icons).length} read into ${BAKE}`);
for (const note of notes) console.log(`  ${note}`);
