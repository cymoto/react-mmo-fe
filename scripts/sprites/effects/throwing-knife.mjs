/**
 * A throwing knife, spinning as it flies: the same little knife (steel blade,
 * dark wrapped handle) turned a quarter round in each frame.
 */
import { material, turn } from './parts/shapes.mjs'

export const id = 'throwing-knife'
export const frames = 4
export const size = 16

const BLADE = material('#d4d9e4')
const HANDLE = material('#4a3426')
const CENTRE = [8, 8]

export const draw = (canvas, frame) => {
  // Frame 0 points right (blade forward), then each frame turns it 90 degrees.
  const angle = (frame * Math.PI) / 2
  const at = (x, y) => turn([x, y], CENTRE, angle)
  canvas.polygon([at(8, 6.5), at(14, 8), at(8, 9.5)], BLADE, { edge: false })
  canvas.polygon([at(7, 6), at(8.5, 6), at(8.5, 10), at(7, 10)], material('#8a8f9c'), { edge: false })
  canvas.polygon([at(2.5, 7), at(7, 7), at(7, 9), at(2.5, 9)], HANDLE, { edge: false })
  canvas.outline()
}
