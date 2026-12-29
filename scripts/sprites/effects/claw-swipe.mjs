/**
 * A claw swipe: three red-and-white streaks raked across the target, played
 * once at the moment the dragon's claws hit. The streaks reach down from the
 * top right, grow to full length, fade to red, then leave a few drops.
 */
import { noise, thinLine } from './parts/shapes.mjs'

export const id = 'claw-swipe'
export const frames = 4
export const size = 24

/** Where each of the three streaks starts (top right) and ends (bottom left). */
const STREAKS = [
  [[13, 2], [3, 17]],
  [[17, 4], [7, 20]],
  [[21, 6], [11, 22]],
]

export const draw = (canvas, frame) => {
  if (frame === 3) return drops(canvas)
  const reach = frame === 0 ? 0.5 : 1
  const color = frame === 2 ? '#dc2626' : '#ffffff'
  for (const [start, end] of STREAKS) {
    const stop = [start[0] + (end[0] - start[0]) * reach, start[1] + (end[1] - start[1]) * reach]
    thinLine(canvas, [start[0] + 1, start[1]], [stop[0] + 1, stop[1]], '#f87171')
    thinLine(canvas, start, stop, color)
  }
}

/** A few red drops where the streaks were. */
const drops = (canvas) => {
  for (let i = 0; i < 7; i++) canvas.set(4 + Math.round(noise(i + 3) * 15), 6 + Math.round(noise(i + 21) * 14), i % 2 ? '#dc2626' : '#f87171')
}
