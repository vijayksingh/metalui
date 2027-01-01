// icons/src/frosted.mjs (names, words) + icons/src/frosted-poses.json (every icon in every pose) + tones.ts → what
// MetalFrostedIcon draws from: the names and tones as Swift, and Resources/MetalFrosted.generated.txt, a line an icon.
//
// frosted-poses.json is read from the icons in a browser (npm run frosted:bake). This script only says when that file is
// older than the icons; it can't make a new one.
import { existsSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { CATEGORIES, FROSTED } from '../packages/metalui/icons/src/frosted.mjs';
import { emit, finish, root } from './lib/emit.mjs';
import { BAKE, FROSTED_SRC, POSES, plainPaths, sourcesHash } from './lib/frosted.mjs';

const CHECK = process.argv.includes('--check');
const again = 'Run `npm run frosted:bake` and then `npm run generate`, and commit what they write.';
if (!existsSync(root(BAKE))) throw new Error(`${BAKE} is missing. ${again}`);
const bake = JSON.parse(readFileSync(root(BAKE), 'utf8'));
const unread = FROSTED.filter((icon) => !bake.icons[icon.name]).map((icon) => icon.name);
const stale = bake.sources !== sourcesHash();
if (unread.length || stale) {
  const what = unread.length ? `no poses for ${unread.join(', ')}` : 'the glyphs, draw.tsx or kit.ts have changed since the poses were read';
  console.error(`frosted icons for SwiftUI: OUT OF DATE, ${what}. ${again}`);
  if (CHECK) process.exit(1);
}

// ---------- the same commands in every pose ----------
const four = (value, usual) => {
  const given = value === undefined ? usual : value;
  const posed = given !== null && typeof given === 'object' && !Array.isArray(given) && 'rest' in given;
  return POSES.map((pose) => structuredClone(posed ? given[pose] : given));
};
const SIZE = { M: 2, L: 2, C: 6, Z: 0 };
const same = (list) => list.every((path) => path.commands === list[0].commands);
/** A path as its steps: [command, ...numbers]. */
const steps = ({ commands, numbers }) => { let at = 0; return [...commands].map((command) => [command, ...numbers.slice(at, (at += SIZE[command]))]); };
const joined = (list) => ({ commands: list.map(([command]) => command).join(''), numbers: list.flatMap(([, ...numbers]) => numbers) });
const subpaths = (path) => steps(path).reduce((all, step) => { if (step[0] === 'M') all.push([]); all.at(-1)?.push(step); return all; }, []);

/** The shorter path with the straight steps it lacks, waiting in the one place where they have least far to go. */
function lengthened(short, long) {
  const a = steps(short), b = steps(long), extra = b.length - a.length;
  let best = null;
  for (let at = 1; at <= a.length; at++) {
    const from = a[at - 1].slice(-2);
    if (a[at - 1][0] === 'Z') continue;
    const tried = [...a.slice(0, at), ...Array.from({ length: extra }, () => ['L', ...from]), ...a.slice(at)];
    if (tried.some(([command], i) => command !== b[i][0])) continue;
    const way = tried.reduce((sum, step, i) => sum + Math.hypot(...(step.length > 1 ? [step.at(-2) - b[i].at(-2), step.at(-1) - b[i].at(-1)] : [0])), 0);
    if (!best || way < best.way) best = { way, path: joined(tried) };
  }
  return best?.path;
}
/** The path with fewer shapes, and the ones it lacks lying at their own middles, so they grow from there. */
function filledOut(short, long) {
  const a = subpaths(short), b = subpaths(long);
  if (a.length >= b.length || a.some((shape, i) => shape.map(([c]) => c).join() !== b[i].map(([c]) => c).join())) return undefined;
  const seeds = b.slice(a.length).map((shape) => {
    const ends = shape.filter((step) => step.length > 1).map((step) => step.slice(-2)), mid = [0, 1].map((k) => (Math.min(...ends.map((end) => end[k])) + Math.max(...ends.map((end) => end[k]))) / 2);
    return shape.map(([command, ...numbers]) => [command, ...numbers.map((_, i) => mid[i % 2])]);
  });
  return joined([...a, ...seeds].flat());
}
const lengthOf = (path) => {
  let x = 0, y = 0, total = 0;
  for (const [command, ...n] of steps(path)) {
    if (command === 'M') { [x, y] = n; continue; }
    if (command === 'L') { total += Math.hypot(n[0] - x, n[1] - y); [x, y] = n; continue; }
    if (command !== 'C') continue;
    let px = x, py = y;
    for (let i = 1; i <= 24; i++) { const t = i / 24, u = 1 - t, qx = u ** 3 * x + 3 * u * u * t * n[0] + 3 * u * t * t * n[2] + t ** 3 * n[4], qy = u ** 3 * y + 3 * u * u * t * n[1] + 3 * u * t * t * n[3] + t ** 3 * n[5]; total += Math.hypot(qx - px, qy - py); px = qx; py = qy; }
    x = n[4]; y = n[5];
  }
  return total;
};

/** A part's path in the four poses, made to blend where it can. What a pose doesn't draw waits unseen: a line undrawn, a shape clear. */
function blendable(d, part) {
  let paths = plainPaths(d.map((path) => path ?? ''));
  const shown = paths.filter((path) => path.commands);
  if (!shown.length) return null;
  const longest = shown.reduce((a, b) => (b.commands.length > a.commands.length ? b : a));
  // a line's missing strokes can't wait as points: round ends would show them as dots
  const filled = part.stroke.every((paint) => paint === 'none');
  const fitted = paths.map((path) => (!path.commands || path.commands === longest.commands ? path : lengthened(path, longest) ?? (filled ? filledOut(path, longest) : undefined) ?? path));
  if (same(fitted.filter((path) => path.commands))) paths = fitted;
  if (paths.every((path) => path.commands)) return paths;
  const stand = [3, 1, 2, 0].map((i) => paths[i]).find((path) => path.commands), drawn = part.fill.every((paint) => paint === 'none') && !part.dash;
  if (drawn) part.dash = paths.map((path) => { const length = lengthOf(path.commands ? path : stand) + 0.5; return [length, length, path.commands ? 0 : length]; });
  return paths.map((path, i) => { if (path.commands) return path; if (!drawn) part.opacity[i] = 0; return stand; });
}

// ---------- short ----------
const round = (n, places) => Number(Number(n).toFixed(places)) || 0;
/** A path in hundredths of a unit. A line of no length is a dot where its ends are round, and is kept a hundredth long:
 *  one that is a single point isn't drawn at all. */
const text = (path) => {
  const list = steps(path).map(([command, ...numbers]) => [command, ...numbers.map((n) => Math.round(n * 100) || 0)]);
  list.forEach(([command, x, y], i) => {
    const before = list[i - 1], after = list[i + 1]?.[0];
    if (command === 'L' && before[0] === 'M' && before[1] === x && before[2] === y && (!after || after === 'M')) list[i][1] += 1;
  });
  return list.map(([command, ...numbers]) => command + numbers.join(' ')).join('');
};
/** One value, or four where the poses differ. A pose like rest is left empty, unless there is no empty value (null). */
function posed(values, usual, blank = []) {
  const key = values.map((value) => JSON.stringify(value));
  if (key.every((value) => value === key[0])) return key[0] === JSON.stringify(usual) ? undefined : values[0];
  return values.map((value, i) => (i && blank !== null && key[i] === key[0] ? blank : value));
}
const MOVE = { translate: ['t', 3, 0], rotate: ['r', 2, 0], scale: ['s', 4, 1], skewX: ['k', 2, 0] };
/** Moves in the four poses as letters and numbers. Two travels in a row are one, and what does nothing in any pose goes. */
function movesOf(lists) {
  const rows = lists.map((list) => list.map(([name, x, y]) => ({ name, n: name === 'translate' ? [x, y ?? 0] : name === 'scale' ? [x, y ?? x] : [x] })));
  for (let i = 0; i < rows[0].length;) {
    const { name } = rows[0][i], idle = MOVE[name][2];
    if (rows.every((row) => row[i].n.every((n) => Math.abs(n - idle) < 1e-4))) { rows.forEach((row) => row.splice(i, 1)); i = Math.max(0, i - 1); continue; }
    if (name === 'translate' && rows[0][i + 1]?.name === name) { rows.forEach((row) => { const [a, b] = row.splice(i, 2); row.splice(i, 0, { name, n: a.n.map((n, k) => n + b.n[k]) }); }); continue; }
    i++;
  }
  if (!rows[0].length) return {};
  return { m: rows[0].map(({ name }) => MOVE[name][0]).join(''), t: posed(rows.map((row) => row.flatMap(({ name, n }) => n.map((value) => round(value, MOVE[name][1]))))) };
}
/** rgb(1, 2, 3) as one number. */
const hex = (color) => color.match(/\d+/g).slice(0, 3).reduce((all, n) => all * 256 + Number(n), 0);
const PAINTS = { none: 'none', ink: 'ink', dark: 'back', 'rgb(251, 251, 252)': 'light', 'rgb(255, 255, 255)': 'white', 'rgb(205, 208, 214)': 'paper' };
const LINE = 'rgb(75, 75, 77)'; // the sheet's lines are in the tone's upper mark colour, read here in graphite

const swaps = [];
function partOf(baked, where) {
  const part = { opacity: four(baked.opacity, 1), fill: four(baked.fill, 'none'), stroke: four(baked.stroke, 'none'), dash: baked.dash && four(baked.dash) };
  const paths = blendable(four(baked.d, ''), part);
  if (!paths || part.opacity.every((opacity) => opacity < 0.002)) return null;
  if (!same(paths)) swaps.push(`${where}${baked.name ? ` (${baked.name})` : ''}`);
  let gradient;
  const paint = (values) => posed(values.map((value) => {
    if (typeof value === 'string') { const name = PAINTS[value] ?? (value === LINE ? 'line' : undefined); if (!name) throw new Error(`${where}: a colour SwiftUI has no name for: ${value}`); return name; }
    gradient = value; return 'own';
  }), 'none', null);
  const fill = paint(part.fill), stroke = paint(part.stroke);
  const lines = gradient && part.fill.map((value) => (typeof value === 'string' ? gradient.line : value.line).map((n) => round(n, 2)));
  return {
    d: posed(paths.map(text), undefined, ''), ...movesOf(four(baked.moves, [])),
    o: posed(part.opacity.map((n) => [round(n, 3)]), [1]),
    f: fill, fa: posed(four(baked.fillOpacity, 1).map((n) => [round(n, 2)]), [1]),
    s: stroke, sa: posed(four(baked.strokeOpacity, 1).map((n) => [round(n, 2)]), [1]),
    w: stroke ? posed(four(baked.width, 0).map((n) => [round(n, 2)])) : undefined,
    c: stroke && baked.cap === 'round' ? 1 : undefined, j: stroke && baked.join === 'round' ? 1 : undefined,
    a: part.dash && posed(part.dash.map((list) => list.map((n) => round(n, 3)))),
    b: posed(four(baked.shade, 1).map((n) => [round(n, 2)]), [1]),
    h: baked.shadow && posed(four(baked.shadow).map((list) => list.map((n) => round(n, 2)))), g: baked.glow ? 1 : undefined,
    k: baked.clip && (baked.clip === 'glass' ? 1 : undefined), q: baked.clip && baked.clip !== 'glass' ? posed(four(baked.clip).map((list) => list.map((n) => round(n, 2)))) : undefined,
    l: lines && posed(lines), z: gradient?.stops.map(([at, color, alpha]) => [at, hex(color), alpha]),
  };
}

/** Whether selecting turns something by half a turn or more, which needs the longer spring. */
const turnsFar = (list) => list.some(({ m = '', t }) => {
  if (!m.includes('r') || !Array.isArray(t?.[0]) || !t[3].length) return false;
  let at = 0;
  return [...m].some((move) => { const i = at; at += move === 't' || move === 's' ? 2 : 1; return move === 'r' && Math.abs(t[3][i] - t[0][i]) >= 180; });
});

/** How far anything reaches past the 24 grid in any pose, with room for a shadow and a spring's overshoot. */
function roomOf(list) {
  let over = 0;
  for (const { d, m = '', t, w, h } of list) {
    for (let pose = 0; pose < 4; pose++) {
      const pick = (value, flat) => { if (value === undefined) return undefined; if (flat(value)) return value; const own = value[pose]; return own.length ? own : value[0]; };
      const numbers = pick(t, (value) => typeof value[0] === 'number') ?? [], wide = (pick(w, (value) => typeof value[0] === 'number')?.[0] ?? 0) / 2, soft = h ? 1.5 : 0;
      let at = 0, a = [1, 0, 0, 1, 0, 0];
      for (const op of m) {
        const x = numbers[at++], y = op === 't' || op === 's' ? numbers[at++] : 0, r = x * Math.PI / 180;
        const b = op === 't' ? [1, 0, 0, 1, x, y] : op === 's' ? [x, 0, 0, y, 0, 0] : op === 'r' ? [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0] : [1, 0, Math.tan(r), 1, 0, 0];
        a = [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
      }
      const n = (pick(d, (value) => typeof value === 'string').match(/-?\d+/g) ?? []).map((value) => value / 100);
      for (let i = 0; i < n.length; i += 2) for (const v of [a[0] * n[i] + a[2] * n[i + 1] + a[4], a[1] * n[i] + a[3] * n[i + 1] + a[5]]) over = Math.max(over, wide + soft - v, v + wide + soft - 24);
    }
  }
  return Math.ceil(over + 2);
}

const lines = [];
for (const { name } of FROSTED) {
  const baked = bake.icons[name];
  if (!baked) continue;
  const glass = blendable(four(baked.glass.d), { opacity: [1, 1, 1, 1], fill: ['glass'], stroke: ['none'] });
  if (!same(glass)) swaps.push(`${name}'s glass`);
  const icon = {
    b: baked.back.map((part, i) => partOf(part, `${name} back ${i}`)).filter(Boolean),
    g: {
      d: posed(glass.map(text), undefined, ''), ...movesOf(four(baked.glass.moves, [])),
      v: posed(POSES.map((_, i) => [['blur', 1.6], ['drop', 0.8], ['dark', 0.14], ['rim', 1.3], ['wake', 1]].map(([key, usual]) => round(four(baked.glass[key], usual)[i], 3)))),
    },
    i: baked.marks.map((part, i) => partOf(part, `${name} mark ${i}`)).filter(Boolean),
    x: baked.ghost && { ...movesOf(four(baked.ghost.moves, [])), o: posed(four(baked.ghost.opacity, 1).map((n) => [round(n, 3)]), [1]), i: baked.ghost.marks.map((part, i) => partOf(part, `${name} ghost ${i}`)).filter(Boolean) },
  };
  // the ghost's own moves come on top of its parts'; they are small, so its parts count where they lie
  icon.r = roomOf([...icon.b, { ...icon.g, h: 1, w: undefined }, ...icon.i, ...(icon.x ? icon.x.i.map((part) => ({ ...part, m: icon.x.m, t: icon.x.t })) : [])]);
  if (turnsFar([...icon.b, icon.g, ...icon.i])) icon.u = 1;
  lines.push(`${name}\t${JSON.stringify(icon)}`);
}
emit('swift/Sources/MetalUI/Resources/MetalFrosted.generated.txt', `${lines.join('\n')}\n`);

// ---------- names and tones ----------
const FROM = 'Generated by scripts/build-frosted-swift.mjs from icons/src/frosted.mjs and icons/frosted/tones.ts. Do not edit.';
const RESERVED = new Set(['as', 'break', 'case', 'catch', 'class', 'continue', 'default', 'defer', 'do', 'else', 'enum', 'extension', 'fallthrough', 'false', 'for', 'func', 'guard', 'if', 'import', 'in', 'init', 'internal', 'is', 'let', 'nil', 'operator', 'private', 'protocol', 'public', 'repeat', 'rethrows', 'return', 'self', 'static', 'struct', 'subscript', 'super', 'switch', 'throw', 'throws', 'true', 'try', 'typealias', 'var', 'where', 'while']);
const camel = (name) => name.replace(/-(\w)/g, (_, char) => char.toUpperCase());
const word = (name) => (RESERVED.has(camel(name)) ? `\`${camel(name)}\`` : camel(name));
const q = (words) => `"${words.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
const out = await build({ entryPoints: [root(FROSTED_SRC, 'tones.ts')], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error' });
const { TONES } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
const pair = ([top, bottom]) => `(0x${top.slice(1).toUpperCase()}, 0x${bottom.slice(1).toUpperCase()})`;

emit('swift/Sources/MetalUI/Icons/MetalFrosted.generated.swift', `// ${FROM}

/// The frosted icons: a dark shape behind a sheet of frosted glass. Draw one with \`MetalFrostedIcon\`.
public enum MetalFrostedIconName: String, CaseIterable, Sendable {
${FROSTED.map((icon) => `    case ${word(icon.name)} = ${q(icon.name)}`).join('\n')}

    /// The icon's name as a person reads it.
    public var label: String {
        switch self {
${FROSTED.map((icon) => `        case .${word(icon.name)}: return ${q(icon.label)}`).join('\n')}
        }
    }

    public var category: MetalFrostedCategory {
        switch self {
${Object.keys(CATEGORIES).map((key) => `        case ${FROSTED.filter((icon) => icon.category === key).map((icon) => `.${word(icon.name)}`).join(', ')}: return .${word(key)}`).join('\n')}
        }
    }

    /// Other words a person might search for.
    public var keywords: [String] {
        switch self {
${FROSTED.map((icon) => `        case .${word(icon.name)}: return [${icon.keywords.map(q).join(', ')}]`).join('\n')}
        }
    }
}

/// What a frosted icon is for.
public enum MetalFrostedCategory: String, CaseIterable, Sendable {
${Object.keys(CATEGORIES).map((key) => `    case ${word(key)} = ${q(key)}`).join('\n')}

    public var label: String {
        switch self {
${Object.entries(CATEGORIES).map(([key, label]) => `        case .${word(key)}: return ${q(label)}`).join('\n')}
        }
    }
}

extension MetalFrostedTone {
${Object.entries(TONES).map(([name, tone]) => `    public static let ${word(name)} = MetalFrostedTone(back: ${pair(tone.back)}, mark: ${pair(tone.mark)})`).join('\n')}

    /// Every tone with its name, in the order they are shown.
    public static let all: [(name: String, tone: MetalFrostedTone)] = [
${Object.keys(TONES).map((name) => `        (${q(name)}, .${word(name)}),`).join('\n')}
    ]
}
`);
if (process.argv.includes('--verbose')) console.log(`  these swap part-way instead of changing shape: ${swaps.join('; ') || 'none'}`);
finish(`frosted icons for SwiftUI (${lines.length})`);
