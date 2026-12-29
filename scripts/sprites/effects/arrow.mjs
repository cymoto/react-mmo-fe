/**
 * An arrow in flight, pointing right (the way every shot flies in a fight card):
 * a wooden shaft, a steel head at the front and white fletching at the back,
 * which flutters up and down a pixel from frame to frame.
 */
import { material } from './parts/shapes.mjs'

export const id = 'arrow'
/** Frames in the sheet (played left to right, looping while it flies). */
export const frames = 4
/** Each frame is this many pixels wide and tall. */
export const size = 24

const SHAFT = material('#9a6a3c')
const HEAD = material('#c4cad8')
const FEATHER = material('#f1f5f9')

export const draw = (canvas, frame) => {
  const flutter = [0, -1, 0, 1][frame]
  canvas.rect(5, 11, 18, 12, SHAFT, { edge: false })
  canvas.polygon([[18, 9], [23, 11.5], [18, 14]], HEAD, { edge: false })
  // Two feathers, top and bottom, bending with the flutter.
  canvas.polygon([[2, 9 + flutter], [8, 11], [5, 11]], FEATHER, { edge: false })
  canvas.polygon([[2, 14 + flutter], [8, 12], [5, 12]], FEATHER, { edge: false })
  canvas.outline()
}
