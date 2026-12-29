/**
 * A musket ball, flying right very fast: a small grey lead ball with a white
 * shine, and hot streaks of air trailing behind it that change length each frame.
 */
import { disc, thinLine } from './parts/shapes.mjs'

export const id = 'bullet'
export const frames = 4
export const size = 16

export const draw = (canvas, frame) => {
  const [long, short] = [[9, 5], [11, 7], [8, 6], [10, 4]][frame]
  thinLine(canvas, [12 - long, 8], [10, 8], '#fde68a')
  thinLine(canvas, [12 - short, 6], [9, 6], '#f8fafc')
  thinLine(canvas, [12 - short - 1, 10], [9, 10], '#f8fafc')
  disc(canvas, 12, 8.5, 2.6, '#4b5563')
  disc(canvas, 11.6, 8, 1.6, '#9ca3af')
  canvas.set(11, 7, '#ffffff')
}
