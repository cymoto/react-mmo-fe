/**
 * Determination: a little white speech bubble with "..." popping up over the
 * ally, as if they're gathering themselves. The bubble is there from the
 * first frame; the three dots appear one by one, then all three stay.
 */
import { flatPolygon, oval } from './parts/shapes.mjs'

export const id = 'determination'
export const frames = 4
export const size = 32

/** The dark outline round the bubble, and the bubble itself. */
const EDGE = '#1b1f2a'
const BUBBLE = '#f5f7f8'
const SHADE = '#c8d0d4'

export const draw = (canvas, frame) => {
  bubble(canvas, EDGE, 1)
  bubble(canvas, BUBBLE, 0)
  // A grey band along its bottom edge gives it a little roundness.
  for (let x = 6; x <= 25; x++) if (canvas.pixels[17][x] === BUBBLE) canvas.set(x, 17, SHADE)
  // Frame 0 shows no dots, frame 1 one, frame 2 two, frame 3 all three.
  for (let dot = 0; dot < Math.min(3, frame); dot++) square(canvas, 9 + dot * 6, 11)
}

/** The bubble (an oval with a tail at its lower left), drawn `grow` pixels bigger for the outline. */
const bubble = (canvas, color, grow) => {
  oval(canvas, 16, 12, 11 + grow, 7 + grow, color)
  // The tail: a wedge from under the bubble down to a point. The outline's wedge is a pixel wider all round.
  const tail = grow ? [[6, 14], [15.5, 14], [6, 25.5]] : [[7, 15], [13.5, 15], [7, 23]]
  flatPolygon(canvas, tail, color)
}

/** One dot of the "...": a 3 x 3 dark square. */
const square = (canvas, x, y) => {
  for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) canvas.set(x + dx, y + dy, EDGE)
}
