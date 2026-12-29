/**
 * Firebolt: a dart of fire flying right, a white-hot head with yellow and
 * orange flame streaming back from it. The tail flickers between frames.
 */
import { disc, flatPolygon } from './parts/shapes.mjs'

export const id = 'firebolt'
export const frames = 4
export const size = 24

export const draw = (canvas, frame) => {
  const [tail, lift] = [[2, 0], [0, -1], [3, 1], [1, 0]][frame]
  flatPolygon(canvas, [[tail, 12 + lift], [12, 7], [19, 9], [21, 12], [19, 15], [12, 17]], '#c2410c')
  flatPolygon(canvas, [[tail + 5, 12 - lift], [14, 9], [20, 12], [14, 15]], '#f59e0b')
  disc(canvas, 17.5, 12, 3, '#fde68a')
  disc(canvas, 18, 12, 1.6, '#ffffff')
}
