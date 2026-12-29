/**
 * Dr Warmachine's cannonball, flying right fast: a big black iron ball with a
 * shine, trailing a smoky streak and a few sparks that change each frame.
 * (It leaves with a muzzle flash and bursts into a blast where it lands; see
 * src/config/effects.ts.)
 */
import { disc, noise, thinLine } from './parts/shapes.mjs'

export const id = 'cannon-shell'
export const frames = 4
export const size = 24

export const draw = (canvas, frame) => {
  const trail = [12, 15, 11, 14][frame]
  // The smoky trail behind it: a grey streak, thinner at the far end.
  for (const [dy, color] of [[-2, '#6b7280'], [0, '#9ca3af'], [2, '#6b7280']]) thinLine(canvas, [16 - trail + Math.abs(dy), 12 + dy], [14, 12 + dy], color)
  // A few sparks thrown off the ball.
  for (let i = 0; i < 3; i++) canvas.set(Math.round(6 + noise(frame * 7 + i) * 8), Math.round(8 + noise(frame * 5 + i + 20) * 8), '#fbbf24')
  disc(canvas, 16, 12, 5, '#1f2328')
  disc(canvas, 15, 11, 3.2, '#3a3f4b')
  canvas.set(14, 9, '#ffffff')
  canvas.set(13, 10, '#9aa3b5')
}
