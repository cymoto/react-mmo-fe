/**
 * A bone priest: a skeleton in a long white robe with gold trim and a tall
 * mitre, holding a holy mace. Its attack raises the mace while a holy glow
 * gathers around its head (wind-up), then brings it down in a bright flash
 * of light (the hit).
 *
 * Drawn facing right; the sheet is mirrored so it faces left.
 */
import { joints, material, POSES } from '../frame.mjs'
import { boneLimb, skull, weaponAxis } from './armored-skeleton.mjs'

export const id = 'bone_priest'

// Colours from the still picture (public/art/enemies/bone_priest.svg) and the holy mace.
const BONE = material('#ece6d2')
const ROBE = material('#e8ebf3')
const GOLD = material('#e2b848')
const MACE_SHAFT = material('#6a7286')
const MACE_GRIP = material('#1d2d54')
const GEM = material('#4a78c8')
const GLOW_OUTER = material('#fff6c8')
const GLOW_INNER = material('#fffdf0')

/** Standing still, the mace held upright like a sceptre. */
const IDLE = POSES.idle.map((pose) => ({ ...pose, aim: [0.15, -1] }))

/**
 * The attack, frame by frame. glow is how big the holy light around the mace
 * head is (0 for none); flash adds rays on the hit frame; raised means the
 * mace is up behind the head, so it's drawn before the skull.
 */
const SMITE = [
  { bob: 0, front: [23, 19], back: [20, 30], feet: [[27, 45], [21, 45]], aim: [-0.5, -1], glow: 4, raised: true },
  { bob: 0, front: [28, 15], back: [20, 29], feet: [[27, 45], [21, 45]], aim: [0.1, -1], glow: 7 },
  { bob: 1, front: [31, 22], back: [21, 30], feet: [[29, 45], [21, 45]], aim: [0.8, -0.6], glow: 7, flash: true },
  { bob: 1, front: [33, 28], back: [21, 31], feet: [[29, 45], [21, 45]], aim: [0.85, 0.4], glow: 3 },
]

export const rows = { idle: IDLE, attack: SMITE }

export const draw = (canvas, pose) => {
  const j = joints(pose)
  arm(canvas, j.backShoulder, pose.back, material('#c9cdd6'))
  robe(canvas, pose)
  if (pose.raised) maceWithGlow(canvas, pose)
  skull(canvas, j.head, BONE)
  mitre(canvas, j.head)
  if (!pose.raised) maceWithGlow(canvas, pose)
  arm(canvas, j.frontShoulder, pose.front, ROBE)
}

/** The mace, with its holy glow behind it when the pose has one. */
const maceWithGlow = (canvas, pose) => {
  if (pose.glow) holyGlow(canvas, maceHead(pose), pose.glow, pose.flash)
  holyMace(canvas, pose)
}

/** The long robe from the shoulders to the ground, a gold stripe down the front, and bony toes peeking out. */
const robe = (canvas, pose) => {
  const b = pose.bob
  for (const [x, y] of pose.feet) canvas.rect(x - 1, y - 1, x + 3, y, BONE)
  canvas.polygon([[18, 21 + b], [29, 21 + b], [32, 44], [15, 44]], ROBE)
  canvas.rect(23, 22 + b, 24, 43, GOLD, { edge: false })
  canvas.rect(15, 42, 32, 43, GOLD)
}

/** A tall pointed mitre on the skull, with a gold band and a gold cross. */
const mitre = (canvas, [x, y]) => {
  canvas.polygon([[x - 6, y - 4], [x - 1, y - 14], [x + 1, y - 14], [x + 6, y - 4]], ROBE)
  canvas.rect(x - 6, y - 5, x + 6, y - 4, GOLD)
  canvas.rect(x, y - 13, x, y - 7, GOLD, { edge: false })
  canvas.rect(x - 2, y - 11, x + 2, y - 11, GOLD, { edge: false })
}

/** A wide sleeve from the shoulder to the elbow, then a bony forearm and hand. */
const arm = (canvas, shoulder, hand, sleeve) => {
  const elbow = [(shoulder[0] + hand[0]) / 2 - 1, (shoulder[1] + hand[1]) / 2 + 1]
  canvas.line(shoulder, elbow, 4.5, sleeve)
  boneLimb(canvas, elbow, hand, BONE, 2.2)
}

/** Where the mace head is: 11 pixels up the shaft from the hand. */
const maceHead = (pose) => {
  return weaponAxis(pose.front, pose.aim).at(11)
}

/** The holy mace: blue grip, steel shaft and a gold flanged head with a blue gem. */
const holyMace = (canvas, pose) => {
  const { at } = weaponAxis(pose.front, pose.aim)
  canvas.line(at(-4), at(3), 2.5, MACE_GRIP)
  canvas.line(at(3), at(9), 2, MACE_SHAFT)
  const [hx, hy] = maceHead(pose)
  for (const side of [-1, 1]) canvas.polygon([at(9, side * 2), at(11, side * 5), at(13, side * 2)], GOLD)
  canvas.ellipse(hx, hy, 3, 3, GOLD)
  canvas.dots([[Math.round(hx), Math.round(hy)]], GEM.base)
}

/** A soft round glow around the mace head; on the hit frame it bursts with rays. */
const holyGlow = (canvas, [x, y], size, flash) => {
  canvas.ellipse(x, y, size, size, GLOW_OUTER, { edge: false, flat: true })
  canvas.ellipse(x, y, size * 0.7, size * 0.7, GLOW_INNER, { edge: false, flat: true })
  if (flash) {
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8
      const near = [x + Math.cos(angle) * (size + 1), y + Math.sin(angle) * (size + 1)]
      const far = [x + Math.cos(angle) * (size + 4), y + Math.sin(angle) * (size + 4)]
      canvas.line(near, far, 1.2, GLOW_INNER, { edge: false, flat: true })
    }
  } else {
    canvas.dots([[Math.round(x - size - 2), Math.round(y)], [Math.round(x + size + 1), Math.round(y - 3)]], '#fffdf0')
  }
}
