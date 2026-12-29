/**
 * A holy flash (the bone priest's blow): a burst of golden light on the
 * target. A spark, a bright cross of light, rays spreading out, then a few
 * fading twinkles.
 */
import { disc, flatPolygon, twinkle } from './parts/shapes.mjs'

export const id = 'holy-flash'
export const frames = 4
export const size = 32

const C = 16

export const draw = (canvas, frame) => {
  if (frame === 0) return disc(canvas, C, C, 3, '#fef3c7')
  if (frame === 1) return cross(canvas, 13)
  if (frame === 2) return rays(canvas)
  for (const [x, y] of [[8, 9], [23, 11], [11, 24], [22, 22]]) twinkle(canvas, x, y, 1, '#fde68a')
}

/** A cross of light, `reach` pixels each way from the middle, with a glowing heart. */
const cross = (canvas, reach) => {
  flatPolygon(canvas, [[C - 1.5, C - reach], [C + 1.5, C - reach], [C + 1.5, C + reach], [C - 1.5, C + reach]], '#facc15')
  flatPolygon(canvas, [[C - reach, C - 1.5], [C + reach, C - 1.5], [C + reach, C + 1.5], [C - reach, C + 1.5]], '#facc15')
  disc(canvas, C, C, 4, '#fef3c7')
}

/** Eight thin rays reaching out from the middle. */
const rays = (canvas) => {
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4
    for (let d = 5; d <= 14; d++) canvas.set(Math.round(C + Math.cos(angle) * d), Math.round(C + Math.sin(angle) * d), d < 10 ? '#fde68a' : '#facc15')
  }
  disc(canvas, C, C, 3, '#fef9c3')
}
