/**
 * A skeleton with a rusty sword. Its attack is the same overhead chop as the hero's swing.
 *
 * Each enemy file exports `id` (the enemy kind, as in src/config/enemies.ts),
 * `rows` (the poses for each row in ENEMY_ROWS: idle, attack) and
 * `draw(canvas, pose, row)`. Draw it facing right: the sheet is mirrored so
 * enemies face left, toward the heroes. scripts/draw-sprite-sheets.mjs finds
 * every file in this folder by itself.
 */
import { bend, joints, material, POSES, tint } from '../frame.mjs'
import { draw as drawSword } from '../weapons/short-sword.mjs'

export const id = 'skeleton'

export const rows = { idle: POSES.idle, attack: POSES.swing }

export const draw = (canvas, pose) => {
  const bone = material('#e8e2d0')
  const dark = material('#a89f88')
  const j = joints(pose)
  boneLimb(canvas, j.backHip, pose.feet[1], dark)
  boneLimb(canvas, j.backShoulder, pose.back, dark)
  // Spine, ribs and pelvis.
  canvas.rect(23, 23 + pose.bob, 24, 34 + pose.bob, bone)
  for (const y of [24, 27, 30]) canvas.rect(19, y + pose.bob, 28, y + 1 + pose.bob, bone)
  canvas.rect(20, 33 + pose.bob, 27, 35 + pose.bob, bone)
  boneLimb(canvas, j.frontHip, pose.feet[0], bone)
  if (pose.raised) boneLimb(canvas, j.frontShoulder, pose.front, bone)
  // Skull with dark eye sockets and teeth.
  const [hx, hy] = j.head
  canvas.ellipse(hx, hy, 8, 7.5, bone)
  canvas.rect(hx + 2, hy - 1, hx + 4, hy + 1, material('#1b1f2a'), { edge: false })
  canvas.rect(hx - 3, hy - 1, hx - 1, hy + 1, material('#1b1f2a'), { edge: false })
  canvas.rect(hx - 2, hy + 4, hx + 4, hy + 5, dark)
  if (!pose.raised) boneLimb(canvas, j.frontShoulder, pose.front, bone)
  drawRustySword(canvas, pose)
}

/** The hero's short sword, a shade darker (rust), drawn on its own canvas and copied in. */
const drawRustySword = (canvas, pose) => {
  const sword = new canvas.constructor(canvas.width, canvas.height)
  drawSword(sword, pose)
  sword.pixels.forEach((line, y) => line.forEach((color, x) => color && canvas.set(x, y, tint(color, -0.2))))
}

/** A thin bone from one joint to the next, with a knob in the middle. */
const boneLimb = (canvas, from, to, bone) => {
  const middle = bend(from, to, [0, 0])
  canvas.line(from, middle, 2.5, bone)
  canvas.line(middle, to, 2.5, bone)
  canvas.ellipse(middle[0], middle[1], 1.6, 1.6, bone, { edge: false })
}
