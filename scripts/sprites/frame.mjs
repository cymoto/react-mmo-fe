/**
 * The shared frame grid and poses for every sprite sheet (see scripts/draw-sprite-sheets.mjs).
 *
 * Every sheet is a grid of FRAME x FRAME frames: one row per animation, one
 * column per frame. Every layer (body, armor, weapon) is drawn from the same
 * pose for each frame, which is what keeps the layers lined up when the game
 * stacks them. Don't change FRAME, ROWS, FRAMES_PER_ROW or POSES without
 * redrawing every sheet, and say so in public/art/sprites/README.md.
 */
import { Canvas, material, tint } from '../pixel-canvas.mjs'

export { Canvas, material, tint }

/** Every frame is this many pixels wide and tall. */
export const FRAME = 48
/**
 * The heroes' animations, one row each, in this order. Each has FRAMES_PER_ROW frames.
 * - shoot-bow: nock an arrow, draw the string back to the cheek, let go.
 * - shoot-gun: raise a gun to the shoulder, aim down it, fire and kick back.
 */
export const ROWS = ['idle', 'walk', 'swing', 'shoot-bow', 'shoot-gun', 'cast']
export const FRAMES_PER_ROW = 4
/** Enemy sheets have two rows: idle, then their attack. */
export const ENEMY_ROWS = ['idle', 'attack']

/**
 * A pose says where the parts are in one 48 x 48 frame (x from the left, y from the top).
 * - bob: how far the head and body sink (breathing, stepping).
 * - front / back: the arm nearer to us and the one behind. hand is where the hand is.
 * - feet: [front foot, back foot].
 * - aim: which way a held weapon points from the front hand, as [dx, dy].
 * - raised: true when the front arm is up behind the head (winding up a swing), so it's drawn before the head.
 */
export const STRAIGHT_FEET = [[26, 45], [22, 45]]
export const SWORD_DOWN = [0.45, 0.9]

export const POSES = {
  idle: [
    { bob: 0, front: [29, 32], back: [19, 32], feet: STRAIGHT_FEET, aim: SWORD_DOWN },
    { bob: 0, front: [29, 32], back: [19, 32], feet: STRAIGHT_FEET, aim: SWORD_DOWN },
    { bob: 1, front: [29, 33], back: [19, 33], feet: STRAIGHT_FEET, aim: SWORD_DOWN },
    { bob: 1, front: [29, 33], back: [19, 33], feet: STRAIGHT_FEET, aim: SWORD_DOWN },
  ],
  walk: [
    { bob: 0, front: [27, 32], back: [22, 31], feet: [[30, 45], [18, 45]], aim: SWORD_DOWN },
    { bob: 1, front: [29, 33], back: [20, 33], feet: [[25, 44], [23, 45]], aim: SWORD_DOWN },
    { bob: 0, front: [31, 31], back: [18, 32], feet: [[18, 45], [30, 45]], aim: SWORD_DOWN },
    { bob: 1, front: [29, 33], back: [20, 33], feet: [[23, 45], [25, 44]], aim: SWORD_DOWN },
  ],
  swing: [
    { bob: 0, front: [21, 14], back: [19, 30], feet: [[28, 45], [19, 45]], aim: [-0.6, -0.8], raised: true },
    { bob: 0, front: [27, 11], back: [20, 29], feet: [[28, 45], [19, 45]], aim: [0.3, -0.95], raised: true },
    { bob: 1, front: [35, 24], back: [21, 30], feet: [[30, 45], [19, 45]], aim: [0.95, 0.3] },
    { bob: 1, front: [33, 32], back: [21, 31], feet: [[30, 45], [19, 45]], aim: [0.6, 0.8] },
  ],
  // Bow: the front arm holds the bow out while the back hand nocks, draws and lets go of the string.
  'shoot-bow': [
    { bob: 0, front: [33, 24], back: [29, 25], feet: [[28, 45], [19, 45]], aim: [0, 1] },
    { bob: 0, front: [35, 23], back: [25, 23], feet: [[28, 45], [19, 45]], aim: [0, 1] },
    { bob: 0, front: [35, 23], back: [23, 23], feet: [[28, 45], [19, 45]], aim: [0, 1] },
    { bob: 0, front: [35, 23], back: [21, 21], feet: [[28, 45], [19, 45]], aim: [0, 1] },
  ],
  // Gun: brought up from the hip, settled at the shoulder (back hand at the trigger, front hand
  // under the barrel), held steady, then the shot kicks both hands back a pixel.
  'shoot-gun': [
    { bob: 0, front: [31, 28], back: [25, 28], feet: [[28, 45], [19, 45]], aim: [1, -0.45] },
    { bob: 0, front: [34, 23], back: [27, 23], feet: [[28, 45], [19, 45]], aim: [1, 0] },
    { bob: 0, front: [34, 23], back: [27, 23], feet: [[28, 45], [19, 45]], aim: [1, 0] },
    { bob: 0, front: [33, 23], back: [26, 23], feet: [[28, 45], [19, 45]], aim: [1, 0] },
  ],
  cast: [
    { bob: 0, front: [29, 27], back: [27, 28], feet: STRAIGHT_FEET, aim: SWORD_DOWN },
    { bob: 0, front: [33, 21], back: [31, 22], feet: STRAIGHT_FEET, aim: [0.7, -0.7] },
    { bob: 1, front: [36, 19], back: [34, 20], feet: STRAIGHT_FEET, aim: [0.7, -0.7] },
    { bob: 1, front: [34, 22], back: [32, 23], feet: STRAIGHT_FEET, aim: [0.7, -0.7] },
  ],
}

/**
 * The rows a weapon sheet draws: walking about with it (idle, walk), its own
 * attack row, and cast (a hero holding any weapon can still cast a spell).
 * Its other attack rows stay empty, so a sword has no shooting frames.
 */
export const weaponRows = (attackRow = 'swing') => {
  return ROWS.filter((row) => row === 'idle' || row === 'walk' || row === 'cast' || row === attackRow)
}

/** Where a pose's head, shoulders and hips are (they move with bob). */
export const joints = (pose) => {
  const b = pose.bob
  return {
    head: [24, 13 + b],
    frontShoulder: [27, 24 + b],
    backShoulder: [21, 24 + b],
    frontHip: [26, 34 + b],
    backHip: [22, 34 + b],
  }
}

/** A point partway from a to b, for elbows and knees, pushed out a little so limbs bend. */
export const bend = (a, b, push) => {
  return [(a[0] + b[0]) / 2 + push[0], (a[1] + b[1]) / 2 + push[1]]
}


/** A material a little lighter (amount > 0) or darker (amount < 0). */
export const tintMat = (mat, amount) => {
  return material(tint(mat.base, amount))
}

/** A direction made one pixel long. */
export const unit = ([x, y]) => {
  const length = Math.hypot(x, y) || 1
  return [x / length, y / length]
}

/** A one-pixel string between two points. */
export const stringLine = (canvas, [x0, y0], [x1, y1]) => {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
  for (let i = 0; i <= steps; i++) canvas.set(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), '#e8e2d0')
}

