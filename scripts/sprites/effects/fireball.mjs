/**
 * Fireball in flight: a big ball of fire rolling right, with a ragged flame
 * trail behind it that flickers between frames. When it lands, the separate
 * fireball-burst effect plays.
 */
import { disc, flatPolygon, noise } from './parts/shapes.mjs'

export const id = 'fireball'
export const frames = 4
export const size = 24

export const draw = (canvas, frame) => {
  trail(canvas, frame)
  disc(canvas, 15, 12, 7, '#b91c1c')
  disc(canvas, 15.5, 12, 5.5, '#f97316')
  disc(canvas, 16, 11.5, 3.5, '#fbbf24')
  disc(canvas, 16.5, 11, 1.8, '#fff7d6')
}

/** Three flame tongues streaming back, each a slightly different length per frame. */
const trail = (canvas, frame) => {
  ;[8, 12, 16].forEach((y, i) => {
    const back = 1 + Math.round(noise(frame * 3 + i) * 4)
    flatPolygon(canvas, [[back, y], [12, y - 3], [12, y + 3]], i === 1 ? '#f97316' : '#b91c1c')
  })
}
