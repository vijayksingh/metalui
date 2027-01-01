// Shared by bake-frosted.mjs (reads the icons in a browser) and build-frosted-swift.mjs (writes the Swift data):
// which files the bake is made from, and the paths as numbers two poses can be blended by.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { FROSTED } from '../../packages/metalui/icons/src/frosted.mjs';
import { root } from './emit.mjs';

export const FROSTED_SRC = 'packages/metalui/src/icons/frosted';
export const BAKE = 'packages/metalui/icons/src/frosted-poses.json';
export const POSES = ['rest', 'hover', 'press', 'selected'];

/** A mark for the sources a bake is made from: the drawing, the kit, every glyph, and which file each name is drawn by. */
export function sourcesHash() {
  const files = ['draw.tsx', 'kit.ts', 'shapes.ts', 'time.ts', ...readdirSync(root(FROSTED_SRC, 'glyphs')).filter((file) => file.endsWith('.ts')).sort().map((file) => `glyphs/${file}`)];
  const hash = createHash('sha256');
  for (const file of files) hash.update(`${file}\n${readFileSync(root(FROSTED_SRC, file), 'utf8').replace(/\r\n/g, '\n')}\n`);
  for (const icon of FROSTED) hash.update(`${icon.name} ${icon.file} ${icon.export}\n`);
  return hash.digest('hex').slice(0, 16);
}

// ---------- paths ----------
const ARGS = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

/** Path data as absolute M, L, C, A and Z. An arc keeps its radii and where it starts, so two arcs can be split alike later. */
export function parsePath(d) {
  const text = String(d ?? '');
  let at = 0, command = '', x = 0, y = 0, startX = 0, startY = 0, control = null;
  const out = [];
  const skip = () => { while (at < text.length && /[\s,]/.test(text[at])) at++; };
  const number = () => { skip(); const match = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/.exec(text.slice(at, at + 40)); if (!match) throw new Error(`a number is missing at ${at} in ${text.slice(0, 80)}`); at += match[0].length; return Number(match[0]); };
  const flag = () => { skip(); const value = text[at++]; if (value !== '0' && value !== '1') throw new Error(`an arc flag is missing in ${text.slice(0, 80)}`); return Number(value); };
  const quad = (qx, qy, ex, ey) => { out.push(['C', x + (qx - x) * 2 / 3, y + (qy - y) * 2 / 3, ex + (qx - ex) * 2 / 3, ey + (qy - ey) * 2 / 3, ex, ey]); control = ['q', qx, qy]; x = ex; y = ey; };
  for (skip(); at < text.length; skip()) {
    if (/[a-zA-Z]/.test(text[at])) command = text[at++];
    else if (command === 'M') command = 'L';
    else if (command === 'm') command = 'l';
    const kind = command.toLowerCase(), relative = command === kind;
    if (!(kind in ARGS)) throw new Error(`unknown path command ${command} in ${text.slice(0, 80)}`);
    const n = kind === 'a' ? [number(), number(), number(), flag(), flag(), number(), number()] : Array.from({ length: ARGS[kind] }, number);
    const dx = relative ? x : 0, dy = relative ? y : 0;
    if (kind === 'm') { x = n[0] + dx; y = n[1] + dy; startX = x; startY = y; out.push(['M', x, y]); control = null; }
    else if (kind === 'l') { x = n[0] + dx; y = n[1] + dy; out.push(['L', x, y]); control = null; }
    else if (kind === 'h') { x = n[0] + dx; out.push(['L', x, y]); control = null; }
    else if (kind === 'v') { y = n[0] + dy; out.push(['L', x, y]); control = null; }
    else if (kind === 'c') { out.push(['C', n[0] + dx, n[1] + dy, n[2] + dx, n[3] + dy, n[4] + dx, n[5] + dy]); control = ['c', n[2] + dx, n[3] + dy]; x = n[4] + dx; y = n[5] + dy; }
    else if (kind === 's') { const [cx, cy] = control?.[0] === 'c' ? [2 * x - control[1], 2 * y - control[2]] : [x, y]; out.push(['C', cx, cy, n[0] + dx, n[1] + dy, n[2] + dx, n[3] + dy]); control = ['c', n[0] + dx, n[1] + dy]; x = n[2] + dx; y = n[3] + dy; }
    else if (kind === 'q') quad(n[0] + dx, n[1] + dy, n[2] + dx, n[3] + dy);
    else if (kind === 't') { const [qx, qy] = control?.[0] === 'q' ? [2 * x - control[1], 2 * y - control[2]] : [x, y]; quad(qx, qy, n[0] + dx, n[1] + dy); }
    else if (kind === 'a') { out.push(['A', n[0], n[1], n[2], n[3], n[4], n[5] + dx, n[6] + dy, x, y]); x = n[5] + dx; y = n[6] + dy; control = null; }
    else { out.push(['Z']); x = startX; y = startY; control = null; }
  }
  return out;
}

/** An arc's centre, radii and angles (SVG 2, appendix B.2.4), or null where it is a straight line. */
function arcOf([, rx0, ry0, turn, large, sweep, ex, ey, sx, sy]) {
  let rx = Math.abs(rx0), ry = Math.abs(ry0);
  if (!rx || !ry || (sx === ex && sy === ey)) return null;
  const phi = turn * Math.PI / 180, cos = Math.cos(phi), sin = Math.sin(phi);
  const hx = (sx - ex) / 2, hy = (sy - ey) / 2, px = cos * hx + sin * hy, py = -sin * hx + cos * hy;
  const grow = (px * px) / (rx * rx) + (py * py) / (ry * ry);
  if (grow > 1) { rx *= Math.sqrt(grow); ry *= Math.sqrt(grow); }
  const under = rx * rx * py * py + ry * ry * px * px;
  const factor = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, rx * rx * ry * ry - under) / under);
  const qx = factor * rx * py / ry, qy = -factor * ry * px / rx;
  const from = Math.atan2((py - qy) / ry, (px - qx) / rx);
  let by = Math.atan2((-py - qy) / ry, (-px - qx) / rx) - from;
  if (!sweep && by > 0) by -= 2 * Math.PI;
  if (sweep && by < 0) by += 2 * Math.PI;
  return { rx, ry, cos, sin, cx: cos * qx - sin * qy + (sx + ex) / 2, cy: sin * qx + cos * qy + (sy + ey) / 2, from, by };
}
const pieces = (arc) => (arc ? Math.max(1, Math.ceil(Math.abs(arc.by) / (Math.PI / 2) - 1e-6)) : 1);

/** An arc as `count` curves. */
function curves(command, count) {
  const arc = arcOf(command), [, , , , , , ex, ey, sx, sy] = command;
  if (!arc) return Array.from({ length: count }, (_, i) => { const at = (t) => [sx + (ex - sx) * t, sy + (ey - sy) * t]; return [...at((i + 1 / 3) / count), ...at((i + 2 / 3) / count), ...at((i + 1) / count)]; });
  const step = arc.by / count, reach = 4 / 3 * Math.tan(step / 4);
  const place = (x, y) => [arc.cos * x - arc.sin * y + arc.cx, arc.sin * x + arc.cos * y + arc.cy];
  return Array.from({ length: count }, (_, i) => {
    const a = arc.from + step * i, b = a + step;
    return [
      ...place(arc.rx * (Math.cos(a) - reach * Math.sin(a)), arc.ry * (Math.sin(a) + reach * Math.cos(a))),
      ...place(arc.rx * (Math.cos(b) + reach * Math.sin(b)), arc.ry * (Math.sin(b) - reach * Math.cos(b))),
      ...(i === count - 1 ? [ex, ey] : place(arc.rx * Math.cos(b), arc.ry * Math.sin(b))),
    ];
  });
}

/** Several path strings as M, L, C and Z only: each { commands, numbers }. Where the strings have the same commands,
 *  an arc is split into as many curves in each of them, so their numbers pair up one to one. */
export function plainPaths(list) {
  const parsed = list.map(parsePath);
  const kinds = parsed.map((path) => path.map((command) => command[0]).join(''));
  const alike = kinds.every((kind) => kind === kinds[0]);
  return parsed.map((path) => {
    let commands = '';
    const numbers = [];
    path.forEach((command, i) => {
      if (command[0] !== 'A') { commands += command[0]; numbers.push(...command.slice(1)); return; }
      const count = alike ? Math.max(...parsed.map((other) => pieces(arcOf(other[i])))) : pieces(arcOf(command));
      for (const curve of curves(command, count)) { commands += 'C'; numbers.push(...curve); }
    });
    return { commands, numbers };
  });
}
