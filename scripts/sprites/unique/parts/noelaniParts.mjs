/**
 * The pieces of Noelani that both of her sheets draw: her standing sheet (../noelani.mjs, used
 * everywhere outside battle) and her mounted battle sheet (../noelani-mounted.mjs, riding a brown
 * horse). Keeping them here means a change to her arms, pistols or hair shows on both.
 */
import { Canvas, FRAME, bend, unit } from '../../frame.mjs'
import { noelaniHairDrawer } from './noelaniHair.mjs'
import { BELT, DARK_STEEL, GOLD, GRIP, PANTS, SKIN, STEEL, TOP } from './noelaniLook.mjs'

const drawHair = noelaniHairDrawer()

/** A colour a little darker, for the arm and leg further from us. */
export const darker = (mat) => {
  return { ...mat, base: mat.shade, light: mat.base }
}

/**
 * Her hair, laid over the frame. It's drawn on a canvas of its own first, because the hair styles
 * cut the face back out of the hair (wiping pixels), which would wipe her face too on this canvas.
 */
export const drawHairOver = (canvas, pose) => {
  const hair = new Canvas(FRAME, FRAME)
  drawHair(hair, pose)
  hair.pixels.forEach((line, y) => line.forEach((color, x) => color && canvas.set(x, y, color)))
}

/**
 * Her upper body: bare shoulders and midriff, the red crop top across the chest, and a belt with
 * a gold buckle where the baggy pants start. `b` is how far she sinks (the pose's bob).
 */
export const drawBody = (canvas, b) => {
  canvas.rect(19, 23 + b, 28, 31 + b, SKIN)
  canvas.rect(19, 24 + b, 28, 28 + b, TOP)
  canvas.rect(19, 32 + b, 28, 36 + b, PANTS)
  canvas.rect(19, 32 + b, 28, 32 + b, BELT, { edge: false })
  canvas.dots([[26, 32 + b], [27, 32 + b]], GOLD.base)
}

/** A bare arm (sleeveless top) from the shoulder to the hand, nearly straight. */
export const drawArm = (canvas, shoulder, hand, isBack) => {
  const skin = isBack ? darker(SKIN) : SKIN
  const elbow = bend(shoulder, hand, [-0.5, 1])
  canvas.line(shoulder, elbow, 3.5, skin)
  canvas.line(elbow, hand, 3, skin)
  canvas.ellipse(hand[0], hand[1], 2, 2, skin, { edge: false })
}

/**
 * A small flintlock pistol in the hand, its barrel pointing along `aim`: a steel barrel, a gold
 * lock where the hand holds it, and a dark wooden grip below. When `firing`, a flash at the muzzle
 * (and the pose tilts the barrel up: the kick).
 */
export const drawPistol = (canvas, hand, aim, firing, isBack) => {
  const d = unit(aim)
  // "Below the barrel" is a quarter turn round from the way it points.
  const down = [-d[1], d[0]]
  const along = (t, s = 0) => [hand[0] + d[0] * t + down[0] * s, hand[1] + d[1] * t + down[1] * s]
  canvas.line(along(0.5, 1), along(-1.5, 3.5), 2.2, GRIP)
  canvas.line(along(-1.5, -0.5), along(7.5, -0.5), 2.4, isBack ? DARK_STEEL : STEEL)
  canvas.dots([along(0, -1).map(Math.round)], GOLD.base)
  if (firing) drawMuzzleFlash(canvas, along(9.5, -0.5))
}

/** A small burst of fire at the muzzle: a yellow middle and orange points. */
export const drawMuzzleFlash = (canvas, [x, y]) => {
  const cx = Math.round(x)
  const cy = Math.round(y)
  canvas.dots([[cx, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]], '#fff3a0')
  canvas.dots([[cx + 2, cy], [cx - 1, cy - 1], [cx - 1, cy + 1], [cx + 1, cy - 2], [cx + 1, cy + 2]], '#f59e0b')
}
