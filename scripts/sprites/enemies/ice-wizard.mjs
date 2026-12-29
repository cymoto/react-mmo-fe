/**
 * An ice wizard: a caster in a blue robe and a tall pointed hat, a dark face
 * with two glowing ice-blue eyes, and an ice staff (a pale wooden staff with a
 * big ice crystal on top). Snowflakes drift around it. Its attack draws frost
 * into the crystal (wind-up), points the staff and shoots a frosty ice bolt
 * (the hit), which flies off with a trail of frost.
 *
 * Drawn facing right; the sheet is mirrored so it faces left.
 */
import { joints, material, POSES, tint } from '../frame.mjs'
import { weaponAxis } from './armored-skeleton.mjs'

export const id = 'ice_wizard'

// Colours from the still picture (public/art/enemies/ice_wizard.svg) and the ice staff.
const ROBE = material('#3b82c4')
const FOLD = material(tint('#3b82c4', -0.28))
const BRIM = material(tint('#3b82c4', 0.4))
const FACE = material('#15121e')
const EYE_GLOW = '#7dd3fc'
const BONE = material('#ece6d2')
const STAFF = material('#c8b89a')
const ICE = material('#7dd3fc')
const ICE_LIGHT = material('#bae6fd')
const FROST = '#e0f2fe'

/** Snowflakes drift down past it in idle, one place per frame. */
const IDLE_FLAKES = [
  [[5, 8], [40, 14], [8, 32]],
  [[6, 10], [41, 16], [7, 34]],
  [[5, 12], [40, 18], [8, 36]],
  [[4, 14], [39, 20], [9, 38]],
]

/** Standing still with the staff upright. */
const IDLE = POSES.idle.map((pose, i) => ({ ...pose, front: [29, 30 + pose.bob], aim: [0.1, -1], flakes: IDLE_FLAKES[i] }))

/**
 * The cast, frame by frame. glow is how big the frosty light around the
 * crystal is; gather draws frost being pulled in; bolt is where the ice bolt
 * is (if it's been fired) and trail how long its frost trail is.
 */
const CAST = [
  { bob: 0, front: [27, 30], back: [20, 31], feet: [[26, 45], [21, 45]], aim: [-0.3, -1], glow: 3, gather: true },
  { bob: 0, front: [30, 26], back: [21, 30], feet: [[27, 45], [21, 45]], aim: [0.25, -1], glow: 5, gather: true },
  { bob: 1, front: [27, 25], back: [21, 30], feet: [[28, 45], [21, 45]], aim: [1, -0.2], glow: 1, bolt: [47, 22], trail: 2 },
  { bob: 1, front: [27, 26], back: [21, 31], feet: [[28, 45], [21, 45]], aim: [0.9, -0.45], glow: 0, bolt: [47, 16], trail: 10 },
]

export const rows = { idle: IDLE, attack: CAST }

export const draw = (canvas, pose) => {
  const j = joints(pose)
  sleeve(canvas, j.backShoulder, pose.back, FOLD)
  robe(canvas, pose)
  pointedHat(canvas, j.head)
  iceStaff(canvas, pose)
  sleeve(canvas, j.frontShoulder, pose.front, ROBE)
  if (pose.flakes) for (const flake of pose.flakes) snowflake(canvas, flake)
  if (pose.bolt) iceBolt(canvas, pose.bolt, pose.trail)
}

/** The long robe from the shoulders to the ground, with two darker folds and bony toes. */
const robe = (canvas, pose) => {
  const b = pose.bob
  for (const [x, y] of pose.feet) canvas.rect(x - 1, y - 1, x + 3, y, BONE)
  canvas.polygon([[18, 21 + b], [29, 21 + b], [33, 44], [15, 44]], ROBE)
  for (const [top, bottom] of [[[20, 28 + b], [18, 43]], [[27, 28 + b], [29, 43]]]) canvas.line(top, bottom, 1, FOLD, { edge: false, flat: true })
}

/**
 * The hat: a round hood around a dark face with two glowing eyes, a light
 * brim, and a tall cone that bends back at the tip.
 */
const pointedHat = (canvas, [x, y]) => {
  canvas.ellipse(x, y + 1, 7.5, 7, ROBE)
  canvas.ellipse(x + 1.5, y + 2, 4.5, 4, FACE, { edge: false })
  canvas.dots([[x, y + 1], [x + 3, y + 1]], EYE_GLOW)
  canvas.polygon([[x - 6, y - 4], [x - 2, y - 12], [x - 6, y - 17], [x + 1, y - 12], [x + 6, y - 4]], ROBE)
  canvas.rect(x - 9, y - 5, x + 9, y - 4, BRIM, { edge: false })
}

/** A wide sleeve from the shoulder to the hand, with a bony hand poking out. */
const sleeve = (canvas, shoulder, hand, cloth) => {
  canvas.line(shoulder, hand, 4.5, cloth)
  canvas.ellipse(hand[0], hand[1], 1.8, 1.8, BONE, { edge: false })
}

/** The ice staff: held near its middle, a pale shaft with a diamond of ice on top, glowing when it casts. */
const iceStaff = (canvas, pose) => {
  const { at } = weaponAxis(pose.front, pose.aim)
  canvas.line(at(-14), at(8), 2.2, STAFF, { edge: false })
  const middle = at(11)
  if (pose.glow) frostHalo(canvas, middle, pose.glow)
  canvas.polygon([at(6), at(10.5, -3.5), at(16), at(10.5, 3.5)], ICE)
  canvas.polygon([at(6), at(10.5, -3.5), at(16)], ICE_LIGHT, { edge: false })
  if (pose.gather) frostGathering(canvas, middle, pose.glow)
}

/** A pale glow just around the crystal, and a ring of sparkles `size` pixels further out. */
const frostHalo = (canvas, [x, y], size) => {
  canvas.ellipse(x, y, 5.5, 5.5, ICE_LIGHT, { edge: false, flat: true })
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI * 2 * i) / 10
    canvas.dots([[Math.round(x + Math.cos(angle) * (size + 4)), Math.round(y + Math.sin(angle) * (size + 4))]], FROST)
  }
}

/** Little flecks of frost being drawn in toward the crystal. */
const frostGathering = (canvas, [x, y], size) => {
  const reach = size + 8
  for (let i = 0; i < 5; i++) {
    const angle = (Math.PI * 2 * i) / 5 + size * 0.4
    canvas.dots([[Math.round(x + Math.cos(angle) * reach), Math.round(y + Math.sin(angle) * reach)]], FROST)
  }
}

/** The ice bolt: a pointed shard of ice flying right, with a frosty trail behind it. */
const iceBolt = (canvas, [x, y], trail) => {
  for (let i = 1; i <= trail; i++) canvas.dots([[x - 4 - i, y + (i % 2 === 0 ? -1 : 1)]], FROST)
  canvas.polygon([[x - 5, y - 2], [x + 2, y], [x - 5, y + 2], [x - 3, y]], ICE)
  canvas.dots([[x - 3, y - 1], [x - 1, y]], FROST)
}

/** A tiny snowflake: a plus sign of frost. */
const snowflake = (canvas, [x, y]) => {
  canvas.dots([[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], FROST)
}
