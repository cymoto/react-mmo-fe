/**
 * A dark orb of stolen life (the necromancer's siphon and the wraith's life
 * drain): a purple ball with a black heart, wisps curling off it, pulsing
 * bigger and smaller from frame to frame.
 */
import { disc } from './parts/shapes.mjs'

export const id = 'dark-orb'
export const frames = 4
export const size = 16

export const draw = (canvas, frame) => {
  const pulse = [0, 0.6, 1, 0.6][frame]
  disc(canvas, 8, 8, 5.5 + pulse, '#581c87')
  disc(canvas, 8, 8, 4 + pulse, '#9333ea')
  disc(canvas, 8, 8, 2, '#1e0b2e')
  // Wisps: a few pixels trailing behind, moving round with the frames.
  const wisps = [[[1, 6], [2, 10]], [[2, 5], [1, 9]], [[1, 7], [2, 11]], [[2, 4], [1, 8]]][frame]
  canvas.dots(wisps, '#c084fc')
  canvas.set(6, 6, '#e9d5ff')
}
