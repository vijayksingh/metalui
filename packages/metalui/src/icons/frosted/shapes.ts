/* Path builders for the 24 × 24 icon grid. */

export const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`
export const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`
/** a dome with a flat base: a person's shoulders */
export const dome = (cx: number, base: number, rx: number, ry: number) => `M${cx - rx} ${base}a${rx} ${ry} 0 0 1 ${rx * 2} 0z`
/** a thick arc, one ring of sound, from -a to +a degrees around (cx, cy), with rounded ends */
export const band = (cx: number, cy: number, r1: number, r2: number, a: number) => {
  const t = (a * Math.PI) / 180
  const pt = (r: number, s: number) => `${(cx + r * Math.cos(s * t)).toFixed(2)} ${(cy + r * Math.sin(s * t)).toFixed(2)}`
  const cap = (r2 - r1) / 2
  return `M${pt(r1, -1)}A${r1} ${r1} 0 0 1 ${pt(r1, 1)}A${cap} ${cap} 0 0 0 ${pt(r2, 1)}A${r2} ${r2} 0 0 0 ${pt(r2, -1)}A${cap} ${cap} 0 0 0 ${pt(r1, -1)}z`
}
