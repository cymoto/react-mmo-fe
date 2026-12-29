/**
 * Haste: yellow speed lines rushing past the target, right to left (as if it
 * were dashing forward), with two little chevrons pointing ahead.
 */
import { thinLine } from './parts/shapes.mjs'

export const id = 'haste'
export const frames = 4
export const size = 32

/** The speed lines: [height, length, where it starts]. */
const LINES = [[6, 10, 0], [11, 14, 9], [17, 8, 20], [22, 12, 4], [27, 9, 14]]

export const draw = (canvas, frame) => {
  for (const [y, length, start] of LINES) {
    // Each line slides 8 pixels left every frame, wrapping round.
    const x = 31 - ((start + frame * 8) % 32)
    thinLine(canvas, [x, y], [Math.min(31, x + length), y], y % 2 ? '#fde68a' : '#fef9c3')
  }
  chevron(canvas, 20 + (frame % 2), 14)
  chevron(canvas, 25 + (frame % 2), 14)
}

/** A small ">" pointing right, the way the hero will run. */
const chevron = (canvas, x, y) => {
  thinLine(canvas, [x, y - 3], [x + 3, y], '#facc15')
  thinLine(canvas, [x + 3, y], [x, y + 3], '#facc15')
}
