/**
 * A mortar shell, lobbed high: a round black iron ball with a shine, and a
 * short fuse on top whose spark flickers from frame to frame.
 */
import { disc, material, twinkle } from './parts/shapes.mjs'

export const id = 'mortar-shell'
export const frames = 4
export const size = 16

const IRON = material('#3a3f4b')

export const draw = (canvas, frame) => {
  canvas.ellipse(8, 10, 5, 5, IRON)
  canvas.dots([[6, 7], [7, 7], [6, 8]], '#9aa3b5')
  // The fuse: two pixels of cord, then the spark.
  canvas.dots([[10, 5], [11, 4]], '#a16207')
  const spark = [1, 2, 1, 0][frame]
  disc(canvas, 12, 3, 1.4, '#f59e0b')
  twinkle(canvas, 12, 3, spark, '#fde68a')
  canvas.outline()
}
