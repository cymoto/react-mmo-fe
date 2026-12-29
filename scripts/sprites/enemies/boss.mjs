/**
 * The boss: a skeleton lord a little bigger than the other skeletons, with a
 * gold crown, a purple robe, a dark red cape and a black greatsword (the dark
 * blade). Its attack is an overhead swing: the blade goes back over its
 * shoulder (wind-up), then sweeps down in front with a purple slash.
 *
 * It uses the shared hero pose fields (front, back, feet, aim, raised) but its
 * own, bigger joints, so it stands taller than a plain skeleton.
 * Drawn facing right; the sheet is mirrored so it faces left.
 */
import { material, POSES } from '../frame.mjs'
import { boneLimb, ribcage, skull, weaponAxis } from './armored-skeleton.mjs'

export const id = 'boss'

// Colours from the still picture (public/art/enemies/boss.svg) and the dark blade.
const BONE = material('#ece6d2')
const DARK_BONE = material('#b8b09a')
const GOLD = material('#e2b848')
const RUBY = '#e11d48'
const ROBE = material('#6d28d9')
const CAPE = material('#9f1239')
const BLADE = material('#3a3a4a')
const BLADE_EDGE = '#c084fc'
const GRIP = material('#2a2a3a')
const GUARD = material('#4c1d95')
const POMMEL = material('#7c3aed')
const SLASH = material('#c084fc')

/** Standing still, the blade pointing down at its side. */
const IDLE = POSES.idle.map((pose) => ({ ...pose, front: [pose.front[0] + 1, pose.front[1]], aim: [0.3, 0.95] }))

/** The swing: blade back over the shoulder, blade straight up, the slash in front, the follow-through. */
const SWING = [
  { bob: 0, front: [20, 18], back: [19, 30], feet: [[29, 46], [19, 46]], aim: [-0.6, -0.8], raised: true },
  { bob: 0, front: [34, 18], back: [20, 29], feet: [[29, 46], [19, 46]], aim: [0.15, -1], raised: true },
  { bob: 1, front: [33, 26], back: [21, 30], feet: [[31, 46], [19, 46]], aim: [0.95, 0.3], slash: true },
  { bob: 1, front: [32, 32], back: [21, 31], feet: [[31, 46], [19, 46]], aim: [0.6, 0.8] },
]

export const rows = { idle: IDLE, attack: SWING }

export const draw = (canvas, pose) => {
  const j = bossJoints(pose)
  cape(canvas, pose.bob)
  boneLimb(canvas, j.backShoulder, pose.back, DARK_BONE, 3)
  for (const [x, y] of pose.feet) canvas.rect(x - 2, y - 2, x + 3, y, BONE)
  ribcage(canvas, pose.bob, BONE)
  robe(canvas, pose.bob)
  if (pose.slash) slashArc(canvas, j.frontShoulder)
  // A raised sword arm goes behind the head; a lowered one in front.
  if (pose.raised) swordArm(canvas, j, pose)
  skull(canvas, j.head, BONE, 1.05)
  crown(canvas, j.head)
  if (!pose.raised) swordArm(canvas, j, pose)
}

/** The boss's head, shoulders and hips: higher than a hero's, so it stands taller. */
const bossJoints = (pose) => {
  const b = pose.bob
  return { head: [24, 11 + b], frontShoulder: [28, 23 + b], backShoulder: [19, 23 + b] }
}

/** A dark red cape hanging behind, wider at the bottom. */
const cape = (canvas, bob) => {
  canvas.polygon([[17, 21 + bob], [31, 21 + bob], [36, 46], [12, 46]], CAPE)
}

/** A long purple robe over the ribs, with a gold stripe and a gold belt. */
const robe = (canvas, bob) => {
  canvas.polygon([[18, 22 + bob], [30, 22 + bob], [32, 44], [16, 44]], ROBE)
  canvas.rect(23, 22 + bob, 24, 44, GOLD, { edge: false })
  canvas.rect(18, 32 + bob, 30, 33 + bob, GOLD)
  canvas.dots([[23, 32 + bob], [24, 32 + bob]], RUBY)
}

/** A gold crown with three points, each with a red gem. */
const crown = (canvas, [x, y]) => {
  const top = y - 8
  canvas.polygon([[x - 8, top + 3], [x - 7, top - 4], [x - 4, top], [x, top - 6], [x + 4, top], [x + 7, top - 4], [x + 8, top + 3]], GOLD)
  canvas.dots([[x, top - 2], [x - 6, top - 1], [x + 6, top - 1]], RUBY)
}

/** The sword arm and the dark blade in its hand. */
const swordArm = (canvas, j, pose) => {
  boneLimb(canvas, j.frontShoulder, pose.front, BONE, 3)
  darkBlade(canvas, pose)
}

/** The dark blade: purple pommel, dark grip, purple guard with a ruby, and a long black blade with a glowing edge. */
const darkBlade = (canvas, pose) => {
  const { at } = weaponAxis(pose.front, pose.aim)
  canvas.ellipse(...at(-4), 1.6, 1.6, POMMEL)
  canvas.line(at(-3), at(1), 2.5, GRIP)
  canvas.line(at(1, -4), at(1, 4), 2.5, GUARD)
  canvas.dots([at(1).map(Math.round)], RUBY)
  canvas.polygon([at(2, -2), at(14, -2), at(17, 0), at(14, 2), at(2, 2)], BLADE)
  for (let t = 3; t <= 13; t++) canvas.dots([at(t, -1.5).map(Math.round)], BLADE_EDGE)
}

/** A purple crescent of light showing where the blade just swept. */
const slashArc = (canvas, [sx, sy]) => {
  for (let i = 0; i <= 14; i++) {
    const angle = -1.3 + (i / 14) * 1.7
    const [cx, cy] = [sx + Math.cos(angle) * 17, sy + Math.sin(angle) * 17]
    const thickness = 1.5 * Math.sin((i / 14) * Math.PI) + 0.5
    canvas.ellipse(cx, cy, thickness, thickness, SLASH, { edge: false, flat: true })
  }
}
