/**
 * A slash: the white streak a blade leaves as it cuts, played once on the
 * target at the moment of the hit. A thin start, the full curved streak,
 * the streak thinning out, then a few sparks.
 */
import { noise, ring } from './parts/shapes.mjs'

export const id = 'slash'
export const frames = 4
export const size = 24

export const draw = (canvas, frame) => {
  if (frame === 3) return sparks(canvas)
  const thickness = [1.5, 3.5, 2][frame]
  // The streak is part of a ring, cut down to the arc from the top right to the bottom left.
  ring(canvas, 4, 4, 18, thickness, frame === 1 ? '#ffffff' : '#e2e8f0')
  cutToArc(canvas, frame)
}

/** Clears the ring outside the arc; the arc grows across the first two frames. */
const cutToArc = (canvas, frame) => {
  const reach = frame === 0 ? 0.55 : 1
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      const angle = Math.atan2(y + 0.5 - 4, x + 0.5 - 4) / (Math.PI / 2)
      if (angle < 0.05 || angle > reach) canvas.set(x, y, null)
    }
  }
}

const sparks = (canvas) => {
  for (let i = 0; i < 6; i++) canvas.set(10 + Math.round(noise(i) * 10), 6 + Math.round(noise(i + 9) * 12), i % 2 ? '#fde68a' : '#ffffff')
}
