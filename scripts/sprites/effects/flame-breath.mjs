/**
 * The dragon's flame breath: a roaring stream of fire across the whole frame,
 * narrow at the left (the dragon's jaws) and spreading wide to the right,
 * white-hot in the middle and dark red at its ragged edges. The game stretches
 * this frame across from the dragon to each hero it burns (a "beam", like
 * Lightning Bolt), so it's drawn edge to edge. Each frame licks a different way.
 */
import { flatPolygon, noise } from './parts/shapes.mjs'

export const id = 'flame-breath'
export const frames = 4
export const size = 32

const MIDDLE = 16

/** The fire's layers, outside in: each is narrower than the one before. */
const LAYERS = [
  { color: '#991b1b', width: 1 },
  { color: '#ea580c', width: 0.75 },
  { color: '#f59e0b', width: 0.5 },
  { color: '#fef3c7', width: 0.2 },
]

export const draw = (canvas, frame) => {
  for (const layer of LAYERS) flatPolygon(canvas, cone(frame, layer.width), layer.color)
  sparks(canvas, frame)
}

/**
 * The outline of one layer: across the frame, its half-height grows from 1 to 14 (times the
 * layer's width), with a wobble that changes each frame so the fire seems to move.
 */
const cone = (frame, width) => {
  const top = []
  const bottom = []
  for (let x = 0; x <= 32; x += 4) {
    const half = (1 + (x / 32) * 13) * width
    const wobble = (noise(frame * 17 + x) - 0.5) * 4 * width
    top.push([x, MIDDLE - half + wobble])
    bottom.unshift([x, MIDDLE + half + wobble])
  }
  return [...top, ...bottom]
}

/** A few sparks flying off the edges. */
const sparks = (canvas, frame) => {
  for (let i = 0; i < 6; i++) {
    const x = 8 + Math.round(noise(frame * 31 + i) * 23)
    const side = i % 2 ? 1 : -1
    canvas.set(x, MIDDLE + side * Math.round(3 + (x / 32) * 13), '#fde68a')
  }
}
