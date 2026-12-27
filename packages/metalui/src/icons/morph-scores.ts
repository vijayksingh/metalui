// Choreography for the glyph pairs a product really switches between (docs/MORPH.md, E11 and E12).
//
// The planner in morph.ts can turn any glyph into any other. A score is for a pair that has a story
// of its own: an eye closes, a sun is eclipsed, dots swing round each other. Every shape on the way
// is drawn here on purpose, so there is no frame nobody has looked at.
//
// A score draws the pair at u: 0 is the first glyph and 1 is the second. The other direction plays
// the same score backwards, so a change interrupted half way returns through the same shapes. Its
// easings are therefore even at both ends; the spring that moves u gives the start and the landing.
//
// Two ways depth is drawn, and no others. A body never tilts or skews.
//   arc    a dot or a small part swings round, larger as it comes toward you and smaller behind
//   turn   the whole glyph turns about an upright (or level) axis, like a card on a pin

import type { MorphFrame, MorphPart, Point } from './morph';

/** Draws a pair at u, 0 (the first glyph) to 1 (the second). */
export type MorphScore = (u: number) => MorphFrame;
type Make = (a: MorphFrame, b: MorphFrame) => MorphScore;

// ---------- drawing ----------

const C = 12, TAU = 2 * Math.PI, RAD = Math.PI / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixPt = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** An even ease from a to b of the score. */
const during = (u: number, a: number, b: number) => { const x = clamp((u - a) / (b - a)); return x * x * (3 - 2 * x); };
const polar = (r: number, deg: number, c: Point = [C, C]): Point => [c[0] + r * Math.cos(deg * RAD), c[1] + r * Math.sin(deg * RAD)];
const arc = (c: Point, r: number, from: number, to: number, n = 48): Point[] => Array.from({ length: n + 1 }, (_, i) => polar(r, mix(from, to, i / n), c));

const part = (points: Point[], weight: number, more: Partial<MorphPart> = {}): MorphPart =>
  ({ points, closed: false, holes: [], weight, tint: 0, solid: 0, opacity: 1, corners: [], bead: points.length === 1, body: false, behind: [], inside: [], ...more });
const line = (a: Point, b: Point, weight: number, more?: Partial<MorphPart>) => part([a, b], weight, more);
const dot = (p: Point, size: number, more?: Partial<MorphPart>) => part([p], size, more);
/** The glyph's wire weight, whatever MorphIcon was given: its thinnest wire that isn't a dot. */
const wire = (frame: MorphFrame) => frame.find((p) => !p.bead && p.weight > 0)?.weight ?? 1.7;
/** A quadratic curve, the way the eye's lids are drawn. */
const curve = (a: Point, k: Point, b: Point, n = 24): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t; return [s * s * a[0] + 2 * s * t * k[0] + t * t * b[0], s * s * a[1] + 2 * s * t * k[1] + t * t * b[1]]; });
/** A point on a swing through the air: a cubic curve. */
const swing = (a: Point, b: Point, c: Point, d: Point, t: number): Point => { const s = 1 - t, k = (i: 0 | 1) => s * s * s * a[i] + 3 * s * s * t * b[i] + 3 * s * t * t * c[i] + t * t * t * d[i]; return [k(0), k(1)]; };

// ---------- eye → shut eye ----------

/* The upper lid comes down over the iris and the lower lid rises to meet it. Three lashes swing out
 * from under the lid as it lands. */
const LASHES = [{ t: 0.5, x: 0, y: 3 }, { t: 0.2, x: -1.55, y: 2.57 }, { t: 0.8, x: 1.55, y: 2.57 }];
const eye: Make = (a) => {
  const w = wire(a), lid = a[0], iris = a[1];
  return (u) => {
    const drop = during(u, 0, 0.66), rise = during(u, 0.08, 0.66), end = mix(12, 10, rise);
    const upper = curve([3.5, end], [C, mix(1.5, 18.6, drop)], [20.5, end]), lower = curve([3.5, end], [C, mix(22.5, 18.6, rise)], [20.5, end]);
    const frame: MorphFrame = [part([...upper, ...lower.slice(1, -1).reverse()], w, { closed: true, body: true, tint: lid.tint * (1 - drop) })];
    // The iris looks down a little as the lid takes it, and is only ever seen between the lids.
    if (drop < 0.97) frame.push(part(arc([C, 12 + 1.4 * rise], 2.6, 0, 360).slice(0, -1), w, { closed: true, body: true, tint: iris.tint, inside: [{ part: 0, r: w / 2 }] }));
    LASHES.forEach(({ t, x, y }, i) => {
      const out = during(u, 0.52 + i * 0.05, 0.9 + i * 0.05);
      if (out <= 0) return;
      const root = upper[Math.round(t * 24)];
      // Foreshortened as it swings toward you: short first, then its full length.
      frame.push(line(root, [root[0] + x * out, root[1] + y * out], w));
    });
    return frame;
  };
};

// ---------- sun → moon ----------

/** A disc with a round bite out of it, or the whole disc while the bite is still clear of it. */
function bitten(c: Point, R: number, d: Point, r: number): Point[] {
  const dx = d[0] - c[0], dy = d[1] - c[1], D = Math.hypot(dx, dy), axis = Math.atan2(dy, dx) / RAD;
  if (D >= R + r - 0.01) return arc(c, R, axis, axis + 360, 88).slice(0, -1);
  const x = (D * D + R * R - r * r) / (2 * D), h = Math.sqrt(Math.max(0, R * R - x * x));
  const alpha = Math.atan2(h, x) / RAD, beta = Math.atan2(h, D - x) / RAD;
  return [...arc(c, R, axis + alpha, axis + 360 - alpha, 64), ...arc(d, r, axis + 180 + beta, axis + 180 - beta, 24).slice(1, -1)];
}
/* An eclipse. The rays draw in one after another, turning with the disc as it grows, and the night
 * swings in over it from the top right. */
const sun: Make = (a) => {
  const w = wire(a);
  return (u) => {
    const grow = during(u, 0.1, 0.72), R = mix(3.8, 8, grow), cover = during(u, 0.1, 1);
    // The bite follows an arc: it comes from above and settles at the top right.
    const night = polar(mix(8 + 5.657 + 1.4, 5.657, cover), mix(-96, -45, cover));
    const frame: MorphFrame = [part(bitten([C, C], R, night, 5.657), w, { closed: true, body: true, tint: a[0].tint })];
    for (let i = 0; i < 8; i++) {
      const go = during(u, i * 0.014, 0.26 + i * 0.014);
      const inner = Math.max(R, mix(i % 2 ? 6.79 : 6.7, R, go)), outer = Math.max(R, mix(i % 2 ? 9.05 : 9, R, Math.min(1, go * 1.15)));
      if (outer - R < 0.35) continue;
      const deg = -90 + i * 45 + 40 * go;
      frame.push(line(polar(inner, deg), polar(outer, deg), w * mix(1, 0.6, go)));
    }
    return frame;
  };
};

// ---------- three dots → a cross ----------

/* The outer dots go round the middle one, one in front and one behind, on an orbit that comes round to
 * face you. The arms of the cross grow out of the middle dot, turning with them, and meet each dot
 * where it lands: it is that arm's tip. The icon keeps its width all the way. */
const dots: Make = (a, b) => {
  const w = wire(b), d = a[0].weight, half = 4.8 * Math.SQRT2;
  return (u) => {
    const s = during(u, 0, 1), deep = Math.sin(Math.PI * during(u, 0, 0.8)), reach = (late: number) => during(u, 0.26 + late, 0.8 + late);
    const R = mix(6.4, half, s), face = mix(0.5, 1, during(u, 0.1, 0.9)), deg = mix(180, 45, s);
    // A place on the orbit, seen as far round to face you as it has come.
    const on = (r: number, turn: number): Point => [C + r * Math.cos((deg + turn) * RAD), C + r * face * Math.sin((deg + turn) * RAD)];
    const size = mix(d, w, during(u, 0.3, 0.78));
    const near = dot(on(R, 0), size * (1 + 0.26 * deep)), far = dot(on(R, 180), size * (1 - 0.3 * deep), { opacity: 1 - 0.35 * deep });
    // The arm the dots will land on opens first, then the one across it.
    const arms = [0, 90].flatMap((turn) => { const r = R * reach(turn / 900); return r > 0 ? [line(on(-r, turn), on(r, turn), w)] : []; });
    return [far, ...arms, dot([C, C], mix(d, w, during(u, 0.4, 0.75))), near];
  };
};

// ---------- synced → offline → failed ----------

const RING = 7.6, DOCK = 7.594, AWAY = 9.9;
/** The sync ring, open by `gap` degrees each side of its dock at the top right. */
const ring = (gap: number, w: number) => part(arc([C, C], RING, -45 + gap, 315 - gap, 72), w);
/* The satellite comes in through the ring's gap, goes once round the core (toward you along the
 * bottom, away over the top) and out again to where it stops. It is smaller inside, so it touches
 * neither the core nor the ring. Coming back it does the same and docks. */
const orbit: Make = (a, b) => {
  const w = wire(a), core = a[0], out = b[0], size = a[2].weight, small = b[2].weight, TRACK = 4.42;
  return (u) => {
    const inward = during(u, 0, 0.24) - during(u, 0.76, 1), round = during(u, 0.1, 0.9), z = Math.sin(TAU * round);
    const p = polar(mix(mix(DOCK, AWAY, during(u, 0.5, 1)), TRACK, inward), -45 + 360 * round);
    return [
      dot([C, C], core.weight, { opacity: mix(core.opacity, out.opacity, during(u, 0.35, 0.8)) }),
      ring(mix(27, 42, during(u, 0, 0.5)), w),
      dot(p, mix(size, small, during(u, 0.5, 1)) * mix(1, 0.8, inward) * (1 + 0.2 * z), { opacity: 1 - 0.35 * Math.max(0, -z) }),
    ];
  };
};
/** How far a ring is open each side of its dock, read from where its wire starts. */
const gapOf = (p: MorphPart) => Math.atan2(p.points[0][1] - C, p.points[0][0] - C) / RAD + 45;
/* The satellite swings in and becomes the mark's stem, while the core drops to become its point. It starts
 * from wherever the satellite is, so it also takes over from an orbit cut short. */
const fault: Make = (a, b) => {
  const w = wire(a), core = a[0], sat = a[2], from = sat.points[0], gap = gapOf(a[1]), point = b.find((p) => p.bead)!;
  return (u) => {
    const fall = during(u, 0, 0.5), fly = during(u, 0.06, 0.66), draw = during(u, 0.58, 1), deep = Math.sin(Math.PI * fly);
    // In through the ring's gap, round to the left, and back to the middle.
    const at = swing(from, [14.4, 7.6], [6.4, 6.6], [C, 10.7], fly);
    const thick = mix(mix(sat.weight, 2.4, fly), w, draw) * (1 + 0.22 * deep);
    return [
      ring(mix(gap, 27, during(u, 0.2, 0.9)), w),
      dot([C, mix(C, 15.7, fall)], mix(core.weight, point.weight, fall), { opacity: mix(core.opacity, 1, fall) }),
      line([at[0], at[1] - 2.1 * draw], [at[0], at[1] + 2.1 * draw + 0.001], thick, { opacity: mix(sat.opacity, 1, during(u, 0, 0.3)) }),
    ];
  };
};

// ---------- information → a warning ----------

/** How far a closed outline is from the middle of the icon, `deg` round from the right. */
function reachOf(outline: Point[], deg: number): number {
  const [dx, dy] = polar(1, deg, [0, 0]);
  let best = 0;
  for (let i = 0; i < outline.length; i++) {
    const [ax, ay] = outline[i], [bx, by] = outline[(i + 1) % outline.length], ex = bx - ax, ey = by - ay, det = dx * ey - dy * ex;
    if (Math.abs(det) < 1e-9) continue;
    const t = ((ax - C) * ey - (ay - C) * ex) / det, k = ((ax - C) * dy - (ay - C) * dx) / det;
    if (t > best && k >= -1e-6 && k <= 1 + 1e-6) best = t;
  }
  return best;
}
/* An i and an exclamation mark are one mark, the other way up. The mark turns over inside the body
 * while the body squares its shoulders into the triangle. */
const invert: Make = (a, b) => {
  const w = wire(a), N = 144, angles = Array.from({ length: N }, (_, i) => -90 + (360 * i) / N);
  const from = angles.map((d) => reachOf(a[0].points, d)), to = angles.map((d) => reachOf(b[0].points, d));
  const [serif, top, foot, tail] = a[2].points, m = 12.3;
  return (u) => {
    const body = during(u, 0, 0.9), s = during(u, 0.04, 1), pull = 1 - during(u, 0, 0.45);
    // A little smaller while it is across, so it clears the triangle's sides.
    const k = 1 - 0.12 * Math.sin(Math.PI * s);
    const over = (p: Point): Point => { const co = Math.cos(Math.PI * s), si = Math.sin(Math.PI * s), x = (p[0] - C) * k, y = (p[1] - m) * k; return [C + x * co - y * si, m + x * si + y * co]; };
    // Where each end of the stem has to be before the turn, so that it lands on the new mark.
    const T: Point = [C, mix(top[1], 2 * m - b[1].points[1][1], s)], F: Point = [C, mix(foot[1], 2 * m - b[1].points[0][1], s)];
    const stem = [...(pull > 0.02 ? [[C + (serif[0] - C) * pull, T[1]] as Point] : []), T, F, ...(pull > 0.02 ? [[C + (tail[0] - C) * pull, F[1]] as Point] : [])];
    return [
      part(angles.map((d, i) => polar(mix(from[i], to[i], body), d)), w, { closed: true, body: true, tint: mix(a[0].tint, b[0].tint, body) }),
      dot(over([C, mix(a[1].points[0][1], 2 * m - b[2].points[0][1], s)]), mix(a[1].weight, b[2].weight, s)),
      part(stem.map(over), w),
    ];
  };
};

// ---------- a mark on a body that stands still ----------

const isUpright = (p: MorphPart) => p.points.length === 2 && Math.abs(p.points[0][0] - p.points[1][0]) < 0.01 && Math.abs(p.points[0][1] - p.points[1][1]) > 3;
const middle = (p: MorphPart) => mixPt(p.points[0], p.points[1], 0.5);
const half = (p: MorphPart) => Math.hypot(p.points[1][0] - p.points[0][0], p.points[1][1] - p.points[0][1]) / 2;
/** A stroke of `length` each way about its middle. */
const spoke = (p: MorphPart, deg: number, length: number, weight = p.weight) => line(polar(-length, deg, middle(p)), polar(length, deg, middle(p)), weight);
/** The plus makes a quarter turn: its upright lies down as the minus, and its bar draws in as it goes.
 *  The two stay square to each other all the way. */
const quarter: Make = (a, b) => {
  const upright = a.find(isUpright)!, bar = b[b.length - 1], body = b.slice(0, -1);
  return (u) => {
    const s = during(u, 0, 1), left = half(bar) * (1 - during(u, 0.05, 0.8));
    return [...body, ...(left > 0.05 ? [spoke(bar, 90 * s, left)] : []), spoke(upright, -90 + 90 * s, half(upright))];
  };
};
/** The lens stands still. The bar is drawn out of its rim and across to the middle, and as it crosses the
 *  middle the plus's upright grows out of it both ways. */
const lens: Make = (a, b) => {
  const marks = b.filter((p) => !a.some((q) => q.path === p.path)), bar = marks.find((p) => !isUpright(p))!, upright = marks.find(isUpright);
  const [first, last] = [bar.points[0][0], bar.points[1][0]].sort((p, q) => p - q), y = bar.points[0][1], rim = Math.min(...a[0].points.map((p) => p[0]));
  return (u) => {
    if (u <= 0) return a;
    const grow = during(u, 0.37, 0.92);
    return [...a, line([mix(rim, first, during(u, 0.1, 0.8)), y], [mix(rim, last, during(u, 0, 0.56)), y], bar.weight), ...(upright && grow > 0 ? [spoke(upright, 90, half(upright) * grow)] : [])];
  };
};

// ---------- turns ----------

const boundsOf = (frame: MorphFrame) => frame.flatMap((p) => p.points).reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]);
interface Fold { /** 0 faces you, 1 is edge-on. */ turn: number; /** Which side is toward you: 1 right, -1 left. */ near: number; /** Where its middle ends up, and how long it is, edge-on. */ at: Point; long: number; level: boolean }
/** A glyph turned about its own middle, flat as a card: its strokes thin as it turns and its near side is taller. */
function turned(frame: MorphFrame, { turn, near, at, long, level }: Fold): MorphFrame {
  if (turn <= 0) return frame;
  const [x0, y0, x1, y1] = boundsOf(frame), c: Point = [(x0 + x1) / 2, (y0 + y1) / 2], hw = Math.max(1, (level ? y1 - y0 : x1 - x0) / 2), hh = Math.max(0.5, (level ? x1 - x0 : y1 - y0) / 2);
  const co = Math.cos((turn * Math.PI) / 2), si = Math.sin((turn * Math.PI) / 2), e = si * si, tall = mix(1, long / 2 / hh, e * e);
  const front = new Set(frame.flatMap((p) => p.behind.map((r) => r.part)));
  return frame.map((p, i) => {
    // Its own layers part a little on the way, and are one edge again at the edge.
    const lift = (front.has(i) ? 1.4 : p.behind.length ? -2.4 : 0) * si * co * near;
    const move = ([x, y]: Point): Point => {
      const across = (level ? y - c[1] : x - c[0]), up = (level ? x - c[0] : y - c[1]);
      const k = 1 + (across / hw) * si * co * 0.26 * near;
      const X = across * co + lift, Y = up * k * tall;
      return level ? [mix(c[0], at[0], e) + Y, mix(c[1], at[1], e) + X] : [mix(c[0], at[0], e) + X, mix(c[1], at[1], e) + Y];
    };
    return {
      ...p, points: p.points.map(move), holes: p.holes.map((h) => h.map(move)), path: undefined, corners: [],
      weight: p.weight * mix(1, p.bead ? 0.6 : 0.72, e),
      behind: p.behind.map((r) => ({ ...r, r: r.r * mix(1, 0.7, e) })), inside: p.inside.map((r) => ({ ...r, r: r.r * mix(1, 0.7, e) })),
    };
  });
}
/** Turns right round to the next glyph on its back. Neither glyph changes shape. */
export const flip = (level = false): Make => (a, b) => {
  const A = boundsOf(a), B = boundsOf(b);
  const at: Point = [(A[0] + A[2] + B[0] + B[2]) / 4, (A[1] + A[3] + B[1] + B[3]) / 4], long = level ? (A[2] - A[0] + B[2] - B[0]) / 2 : (A[3] - A[1] + B[3] - B[1]) / 2;
  return (u) => (u < 0.5 ? turned(a, { turn: u * 2, near: 1, at, long, level }) : turned(b, { turn: (1 - u) * 2, near: -1, at, long, level }));
};
/** The same glyph pointing another way: it turns in place, rigid, by the shorter way round. */
export const pivot = (degrees: number): Make => (a, b) => {
  const by = ((((degrees + 180) % 360) + 360) % 360) - 180;
  return (u) => {
    if (u <= 0 || u >= 1) return u <= 0 ? a : b;
    const co = Math.cos(by * u * RAD), si = Math.sin(by * u * RAD), at = ([x, y]: Point): Point => [C + (x - C) * co - (y - C) * si, C + (x - C) * si + (y - C) * co];
    return a.map((p) => ({ ...p, points: p.points.map(at), holes: p.holes.map((h) => h.map(at)), path: undefined }));
  };
};
/** Anything → a tick. The glyph turns until only its edge is left, and the edge leans over into the tick. */
export const tick: Make = (a, b) => {
  const [short, foot, tip] = [b[0].points[0], b[0].points[1], b[0].points[2]], w = b[0].weight;
  const reach = Math.hypot(tip[0] - foot[0], tip[1] - foot[1]), lean = Math.atan2(tip[1] - foot[1], tip[0] - foot[0]) / RAD;
  const small = Math.hypot(short[0] - foot[0], short[1] - foot[1]), open = Math.atan2(short[1] - foot[1], short[0] - foot[0]) / RAD;
  const at: Point = [C, C], EDGE = 0.42;
  return (u) => {
    const turn = clamp(u / EDGE);
    if (turn < 1) return turned(a, { turn, near: 1, at, long: reach, level: false });
    // The short leg opens as soon as the edge leans, so it is a tick from the start and never a slash.
    const s = during(u, EDGE - 0.1, 0.9), k = during(u, EDGE - 0.08, 0.86);
    // It leans a touch too far and comes back: the tick lands.
    const f: Point = mixPt([C, C + reach / 2], foot, s), t = polar(reach, mix(-90, lean, s) + 4 * Math.sin(Math.PI * clamp((u - 0.7) / 0.3)) ** 2, f), e = polar(small * k, mix(-50, open, k), f);
    return [part(k > 0 ? [e, f, t] : [f, t], w * mix(0.72, 1, during(u, EDGE, 0.64)))];
  };
};

/** The pairs with a story of their own. Each plays backwards for the other direction. */
export const SCORES: Readonly<Record<string, Make | undefined>> = {
  'eye>eye-off': eye,
  'sun>moon': sun,
  'more>close': dots,
  'synced>offline': orbit,
  'synced>sync-error': fault,
  'offline>sync-error': fault,
  'info>warning': invert,
  'plus>minus': quarter,
  'zoom-in>zoom-out': quarter,
  'search>zoom-in': lens,
  'search>zoom-out': lens,
};
