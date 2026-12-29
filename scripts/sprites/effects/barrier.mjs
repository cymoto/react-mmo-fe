/**
 * Barrier: a shimmering shield of light around the target. A pale blue oval
 * edge, a light speckle inside (every few pixels, so the target still shows
 * through), and a bright band of shine sweeping across it from frame to frame.
 */
import { flatPolygon, oval } from './parts/shapes.mjs'

export const id = 'barrier'
export const frames = 4
export const size = 32

export const draw = (canvas, frame) => {
  oval(canvas, 16, 16, 14, 15, '#38bdf8')
  oval(canvas, 16, 16, 12.5, 13.5, '#7dd3fc')
  // Hollow it out again, leaving a speckle (a pixel in every 4 x 4 block, shifting each frame) so it shimmers.
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const inside = ((x + 0.5 - 16) / 12.5) ** 2 + ((y + 0.5 - 16) / 13.5) ** 2 <= 1
      if (inside) canvas.set(x, y, (x + y + frame) % 4 === 0 && y % 2 === 0 ? '#bae6fd' : null)
    }
  }
  // The shine: a thin slanted band that moves left to right.
  const x = 6 + frame * 6
  flatPolygon(canvas, [[x, 5], [x + 2, 5], [x - 3, 27], [x - 5, 27]], '#e0f2fe')
  clearOutside(canvas)
}

/** Keeps the shine inside the shield: anything outside the oval is cleared. */
const clearOutside = (canvas) => {
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      if (((x + 0.5 - 16) / 14) ** 2 + ((y + 0.5 - 16) / 15) ** 2 > 1) canvas.set(x, y, null)
    }
  }
}
