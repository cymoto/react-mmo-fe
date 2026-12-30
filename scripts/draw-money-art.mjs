/**
 * Draws a 16 x 16 pixel gem for every gem tier of money (onyx up to red diamond,
 * see src/config/money.ts) into public/art/money/. The four coins (copper to
 * gold) aren't pictures: they're round CSS dots (see .coin in src/ui/shared/money/money.css).
 * Run it with:  node scripts/draw-money-art.mjs
 *
 * It uses the same shaded-shape canvas as the map icons (see
 * scripts/pixel-canvas.mjs): each part is a shape lit from the top left, with
 * a darker edge, and a dark outline goes around the whole picture.
 *
 * Every gem has its own colour and its own cut (the shape a gem cutter gives
 * it), so two tiers never look alike even side by side:
 *
 *   onyx: black oval dome        amethyst: purple crystal point   citrine: yellow-orange cushion
 *   garnet: deep red round       peridot: olive green oval         topaz: golden-brown pear
 *   aquamarine: pale blue tall   opal: milky dome, rainbow flecks  tanzanite: blue-violet triangle
 *   sapphire: deep blue marquise emerald: green step cut           ruby: red heart
 *   diamond: clear brilliant     alexandrite: teal-purple hexagon  red diamond: red square, sparkling
 *
 * To change a gem, change its shapes or colours here and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas, material, tint } from './pixel-canvas.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'money')
const SIZE = 16
const SHINE = '#ffffff'

// ---------------------------------------------------------------------------
// Small drawing helpers
// ---------------------------------------------------------------------------

/** A one-pixel straight line from one point to another (a facet edge), with no shading. */
const facetLine = (canvas, [x0, y0], [x1, y1], color) => {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
  for (let i = 0; i <= steps; i++) {
    canvas.set(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), color)
  }
}

/** A little four-pointed twinkle (a + shape) for the sparkly gems. Drawn after the outline, so it isn't outlined. */
const twinkle = (canvas, x, y, color = SHINE) => {
  canvas.dots([[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], color)
}

/** The flat top face (the "table") of a cut gem: a lighter shape inside the gem. */
const table = (canvas, points, base) => {
  canvas.polygon(points, material(tint(base, 0.3)))
}

// ---------------------------------------------------------------------------
// The gems, one function each. Each paints onto a 16 x 16 canvas.
// ---------------------------------------------------------------------------

/** Onyx: a black oval dome (a "cabochon": polished round, no facets), with a grey shine. */
const onyx = (canvas) => {
  canvas.ellipse(8, 8.5, 6.5, 5.5, material('#3a3546'))
  // A grey rim on the lit side, so the black stone still shows against the dark page.
  canvas.dots([[4, 5], [3, 6], [3, 7], [5, 4], [6, 4]], '#7d778c')
  canvas.dots([[5, 6], [6, 5]], '#c8c4d4')
}

/** Amethyst: a purple crystal point, lit on its left face. */
const amethyst = (canvas) => {
  const base = '#8b3fd1'
  canvas.polygon([[8, 0.5], [12.5, 5], [12.5, 15], [3.5, 15], [3.5, 5]], material(base))
  canvas.polygon([[8, 0.5], [8, 15], [3.5, 15], [3.5, 5]], material(tint(base, 0.25)))
  canvas.dots([[5, 6], [5, 7], [6, 4]], SHINE)
}

/** Citrine: a yellow-orange cushion (a square with rounded corners) with a big table. */
const citrine = (canvas) => {
  const base = '#eea12a'
  canvas.polygon([[4, 1.5], [12, 1.5], [14.5, 4], [14.5, 12], [12, 14.5], [4, 14.5], [1.5, 12], [1.5, 4]], material(base))
  table(canvas, [[5.5, 5], [10.5, 5], [11, 5.5], [11, 10.5], [10.5, 11], [5.5, 11], [5, 10.5], [5, 5.5]], base)
  canvas.dots([[4, 4], [6, 6], [7, 6]], SHINE)
}

/** Garnet: a deep red round stone seen from the top, with an eight-sided table and facet lines. */
const garnet = (canvas) => {
  const base = '#8e1a2c'
  canvas.ellipse(8, 8, 6.6, 6.6, material(base))
  table(canvas, [[6.5, 4.5], [9.5, 4.5], [11.5, 6.5], [11.5, 9.5], [9.5, 11.5], [6.5, 11.5], [4.5, 9.5], [4.5, 6.5]], base)
  for (const [from, to] of [[[8, 2], [8, 4]], [[2, 8], [4, 8]], [[13, 8], [11, 8]], [[8, 13], [8, 11]]]) facetLine(canvas, from, to, tint(base, -0.45))
  canvas.dots([[6, 6], [7, 5]], SHINE)
}

/** Peridot: an olive green oval, faceted, with an oval table. */
const peridot = (canvas) => {
  const base = '#8aa32c'
  canvas.ellipse(8, 8, 5.2, 7, material(base))
  canvas.ellipse(8, 8, 2.6, 4, material(tint(base, 0.3)))
  canvas.dots([[7, 5], [7, 6], [5, 5]], SHINE)
}

/** Topaz: a golden orange-brown pear (a teardrop, point up). */
const topaz = (canvas) => {
  const base = '#c9832a'
  const inPear = (x, y) => ((x - 8) / 6) ** 2 + ((y - 9.5) / 5.5) ** 2 <= 1 || insidePolygon([[8, 0.5], [13.8, 7.5], [2.2, 7.5]], x, y)
  canvas.paint(inPear, { x0: 1, y0: 0, x1: 15, y1: 15 }, material(base))
  canvas.ellipse(8, 9.5, 2.8, 3, material(tint(base, 0.3)))
  canvas.dots([[6, 6], [6, 7], [7, 4]], SHINE)
}

/** Aquamarine: a pale sea-blue tall step cut (a long rectangle with cut corners), with stepped bands. */
const aquamarine = (canvas) => {
  const base = '#7cc8dc'
  canvas.polygon([[5.5, 0.5], [10.5, 0.5], [12.5, 2.5], [12.5, 13.5], [10.5, 15.5], [5.5, 15.5], [3.5, 13.5], [3.5, 2.5]], material(base))
  table(canvas, [[6.5, 3.5], [9.5, 3.5], [9.5, 12.5], [6.5, 12.5]], base)
  canvas.dots([[5, 3], [5, 4], [7, 4]], SHINE)
}

/** Opal: a milky white dome with rainbow flecks (the "play of colour" opals are known for). */
const opal = (canvas) => {
  canvas.ellipse(8, 8.5, 6.5, 5.5, material('#e4e0da'))
  canvas.dots([[6, 7], [10, 6], [9, 10], [5, 10], [11, 9], [8, 8], [7, 11]], '#ff6b8a')
  canvas.dots([[7, 7], [11, 8], [6, 9], [9, 11]], '#4ad6a0')
  canvas.dots([[9, 6], [10, 10], [4, 8], [8, 12]], '#5aa8ff')
  canvas.dots([[8, 9], [12, 9], [6, 11]], '#ffd24a')
  canvas.dots([[5, 5], [6, 5]], SHINE)
}

/** Tanzanite: a blue-violet trillion (a three-sided cut), with a triangle table. */
const tanzanite = (canvas) => {
  const base = '#5546c8'
  canvas.polygon([[8, 1], [15.5, 14.5], [0.5, 14.5]], material(base))
  table(canvas, [[8, 6], [11.5, 12], [4.5, 12]], base)
  canvas.dots([[7, 4], [6, 6]], SHINE)
}

/** Sapphire: a deep blue marquise (a long lens shape, pointed at both ends), with a long table. */
const sapphire = (canvas) => {
  const base = '#1d48b8'
  canvas.polygon([[0.5, 8], [3.5, 4.5], [8, 3], [12.5, 4.5], [15.5, 8], [12.5, 11.5], [8, 13], [3.5, 11.5]], material(base))
  table(canvas, [[4.5, 8], [6.5, 6.5], [9.5, 6.5], [11.5, 8], [9.5, 9.5], [6.5, 9.5]], base)
  canvas.dots([[4, 6], [5, 5], [6, 7]], SHINE)
}

/** Emerald: a green emerald cut (a wide rectangle with cut corners), with a stepped table. */
const emerald = (canvas) => {
  const base = '#1c9a50'
  canvas.polygon([[3, 2.5], [13, 2.5], [15.5, 5], [15.5, 11], [13, 13.5], [3, 13.5], [0.5, 11], [0.5, 5]], material(base))
  table(canvas, [[4.5, 5.5], [11.5, 5.5], [11.5, 10.5], [4.5, 10.5]], base)
  canvas.dots([[3, 5], [4, 4], [5, 6]], SHINE)
}

/** Ruby: a bright red heart. */
const ruby = (canvas) => {
  const base = '#d6213a'
  const inHeart = (x, y) => (x - 5) ** 2 + (y - 5.5) ** 2 <= 12.5 || (x - 11) ** 2 + (y - 5.5) ** 2 <= 12.5 || insidePolygon([[1.4, 7], [14.6, 7], [8, 15]], x, y)
  canvas.paint(inHeart, { x0: 1, y0: 1, x1: 15, y1: 15 }, material(base))
  canvas.dots([[4, 4], [5, 4], [3, 5]], SHINE)
}

/** Diamond: a clear white-blue brilliant seen from the side (a flat-topped crown over a pointed base), sparkling. */
const diamond = (canvas) => {
  const base = '#cdeefc'
  const crown = [[4.5, 2.5], [11.5, 2.5], [15.5, 6.5], [0.5, 6.5]]
  const pavilion = [[0.5, 6.5], [15.5, 6.5], [8, 15.5]]
  drawBrilliant(canvas, crown, pavilion, base)
}

/** Alexandrite: a hexagon that changes colour, teal on the left and purple on the right. */
const alexandrite = (canvas) => {
  const hexagon = [[4.5, 1.5], [11.5, 1.5], [15.5, 8], [11.5, 14.5], [4.5, 14.5], [0.5, 8]]
  canvas.polygon(hexagon, material('#1aa69c'))
  canvas.paint((x, y) => x > 8 && insidePolygon(hexagon, x, y), { x0: 8, y0: 1, x1: 16, y1: 15 }, material('#8d3cb4'))
  canvas.dots([[4, 4], [5, 4], [3, 6]], SHINE)
}

/** Red diamond: a bright red princess cut (a square seen from the top) with facet lines to its corners, sparkling. */
const redDiamond = (canvas) => {
  const base = '#f2283c'
  canvas.polygon([[1.5, 1.5], [14.5, 1.5], [14.5, 14.5], [1.5, 14.5]], material(base))
  table(canvas, [[5.5, 5.5], [10.5, 5.5], [10.5, 10.5], [5.5, 10.5]], base)
  const line = tint(base, -0.4)
  for (const [from, to] of [[[2, 2], [5, 5]], [[13, 2], [10, 5]], [[2, 13], [5, 10]], [[13, 13], [10, 10]]]) facetLine(canvas, from, to, line)
  canvas.dots([[6, 6], [7, 6]], SHINE)
}

/** A side-view brilliant cut: the crown and pavilion as one shape, then the facet lines a diamond shows. */
const drawBrilliant = (canvas, crown, pavilion, base) => {
  const inside = (x, y) => insidePolygon(crown, x, y) || insidePolygon(pavilion, x, y)
  canvas.paint(inside, { x0: 0, y0: 2, x1: 16, y1: 16 }, material(base))
  const line = tint(base, -0.3)
  facetLine(canvas, [1, 7], [14, 7], line)
  for (const x of [4, 8, 11]) facetLine(canvas, [x, 7], [8, 14], line)
  facetLine(canvas, [6, 3], [5, 6], line)
  facetLine(canvas, [10, 3], [11, 6], line)
  canvas.dots([[5, 4], [6, 4], [4, 5]], SHINE)
}

// ---------------------------------------------------------------------------
// Shape tests (is a pixel's centre inside?)
// ---------------------------------------------------------------------------

/** The even-odd rule: a point is inside if a line from it crosses the edges an odd number of times. */
const insidePolygon = (points, x, y) => {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i]
    const [xj, yj] = points[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

// ---------------------------------------------------------------------------
// Drawing them all
// ---------------------------------------------------------------------------

/** Each gem tier's id (as in src/config/money.ts), its drawing, and where its twinkles go (only the sparkly ones have any). */
const GEMS = [
  { id: 'onyx', draw: onyx },
  { id: 'amethyst', draw: amethyst },
  { id: 'citrine', draw: citrine },
  { id: 'garnet', draw: garnet },
  { id: 'peridot', draw: peridot },
  { id: 'topaz', draw: topaz },
  { id: 'aquamarine', draw: aquamarine },
  { id: 'opal', draw: opal },
  { id: 'tanzanite', draw: tanzanite },
  { id: 'sapphire', draw: sapphire },
  { id: 'emerald', draw: emerald },
  { id: 'ruby', draw: ruby },
  { id: 'diamond', draw: diamond, twinkles: [[13, 2], [2, 2]] },
  { id: 'alexandrite', draw: alexandrite },
  { id: 'redDiamond', draw: redDiamond, twinkles: [[14, 1], [1, 14]] },
]

/** One gem as an SVG: drawn, outlined, then twinkles on top. */
const gemSvg = ({ draw, twinkles = [] }) => {
  const canvas = new Canvas(SIZE, SIZE)
  draw(canvas)
  canvas.outline()
  for (const [x, y] of twinkles) twinkle(canvas, x, y)
  return canvas.toSvg()
}

mkdirSync(OUT_DIR, { recursive: true })
for (const gem of GEMS) writeFileSync(join(OUT_DIR, `${gem.id}.svg`), gemSvg(gem))
console.log('Drew', GEMS.length, 'gems.')
