/**
 * A musket's muzzle flash, played once at the shooter as the bullet leaves:
 * a spark, a big star of fire, a smaller one, then a grey puff of smoke.
 * The fire points right, out of the barrel.
 */
import { disc, flatPolygon, oval } from './parts/shapes.mjs'

export const id = 'muzzle-flash'
export const frames = 4
export const size = 16

export const draw = (canvas, frame) => {
  if (frame === 0) return spark(canvas)
  if (frame === 3) return smoke(canvas)
  star(canvas, frame === 1 ? 1 : 0.65)
}

const spark = (canvas) => {
  disc(canvas, 5, 8, 2.5, '#f59e0b')
  disc(canvas, 5, 8, 1.2, '#fff7d6')
}

/** A star of fire, longest to the right; `scale` 1 is the biggest. */
const star = (canvas, scale) => {
  const at = (dx, dy) => [4 + dx * scale, 8 + dy * scale]
  flatPolygon(canvas, [at(0, -6), at(3, -2), at(12, 0), at(3, 2), at(0, 6), at(-2, 0)], '#f59e0b')
  flatPolygon(canvas, [at(0, -3), at(2, -1), at(8, 0), at(2, 1), at(0, 3), at(-1, 0)], '#fde68a')
  disc(canvas, 4, 8, 1.5 * scale, '#ffffff')
}

const smoke = (canvas) => {
  oval(canvas, 7, 7, 4, 3, '#6b7280')
  oval(canvas, 9, 6, 3, 2, '#9ca3af')
  oval(canvas, 5, 8, 2, 1.5, '#9ca3af')
}
