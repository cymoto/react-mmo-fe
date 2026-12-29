/**
 * Revive: a column of golden light rising from the ground through the fallen
 * one, growing taller each frame, with sparks drifting up beside it.
 */
import { noise, oval, twinkle } from './parts/shapes.mjs'

export const id = 'revive'
export const frames = 4
export const size = 32

export const draw = (canvas, frame) => {
  const top = 28 - (frame + 1) * 7
  oval(canvas, 16, 29, 10, 2.5, '#a16207')
  for (let y = top; y <= 29; y++) {
    for (let x = 11; x <= 20; x++) canvas.set(x, y, x < 13 || x > 18 ? '#facc15' : '#fef3c7')
  }
  for (let i = 0; i < 5; i++) {
    const x = noise(i) > 0.5 ? 6 + Math.round(noise(i + 7) * 3) : 23 + Math.round(noise(i + 7) * 3)
    const y = 28 - ((Math.round(noise(i + 30) * 24) + frame * 6) % 26)
    twinkle(canvas, x, y, 1, '#fde68a')
  }
}
