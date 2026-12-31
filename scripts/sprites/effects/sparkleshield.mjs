/**
 * Sparkleshield (Vairess's Fae talent): a pink shield bubble around her that halves every hit for
 * two turns. A see-through pink bubble with a bright rim, a shine on its top left, and little stars
 * circling the rim (a quarter turn a frame), so it reads as fae magic and not the blue Barrier.
 */
import { oval, ring, turn, twinkle } from './parts/shapes.mjs'

export const id = 'sparkleshield'
export const frames = 4
export const size = 32

/** The stars around the rim, as angles (radians) on the first frame. */
const STARS = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]

export const draw = (canvas, frame) => {
  oval(canvas, 16, 16, 13, 14, '#f9a8d438')
  drawSpeckle(canvas, frame)
  ring(canvas, 16, 16, 14, 1.5, '#f472b6')
  ring(canvas, 16, 16, 12.5, 1, '#fbcfe8aa')
  // The shine: a short curved streak on the top left of the bubble.
  canvas.dots([[9, 7], [8, 8], [7, 9], [7, 10]], '#ffffff')
  for (const angle of STARS) drawStar(canvas, angle + (frame * Math.PI) / 8, frame)
}

/** A light pink speckle inside the bubble (a pixel here and there, shifting each frame) so it glitters. */
const drawSpeckle = (canvas, frame) => {
  for (let y = 4; y < 28; y += 2) {
    for (let x = 4; x < 28; x++) {
      const inside = ((x + 0.5 - 16) / 12) ** 2 + ((y + 0.5 - 16) / 13) ** 2 <= 1
      if (inside && (x * 3 + y + frame * 2) % 7 === 0) canvas.set(x, y, '#fbcfe8b3')
    }
  }
}

/** One star on the rim at `angle`, bigger on every other frame so they twinkle. */
const drawStar = (canvas, angle, frame) => {
  const [x, y] = turn([16, 2.5], [16, 16], angle).map(Math.round)
  twinkle(canvas, x, y, frame % 2 ? 2 : 1, '#fde68a', '#ffffff')
}
