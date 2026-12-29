/**
 * An ice shard, flying right (the ice wizard's attack): a pale blue crystal
 * with a sharp point and a white shine, and a sparkle that moves around it.
 * Ice Wall shards use it too.
 */
import { material, twinkle } from './parts/shapes.mjs'

export const id = 'ice'
export const frames = 4
export const size = 16

const ICE = material('#7dd3fc')

export const draw = (canvas, frame) => {
  canvas.polygon([[2, 8], [6, 5], [11, 6], [15, 8], [11, 10], [6, 11]], ICE)
  canvas.dots([[6, 7], [7, 7], [8, 7], [11, 7]], '#f0f9ff')
  canvas.outline()
  const [x, y] = [[4, 3], [9, 3], [12, 12], [5, 13]][frame]
  twinkle(canvas, x, y, 1, '#e0f2fe')
}
