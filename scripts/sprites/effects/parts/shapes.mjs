/**
 * Small drawing helpers shared by the effect sprites (scripts/sprites/effects/).
 *
 * Effects are made of light (fire, sparks, glows), so most shapes here are
 * flat: one colour, no shading and no dark edge. Draw the darkest, biggest
 * layer first and the brightest, smallest last, so the hot centre sits on top.
 */
import { Canvas, material, tint } from '../../../pixel-canvas.mjs'

export { Canvas, material, tint }

/** A filled circle of one flat colour. */
export const disc = (canvas, cx, cy, r, color) => {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) canvas.set(x, y, color)
    }
  }
}

/** A filled oval of one flat colour (rx wide, ry tall). */
export const oval = (canvas, cx, cy, rx, ry, color) => {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) canvas.set(x, y, color)
    }
  }
}

/** A ring: the pixels between radius r - thickness and r. */
export const ring = (canvas, cx, cy, r, thickness, color) => {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy)
      if (d <= r && d > r - thickness) canvas.set(x, y, color)
    }
  }
}

/** A flat polygon of one colour (the canvas's own polygon, without shading or edge). */
export const flatPolygon = (canvas, points, color) => {
  canvas.polygon(points, { base: color, light: color, shade: color, edge: color }, { edge: false, flat: true })
}

/** A 1-pixel line from a to b, one pixel per step along the longer side. */
export const thinLine = (canvas, [x0, y0], [x1, y1], color) => {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
  for (let i = 0; i <= steps; i++) {
    canvas.set(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), color)
  }
}

/** A little plus-shaped twinkle: a bright centre and four arms (arm 0 draws only the centre). */
export const twinkle = (canvas, x, y, arm, color, centre = '#ffffff') => {
  for (let i = 1; i <= arm; i++) canvas.dots([[x + i, y], [x - i, y], [x, y + i], [x, y - i]], color)
  canvas.set(x, y, centre)
}

/** A point turned by `angle` (radians) around a centre. Used to spin a knife or a rock between frames. */
export const turn = ([x, y], [cx, cy], angle) => {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos]
}

/**
 * A fixed "random" number from 0 up to 1 for a seed, the same every run, so
 * the drawn sheets don't change each time the script runs (sparks, zigzags).
 */
export const noise = (seed) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}
