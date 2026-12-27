import { LT0, poly, pt, writingTool, type Ctx, type Seg, frame } from './writing-tool'

/* ─────────────────────────────────────────────────────────
 * PRISM · click = the many-coloured pencil writes its letter again
 *
 *   rest     a pencil pointing down-left, its body dark with the lead's colours showing as three stripes cut down its
 *            length; its sharpened wood glass, the scalloped edge and a striped lead printed on it; to its left, dark,
 *            the cursive a it has written, in an even line
 *   its line even, a little bolder than the Pencil's
 *   must not look like: the Pencil (a plain body, the l), a flag
 *   its act  written again, its a comes out in a rainbow, red to violet across it, and its flourish is a rainbow's
 *            arch out to the right
 * ───────────────────────────────────────────────────────── */

const { at, bodyD } = frame(40) // held at 40° (each tool at its own angle)

const BODY = { cone: 4.4, end: 13.6, half: 1.85 } // the Pencil's proportions
const LEAD = 1.5
const LEAD_W = (BODY.half * LEAD) / BODY.cone
const STRIPES = [-0.85, 0, 0.85] // the colours down the body, cut in as thin holes
const STRIPE = { from: 5.6, to: 13, w: 0.34 }
const WIDTH = 2.2
/** the cursive a: round its bowl, up the stem and down it, out to the point */
const A: Seg[] = [
  [[9.4, 11.2], [7.6, 9.6], [3.2, 10.8], [3.4, 14.8]],
  [[3.4, 14.8], [3.6, 18.4], [7.8, 18], [9.2, 14.4]],
  [[9.2, 14.4], [9.8, 12.4], [9.8, 10.6], [9.6, 10.2]],
  [[9.6, 10.2], [9.2, 13.6], [9, 16.6], [10, 17.4]],
  [[10, 17.4], [10.6, 17.8], [11.2, 17], LT0],
]

/** its flourish is a rainbow's arch, out to the right (under the a, a flourish made it read as a g) */
const ARCH: Seg = [LT0, [12.4, 10.2], [16.6, 10.2], [17.2, 16.2]]
const RAINBOW = ['#E5484D', '#F5A524', '#30A46C', '#3E63DD', '#8E4EC6'] // red, amber, green, blue, violet
/** the rainbow, made once in the icon's own defs: across the letter, left to right */
function rainbowOf(c: Ctx) {
  const svg = c.root instanceof SVGSVGElement ? c.root : (c.root as SVGElement).ownerSVGElement // the act's root is the icon's own svg
  if (!svg) return null
  let id = (c.root as SVGElement).dataset.rainbow
  if (!id) {
    id = `prism-${Math.random().toString(36).slice(2, 8)}`; (c.root as SVGElement).dataset.rainbow = id
    const ns = 'http://www.w3.org/2000/svg', g = document.createElementNS(ns, 'linearGradient')
    g.id = id; g.setAttribute('gradientUnits', 'userSpaceOnUse'); g.setAttribute('x1', '3'); g.setAttribute('y1', '0'); g.setAttribute('x2', '14'); g.setAttribute('y2', '0')
    RAINBOW.forEach((col, i) => { const st = document.createElementNS(ns, 'stop'); st.setAttribute('offset', String(i / (RAINBOW.length - 1))); st.setAttribute('stop-color', col); g.appendChild(st) })
    ;(svg.querySelector('defs') ?? svg.insertBefore(document.createElementNS(ns, 'defs'), svg.firstChild)).appendChild(g)
  }
  return id
}

export const icon = writingTool({
  lean: 40,
  body: [{ d: bodyD(BODY.cone - 1.2, BODY.end, BODY.half) + STRIPES.map((w) => poly([at(STRIPE.from, w - STRIPE.w / 2), at(STRIPE.from, w + STRIPE.w / 2), at(STRIPE.to, w + STRIPE.w / 2), at(STRIPE.to, w - STRIPE.w / 2)])).join(''), cls: 'body' }],
  glass: `M${pt(at(0, 0))}L${pt(at(BODY.cone + 1.4, -BODY.half))}L${pt(at(BODY.cone + 1.4, BODY.half))}Z`,
  marks: [
    { d: `M${pt(at(BODY.cone, -BODY.half))}Q${pt(at(BODY.cone - 0.8, -BODY.half / 2))} ${pt(at(BODY.cone, 0))}T${pt(at(BODY.cone, BODY.half))}`, w: 0.5 },
    { d: poly([at(0.2, 0), at(LEAD, -LEAD_W), at(LEAD, LEAD_W)]) }, // the lead
    { d: `M${pt(at(LEAD + 0.15, -LEAD_W * 0.55))}L${pt(at(LEAD + 1.4, -LEAD_W * 0.9))}M${pt(at(LEAD + 0.15, LEAD_W * 0.55))}L${pt(at(LEAD + 1.4, LEAD_W * 0.9))}`, w: 0.35 }, // the lead's colours running back into the wood
  ],
  width: () => WIDTH,
  letter: A,
  flair: {
    flourish: ARCH,
    vals: ['rainbow'],
    start: (c) => c.v.rainbow!.jump(1),
    paint: (c) => {
      const on = c.v.rainbow!.get() > 0.5, id = on ? rainbowOf(c) : null
      c.root.querySelectorAll<SVGPathElement>('.fr-b-line').forEach((el) => {
        if (!el.dataset.fill) el.dataset.fill = el.getAttribute('fill') ?? ''
        if (!el.dataset.fill.startsWith('url(')) return // the coloured letter only, not the texture over it
        el.setAttribute('fill', on && id ? `url(#${id})` : el.dataset.fill)
      })
    },
    held: (c) => c.v.rainbow!.jump(1),
    undo: (c) => c.v.rainbow!.jump(0),
  },
})
