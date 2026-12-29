/**
 * The body every automaton in this folder shares (automaton.mjs, automaton-archer.mjs,
 * automaton-rifleman.mjs, automaton-mortarman.mjs), the same look as their still
 * pictures (public/art/enemies/automaton*.svg): a brass-and-steel robot with no legs.
 * It floats a couple of pixels above an iron ball, with a faint teal glow in the
 * gap, and the ball rolls under it.
 *
 * This file sits in the parts/ sub-folder on purpose: scripts/draw-sprite-sheets.mjs
 * only loads the .mjs files directly inside enemies/, so a helper here isn't
 * mistaken for an enemy.
 *
 * Like drawSkeleton (parts/undead-bones.mjs), it's drawn back to front, and
 * each automaton slips its own gear in between with "hooks".
 */
import { joints, material } from '../../frame.mjs'

export const BRASS = material('#c9963a')
export const STEEL = material('#9aa3b5')
const DARK_STEEL = material('#6a7286')
const IRON = material('#4a505e')
const SLIT = material('#15121e')
const GLOW = '#67e8f9'
const FAINT_GLOW = '#2b8a8f'

/** Where the ball sits in every frame: its middle and how big it is. The body floats above it. */
const BALL = { x: 24, y: 41, r: 6 }

/**
 * Gives each pose in a row a `roll`: how far round the ball has turned in
 * that frame (one step is an eighth of a turn). Pass rolling = false for a
 * shooter's attack row, where the ball stays still (it can't move and shoot).
 */
export const withRoll = (poses, rolling = true) => {
  return poses.map((pose, index) => ({ ...pose, roll: rolling ? index : 0 }))
}

/**
 * Draws an automaton in a pose (see POSES in frame.mjs; feet are ignored, it has none).
 * Hooks (all optional), each called with (canvas, j) where j is the pose's joints:
 * - behind: before anything else (a quiver or a smokestack on its back).
 * - onBody: over the body, under the head and front arm (a strap).
 * - onHead: over the head (a crest, an antenna).
 * - inFront: last of all (the weapon in its hands).
 */
export const drawAutomaton = (canvas, pose, hooks = {}) => {
  const j = joints(pose)
  const call = (hook) => hooks[hook]?.(canvas, j)
  call('behind')
  drawBall(canvas, pose.roll ?? 0)
  drawGlow(canvas, pose.bob)
  metalArm(canvas, j.backShoulder, pose.back, DARK_STEEL)
  drawBody(canvas, pose.bob)
  call('onBody')
  if (pose.raised) metalArm(canvas, j.frontShoulder, pose.front, STEEL)
  drawHead(canvas, j.head)
  call('onHead')
  if (!pose.raised) metalArm(canvas, j.frontShoulder, pose.front, STEEL)
  call('inFront')
}

/**
 * The iron ball. A brass band runs across it through its middle, with a
 * rivet at each end; turning the band each frame is what makes it look like
 * it's rolling. The shine stays at the top left, where the light is.
 */
const drawBall = (canvas, roll) => {
  const { x, y, r } = BALL
  canvas.ellipse(x, y, r, r, IRON)
  const angle = (roll * Math.PI) / 4
  const [dx, dy] = [Math.cos(angle) * (r - 1), Math.sin(angle) * (r - 1)]
  canvas.line([x - dx, y - dy], [x + dx, y + dy], 1.6, BRASS, { edge: false })
  canvas.dots([[Math.round(x - dx * 0.6), Math.round(y - dy * 0.6)], [Math.round(x + dx * 0.6), Math.round(y + dy * 0.6)]], BRASS.edge)
  canvas.dots([[x - 3, y - 4], [x - 4, y - 3]], STEEL.light)
}

/**
 * The faint glow in the gap between the floating body and the ball (y 33 and 34): bright in the
 * middle, dimmer at the sides. When the body bobs down (bob 1) the gap is one pixel, so only one row shows.
 */
const drawGlow = (canvas, bob) => {
  const y = 34
  canvas.dots([[20, y], [21, y], [27, y], [28, y]], FAINT_GLOW)
  canvas.dots([[22, y], [23, y], [24, y], [25, y], [26, y]], GLOW)
  if (bob === 0) canvas.dots([[22, y - 1], [23, y - 1], [24, y - 1], [25, y - 1], [26, y - 1]], FAINT_GLOW)
}

/** A barrel-shaped brass body with a steel collar, rivets down its sides and a steel gear on the chest. */
const drawBody = (canvas, bob) => {
  canvas.ellipse(24, 28 + bob, 7, 4, BRASS)
  canvas.rect(17, 21 + bob, 31, 28 + bob, BRASS)
  canvas.rect(18, 20 + bob, 30, 21 + bob, STEEL)
  for (const y of [23, 27]) canvas.dots([[18, y + bob], [30, y + bob]], BRASS.edge)
  drawGear(canvas, [26, 25 + bob])
}

/** A small steel gear: a round plate with four teeth and a dark hub. */
const drawGear = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 2.6, 2.6, STEEL)
  canvas.dots([[x, y - 3], [x, y + 3], [x - 3, y], [x + 3, y]], STEEL.shade)
  canvas.dots([[x, y]], IRON.base)
}

/** A domed steel head on a brass neck, facing right, with a glowing slit for an eye. */
const drawHead = (canvas, [hx, hy]) => {
  canvas.rect(hx - 3, hy + 6, hx + 3, hy + 7, BRASS)
  canvas.ellipse(hx, hy, 7, 6.5, STEEL)
  canvas.rect(hx - 7, hy, hx + 7, hy + 3, STEEL)
  canvas.rect(hx - 1, hy - 1, hx + 6, hy + 1, SLIT, { edge: false })
  canvas.dots([[hx + 1, hy], [hx + 2, hy], [hx + 3, hy], [hx + 4, hy], [hx + 5, hy]], GLOW)
  canvas.dots([[hx - 4, hy - 4], [hx - 3, hy - 5]], '#ffffff')
  canvas.dots([[hx - 5, hy + 2], [hx + 5, hy + 2]], STEEL.edge)
}

/** A jointed steel arm: a brass ball at the shoulder, two pieces with an elbow between, and a clamp hand. */
const metalArm = (canvas, shoulder, hand, mat) => {
  const elbow = [(shoulder[0] + hand[0]) / 2, (shoulder[1] + hand[1]) / 2 + 1]
  canvas.line(shoulder, elbow, 2.5, mat)
  canvas.line(elbow, hand, 2.5, mat)
  canvas.ellipse(...shoulder, 2.2, 2.2, BRASS)
  canvas.ellipse(...elbow, 1.4, 1.4, IRON, { edge: false })
  clampHand(canvas, hand)
}

/** A brass clamp for a hand, drawn over whatever it holds. */
export const clampHand = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 1.8, 1.8, BRASS, { edge: false })
}
