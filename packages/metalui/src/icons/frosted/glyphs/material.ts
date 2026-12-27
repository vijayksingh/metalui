/* ─────────────────────────────────────────────────────────
 * MATERIALS · what the three letters (Stack, Candy, Glass) share: one big cursive letter made of the material,
 * drawn as a tube along its stroke. The letter is a filled ribbon (a glass or a back shape takes no stroke), with round
 * ends, so it can be glass, a dark layer, or rewritten wider as it puffs.
 * ───────────────────────────────────────────────────────── */

export type P = [number, number]
export type Seg = [P, P, P, P]
const f = (n: number) => +n.toFixed(3)
const bez = ([p0, c1, c2, p3]: Seg, t: number): P => {
  const u = 1 - t
  return [u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1]]
}
/** a point on the letter's stroke at q (piece i covers i to i + 1), moved by (dx, dy) */
export const along = (segs: Seg[], q: number, dx = 0, dy = 0): P => {
  const i = Math.min(segs.length - 1, Math.max(0, Math.floor(q)))
  const p = bez(segs[i]!, Math.min(1, Math.max(0, q - i)))
  return [p[0] + dx, p[1] + dy]
}
const N = 20 // points per piece
/** the letter as a tube `w` wide, moved by (dx, dy): both sides of the stroke and a round cap at each end */
export function tube(segs: Seg[], w: number, dx = 0, dy = 0) {
  const n = segs.length * N
  const left: P[] = [], right: P[] = []
  for (let k = 0; k <= n; k++) {
    const q = (k / n) * segs.length
    const p = along(segs, q, dx, dy), a = along(segs, Math.max(0, q - 0.02), dx, dy), b = along(segs, Math.min(segs.length, q + 0.02), dx, dy)
    const tx = b[0] - a[0], ty = b[1] - a[1], len = Math.hypot(tx, ty) || 1
    left.push([f(p[0] - (ty / len) * (w / 2)), f(p[1] + (tx / len) * (w / 2))]); right.push([f(p[0] + (ty / len) * (w / 2)), f(p[1] - (tx / len) * (w / 2))])
  }
  const r = f(w / 2), pt = (p: P) => `${p[0]} ${p[1]}`
  // out along one side, round the far end, back along the other, round the start
  return `M${pt(left[0]!)}L${left.slice(1).map(pt).join('L')}A${r} ${r} 0 0 0 ${pt(right[right.length - 1]!)}L${right.slice(0, -1).reverse().map(pt).join('L')}A${r} ${r} 0 0 0 ${pt(left[0]!)}Z`
}
/** the stroke itself, as a path, for a mark that runs along it (a glint) */
export function stroke(segs: Seg[], dx = 0, dy = 0) {
  const pts: string[] = []
  for (let k = 0; k <= segs.length * N; k++) { const p = along(segs, k / N, dx, dy); pts.push(`${f(p[0])} ${f(p[1])}`) }
  return 'M' + pts.join('L')
}
