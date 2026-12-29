/**
 * Heal: a soft green glow on the target, with sparkles and little plus signs
 * rising up through it. Played once on whoever was healed (and on a bog
 * slime when it regenerates).
 */
import { noise, oval, twinkle } from './parts/shapes.mjs'

export const id = 'heal'
export const frames = 4
export const size = 32

export const draw = (canvas, frame) => {
  oval(canvas, 16, 22, 11 - frame, 5, frame < 3 ? '#14532d' : '#0f3d22')
  for (let i = 0; i < 6; i++) {
    const x = 5 + Math.round(noise(i) * 22)
    // Each sparkle starts low and rises 5 pixels a frame, wrapping back to the bottom.
    const y = 28 - ((Math.round(noise(i + 20) * 20) + frame * 5) % 26)
    if (i % 2 === 0) plus(canvas, x, y)
    else twinkle(canvas, x, y, 1, '#86efac', '#dcfce7')
  }
}

/** A small green plus sign: the sign for healing. */
const plus = (canvas, x, y) => {
  twinkle(canvas, x, y, 2, '#22c55e', '#bbf7d0')
}
