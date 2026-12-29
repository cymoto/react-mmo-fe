/**
 * The shared pixel canvas for the bigger pictures (armor and weapons).
 *
 * - A Canvas is a grid of pixels. Each part of a picture (a helmet dome, a
 *   blade, a handle) is a shape (ellipse, polygon or thick line) painted onto it.
 * - Each part is shaded on its own: light comes from the top left, so the
 *   top-left of a part is lighter and the bottom-right is darker, and its edge
 *   gets a darker line. That's what makes the parts read as separate pieces.
 * - outline() puts a dark line around the whole picture, and toSvg() saves it.
 */

export const OUTLINE = '#1b1f2a'
export const SHADOW = '#15121e'

// ---------------------------------------------------------------------------
// Colours
// ---------------------------------------------------------------------------

/** A colour mixed toward white (amount > 0) or black (amount < 0). */
export const tint = (hex, amount) => {
  const target = amount > 0 ? 255 : 0
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const mixed = channels.map((c) => Math.round(c + (target - c) * Math.abs(amount)))
  return `#${mixed.map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

/** A base colour with its light side, shade and edge line worked out. */
export const material = (base) => {
  return { base, light: tint(base, 0.35), shade: tint(base, -0.28), edge: tint(base, -0.5) }
}

/** Light from the top left: pixels toward that corner of the part are lighter, those away from it darker. */
const shadeFor = (x, y, box, mat) => {
  const u = (x + 0.5 - box.x0) / Math.max(1, box.x1 - box.x0) - 0.5
  const v = (y + 0.5 - box.y0) / Math.max(1, box.y1 - box.y0) - 0.5
  const towardLight = -0.7 * u - 0.7 * v
  if (towardLight > 0.32) return mat.light
  if (towardLight < -0.3) return mat.shade
  return mat.base
}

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
// The canvas and its shapes
// ---------------------------------------------------------------------------

export class Canvas {
  constructor(width, height) {
    this.width = width
    this.height = height
    this.pixels = Array.from({ length: height }, () => Array(width).fill(null))
  }

  /** Sets one pixel, if it's on the canvas. */
  set(x, y, color) {
    if (x >= 0 && x < this.width && y >= 0 && y < this.height) this.pixels[y][x] = color
  }

  /** Paints a shape (a function saying whether a pixel's centre is inside) with a material's shading. */
  paint(inside, box, mat, { edge = true, flat = false } = {}) {
    const covered = []
    for (let y = Math.floor(box.y0); y <= Math.ceil(box.y1); y++) {
      for (let x = Math.floor(box.x0); x <= Math.ceil(box.x1); x++) {
        if (inside(x + 0.5, y + 0.5)) covered.push([x, y])
      }
    }
    const keys = new Set(covered.map(([x, y]) => `${x},${y}`))
    const onEdge = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !keys.has(`${x + dx},${y + dy}`))
    for (const [x, y] of covered) {
      const color = edge && onEdge(x, y) ? mat.edge : flat ? mat.base : shadeFor(x, y, box, mat)
      this.set(x, y, color)
    }
  }

  ellipse(cx, cy, rx, ry, mat, options) {
    const inside = (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1
    this.paint(inside, { x0: cx - rx, y0: cy - ry, x1: cx + rx, y1: cy + ry }, mat, options)
  }

  polygon(points, mat, options) {
    const xs = points.map((p) => p[0])
    const ys = points.map((p) => p[1])
    const box = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }
    this.paint((x, y) => insidePolygon(points, x, y), box, mat, options)
  }

  /** A thick straight line from one point to another (an arm, a strap, a plume feather). */
  line([x0, y0], [x1, y1], width, mat, options) {
    const length = Math.hypot(x1 - x0, y1 - y0) || 1
    const nx = (-(y1 - y0) / length) * (width / 2)
    const ny = ((x1 - x0) / length) * (width / 2)
    this.polygon([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], mat, options)
  }

  rect(x0, y0, x1, y1, mat, options) {
    this.polygon([[x0, y0], [x1 + 1, y0], [x1 + 1, y1 + 1], [x0, y1 + 1]], mat, options)
  }

  /** A few pixels of one colour, with no shading (shines, gems, stitches). */
  dots(points, color) {
    for (const [x, y] of points) this.set(x, y, color)
  }

  /** Big anime eyes glinting in the dark: a tall oval each, darker at the top, with a white shine. */
  eyes(cx, cy, gap, color) {
    for (const side of [-1, 1]) {
      const ex = Math.round(cx + side * gap)
      for (let y = 0; y < 6; y++) {
        const half = y === 0 || y === 5 ? 1 : 2
        for (let x = -half; x < half; x++) this.set(ex + x, cy + y, y < 2 ? tint(color, -0.35) : color)
      }
      this.dots([[ex - 2, cy + 1], [ex - 1, cy + 1]], '#ffffff')
    }
  }

  /** Puts a dark outline on every empty pixel next to the figure. */
  outline() {
    const filled = (x, y) => this.pixels[y]?.[x] && this.pixels[y][x] !== OUTLINE
    const next = this.pixels.map((row, y) =>
      row.map((color, x) => color ?? (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1) ? OUTLINE : null)),
    )
    this.pixels = next
  }

  /** The canvas as an SVG, one <rect> for each run of same-coloured pixels in a row. */
  toSvg() {
    const rects = []
    this.pixels.forEach((row, y) => {
      let x = 0
      while (x < this.width) {
        const color = row[x]
        let end = x + 1
        while (color && row[end] === color) end++
        if (color) rects.push(`<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${color}"/>`)
        x = end
      }
    })
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.width} ${this.height}" shape-rendering="crispEdges">${rects.join('')}</svg>\n`
  }
}

