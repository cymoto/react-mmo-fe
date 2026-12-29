/**
 * The bony body that every skeleton enemy in this folder shares: the same
 * bones as skeleton.mjs, plus a red glow in the eye sockets like the still
 * pictures (public/art/enemies/*.svg).
 *
 * This file sits in a sub-folder on purpose: scripts/draw-sprite-sheets.mjs
 * only loads the .mjs files directly inside enemies/, so a helper here isn't
 * mistaken for an enemy.
 *
 * A skeleton is drawn back to front, so nearer parts cover farther ones:
 * back leg and arm, then the ribs, then the front leg, the skull and the
 * front arm. Each enemy can slip its own clothes and gear in between with
 * the "hooks" below (functions called at the right moment).
 */
import { bend, joints, material } from '../../frame.mjs'

export const BONE = material('#e8e2d0')
export const DARK_BONE = material('#a89f88')
const SOCKET = material('#1b1f2a')
const EYE_GLOW = '#f87171'

/**
 * Draws a skeleton in a pose (see POSES in frame.mjs for the pose fields).
 * Hooks (all optional):
 * - behind(canvas, j): before anything else (a keg on the back, a spear held behind).
 * - onBody(canvas, j): over the ribs, under the front leg (a robe, a mantle).
 * - onHead(canvas, j): over the skull (a hood, a hat, a helmet).
 * - inFront(canvas, j): last of all (a weapon held in the front hand, a shield).
 * - noLegs: true to leave the leg bones out (under a long robe).
 * `j` is the pose's joints (head, shoulders, hips) so the hooks can line things up.
 */
export const drawSkeleton = (canvas, pose, hooks = {}) => {
  const j = joints(pose)
  const call = (hook) => hooks[hook]?.(canvas, j)
  call('behind')
  if (!hooks.noLegs) boneLimb(canvas, j.backHip, pose.feet[1], DARK_BONE)
  boneLimb(canvas, j.backShoulder, pose.back, DARK_BONE)
  drawRibs(canvas, pose.bob)
  call('onBody')
  if (!hooks.noLegs) boneLimb(canvas, j.frontHip, pose.feet[0], BONE)
  if (pose.raised) boneLimb(canvas, j.frontShoulder, pose.front, BONE)
  drawSkull(canvas, j.head)
  call('onHead')
  if (!pose.raised) boneLimb(canvas, j.frontShoulder, pose.front, BONE)
  call('inFront')
}

/** Spine, three ribs and the pelvis. */
const drawRibs = (canvas, bob) => {
  canvas.rect(23, 23 + bob, 24, 34 + bob, BONE)
  for (const y of [24, 27, 30]) canvas.rect(19, y + bob, 28, y + 1 + bob, BONE)
  canvas.rect(20, 33 + bob, 27, 35 + bob, BONE)
}

/** A skull facing right: round head, dark eye sockets with an ember in each (red unless told), and teeth. */
export const drawSkull = (canvas, [hx, hy], eyeGlow = EYE_GLOW) => {
  canvas.ellipse(hx, hy, 8, 7.5, BONE)
  canvas.rect(hx + 2, hy - 1, hx + 4, hy + 1, SOCKET, { edge: false })
  canvas.rect(hx - 3, hy - 1, hx - 1, hy + 1, SOCKET, { edge: false })
  canvas.dots([[hx + 3, hy], [hx - 2, hy]], eyeGlow)
  canvas.rect(hx - 2, hy + 4, hx + 4, hy + 5, DARK_BONE)
}

/** A thin bone from one joint to the next, with a knob (elbow or knee) in the middle. */
export const boneLimb = (canvas, from, to, bone = BONE) => {
  const middle = bend(from, to, [0, 0])
  canvas.line(from, middle, 2.5, bone)
  canvas.line(middle, to, 2.5, bone)
  canvas.ellipse(middle[0], middle[1], 1.6, 1.6, bone, { edge: false })
}

/** A bony hand: a small knob at the end of an arm, drawn over whatever it's holding. */
export const boneHand = (canvas, [x, y], bone = BONE) => {
  canvas.ellipse(x, y, 1.8, 1.8, bone, { edge: false })
}

/** A small flame: a yellow-white spark with orange around it, flickering by frame number. */
export const spark = (canvas, [x, y], flicker = 0) => {
  const arms = flicker % 2 === 0 ? [[1, 0], [-1, 0], [0, -1], [0, 1]] : [[1, -1], [-1, -1], [1, 1], [-1, 1]]
  canvas.dots(arms.map(([dx, dy]) => [x + dx, y + dy]), '#f59e0b')
  canvas.dots([[x, y]], '#fef3c7')
}
