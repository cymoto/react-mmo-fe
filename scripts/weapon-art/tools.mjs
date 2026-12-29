/**
 * The colours and drawing helpers every weapon picture shares.
 *
 * Long weapons lie on a slant from the bottom left to the top right, so they
 * fill the tall picture. To draw along a slant, each weapon uses a "frame":
 * a ruler laid along the weapon. A point in the frame is [how far along, how
 * far to the side], and the frame turns it into a pixel position. That way a
 * blade is just "8 wide at the guard, a point at the tip", whatever the angle.
 */
import { material, tint } from '../pixel-canvas.mjs'

// --- Materials ---

export const STEEL = material('#c4cad8')
export const DARK_STEEL = material('#6a7286')
export const IRON = material('#4a505e')
export const GOLD = material('#e2b848')
export const WOOD = material('#9a6034')
export const DARK_WOOD = material('#6a4024')
export const OAK = material('#7a5434')
export const LEATHER = material('#7a4a2c')
export const BLUE_WRAP = material('#3a5aa8')
export const RED_WRAP = material('#a83a48')
export const TEAL = material('#5eead4')
export const SHIELD_BLUE = material('#2e4f9e')
export const LEAF = material('#5aa84a')
export const STRING = '#e8e0c8'
export const SHINE = '#ffffff'

// --- Drawing helpers ---

/**
 * A ruler laid from one pixel position to another. at(t, side) is the pixel
 * `t` along the ruler and `side` to its left (negative = right).
 */
export const frame = ([x0, y0], [x1, y1]) => {
  const length = Math.hypot(x1 - x0, y1 - y0)
  const ux = (x1 - x0) / length
  const uy = (y1 - y0) / length
  const at = (t, side = 0) => [x0 + ux * t + uy * side, y0 + uy * t - ux * side]
  return { length, at, points: (list) => list.map(([t, side]) => at(t, side)) }
}

/** A one-pixel line in a single colour (strings, shine streaks, fuller grooves). */
export const pen = (canvas, [x0, y0], [x1, y1], color) => {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1
  for (let i = 0; i <= steps; i++) canvas.set(Math.round(x0 + ((x1 - x0) * i) / steps - 0.5), Math.round(y0 + ((y1 - y0) * i) / steps - 0.5), color)
}

/** A four-pointed anime sparkle: a bright centre with short rays. */
export const sparkle = (canvas, x, y, size = 3, color = SHINE) => {
  canvas.set(x, y, color)
  for (let i = 1; i <= size; i++) {
    const ray = i === size ? tint(color, -0.15) : color
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) canvas.set(x + dx * i, y + dy * i, ray)
  }
}

/** A round gem with a white shine in its top-left corner. */
export const gem = (canvas, x, y, radius, color) => {
  canvas.ellipse(x, y, radius, radius, material(color))
  canvas.dots([[Math.round(x - radius / 2), Math.round(y - radius / 2)]], SHINE)
}

/** An ellipse turned to lie across the frame at `t` (a muzzle seen from the side). */
export const tiltedEllipse = (canvas, f, t, along, across, mat, options) => {
  const points = []
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * 2 * i) / 24
    points.push(f.at(t + Math.cos(a) * along, Math.sin(a) * across))
  }
  canvas.polygon(points, mat, options)
}

/** A grip: a rod along the frame with darker wrap bands across it every few pixels. */
export const grip = (canvas, f, from, to, width, wrap) => {
  canvas.polygon(f.points([[from, width / 2], [to, width / 2], [to, -width / 2], [from, -width / 2]]), wrap)
  for (let t = from + 2; t < to - 1; t += 3) pen(canvas, f.at(t, width / 2 - 0.5), f.at(t + 1.5, -width / 2 + 0.5), wrap.edge)
}

/**
 * A blade along the frame: `width` wide at `from`, keeping most of its width
 * until near the tip, then coming to a point. A groove (the fuller) runs down
 * the middle, and a bright line runs along the lit edge.
 */
export const blade = (canvas, f, from, to, width, mat = STEEL) => {
  const half = width / 2
  const shoulder = to - width * 1.4
  canvas.polygon(f.points([[from, half], [shoulder, half], [to, 0], [shoulder, -half], [from, -half]]), mat)
  pen(canvas, f.at(from + 2, 0), f.at(shoulder - 2, 0), mat.shade)
  pen(canvas, f.at(from + 1, half - 1), f.at(shoulder, half - 1), SHINE)
}
