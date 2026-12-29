/**
 * A crossbow bolt, pointing right: shorter and thicker than an arrow, with a
 * square steel head and stubby red vanes. A faint streak trails behind it
 * and grows and shrinks from frame to frame, so it reads as fast.
 */
import { material, thinLine } from './parts/shapes.mjs'

export const id = 'crossbow-bolt'
export const frames = 4
export const size = 16

const SHAFT = material('#7c5532')
const HEAD = material('#a8b0c0')
const VANE = material('#c0392b')
const STREAK = '#cbd5e1'

export const draw = (canvas, frame) => {
  const streak = [3, 5, 4, 6][frame]
  thinLine(canvas, [Math.max(0, 4 - streak), 8], [3, 8], STREAK)
  canvas.rect(4, 7, 11, 8, SHAFT, { edge: false })
  canvas.polygon([[11, 6], [15, 7.5], [15, 8.5], [11, 10]], HEAD, { edge: false })
  canvas.polygon([[3, 5], [7, 7], [4, 7]], VANE, { edge: false })
  canvas.polygon([[3, 11], [7, 9], [4, 9]], VANE, { edge: false })
  canvas.outline()
}
