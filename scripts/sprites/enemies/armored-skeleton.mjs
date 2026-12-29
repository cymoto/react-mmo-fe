/**
 * An armored skeleton: a skeleton in rusty iron plate with a full helm, swinging
 * a great axe with both hands. Its attack is a heavy overhead chop that ends
 * with the axe head hitting the ground in a puff of dust.
 *
 * Like every enemy file it exports `id`, `rows` (idle and attack poses) and
 * `draw(canvas, pose, row)`, and draws facing right (the sheet is mirrored).
 *
 * This file also exports a few bone helpers (boneLimb, ribcage, skull,
 * weaponAxis) that the bone priest and the boss use too, so all the skeletons
 * are drawn the same way.
 */
import { bend, joints, material, POSES, tint } from '../frame.mjs'

export const id = 'armored_skeleton'

// Colours from the still picture (public/art/enemies/armored_skeleton.svg) and the great axe.
const BONE = material('#ece6d2')
const DARK_BONE = material('#b8b09a')
const IRON = material('#8a92a4')
const DARK_IRON = material('#5a6070')
const RUST = '#9a5a34'
const EYE_GLOW = '#f87171'
const SOCKET = material('#1b1f2a')
const WOOD = material('#9a6034')
const GOLD = material('#e2b848')
const STEEL = material('#c4cad8')
const AXE_NECK = material('#62656c')

/** The back hand grips the haft a little below the front hand. */
const withBackHand = (pose) => {
  const { at } = weaponAxis(pose.front, pose.aim)
  return { ...pose, back: at(-5).map(Math.round) }
}

/**
 * A way to place points on a held weapon. `at(t, s)` is the point `t` pixels
 * along the weapon (the way the pose aims) from the hand and `s` pixels to the
 * side of it. Drawing in these "along / sideways" numbers means the weapon
 * turns with the arm without any rotating of pictures.
 */
export const weaponAxis = (hand, aim) => {
  const length = Math.hypot(aim[0], aim[1]) || 1
  const [dx, dy] = [aim[0] / length, aim[1] / length]
  return { at: (t, s = 0) => [hand[0] + dx * t - dy * s, hand[1] + dy * t + dx * s], dir: [dx, dy] }
}

/** Standing still, holding the axe upright in front of it. */
const IDLE = POSES.idle.map((pose) => withBackHand({ ...pose, aim: [0.3, -1] }))

/**
 * The chop, frame by frame: axe swung back over the shoulder (wind-up), axe
 * straight up, axe swinging down in front, axe head on the ground (the hit).
 * Both hands hold the haft, so the back hand is worked out from the front one.
 */
const CHOP = [
  { bob: 0, front: [21, 18], feet: [[28, 45], [19, 45]], aim: [-0.55, -0.83], raised: true },
  { bob: 0, front: [26, 16], feet: [[28, 45], [19, 45]], aim: [0.25, -0.97], raised: true },
  { bob: 1, front: [31, 25], feet: [[31, 45], [19, 45]], aim: [0.97, 0.25] },
  { bob: 2, front: [33, 31], feet: [[31, 45], [19, 45]], aim: [0.55, 0.83], impact: true },
].map(withBackHand)

export const rows = { idle: IDLE, attack: CHOP }

export const draw = (canvas, pose) => {
  const j = joints(pose)
  boneLimb(canvas, j.backHip, pose.feet[1], DARK_BONE)
  boot(canvas, pose.feet[1], DARK_IRON)
  boneLimb(canvas, j.backShoulder, pose.back, DARK_BONE)
  // A raised axe goes behind the head, a lowered one in front of the body.
  if (pose.raised) greatAxe(canvas, pose)
  ribcage(canvas, pose.bob, BONE)
  breastplate(canvas, pose.bob)
  boneLimb(canvas, j.frontHip, pose.feet[0], BONE)
  boot(canvas, pose.feet[0], IRON)
  // A raised arm goes behind the helm; a lowered one in front of the body.
  if (pose.raised) frontArm(canvas, j, pose)
  helm(canvas, j.head)
  if (!pose.raised) frontArm(canvas, j, pose)
  if (!pose.raised) greatAxe(canvas, pose)
  if (pose.impact) dustPuff(canvas, axeHeadSpot(pose))
}

// ---------------------------------------------------------------------------
// Shared bone helpers (also used by bone-priest.mjs and boss.mjs)
// ---------------------------------------------------------------------------

/** A thin bone from one joint to the next, with a knob (elbow or knee) in the middle. */
export const boneLimb = (canvas, from, to, bone, width = 2.5) => {
  const middle = bend(from, to, [0, 0])
  canvas.line(from, middle, width, bone)
  canvas.line(middle, to, width, bone)
  canvas.ellipse(middle[0], middle[1], width * 0.65, width * 0.65, bone, { edge: false })
}

/** The spine, three ribs and the pelvis, sinking by `bob` when the pose breathes. */
export const ribcage = (canvas, bob, bone) => {
  canvas.rect(23, 23 + bob, 24, 34 + bob, bone)
  for (const y of [24, 27, 30]) canvas.rect(19, y + bob, 28, y + 1 + bob, bone)
  canvas.rect(20, 33 + bob, 27, 35 + bob, bone)
}

/** A skull at the head point: dark eye holes with a red glow and a row of teeth. `size` scales it. */
export const skull = (canvas, [hx, hy], bone, size = 1) => {
  canvas.ellipse(hx, hy, 8 * size, 7.5 * size, bone)
  const gap = Math.round(3 * size)
  for (const x of [hx + gap - 1, hx - gap - 1]) {
    canvas.rect(x, hy - 1, x + 2, hy + 1, SOCKET, { edge: false })
    canvas.dots([[x + 1, hy]], EYE_GLOW)
  }
  canvas.rect(hx - 2, hy + Math.round(4 * size), hx + 4, hy + Math.round(5 * size), material(tint(bone.base, -0.3)))
}

// ---------------------------------------------------------------------------
// This enemy's own parts
// ---------------------------------------------------------------------------

/** The front arm with its shoulder plate. */
const frontArm = (canvas, j, pose) => {
  boneLimb(canvas, j.frontShoulder, pose.front, BONE)
  pauldron(canvas, j.frontShoulder)
}

/** An iron breastplate over the ribs, a belt, and a few rust spots. */
const breastplate = (canvas, bob) => {
  canvas.polygon([[18, 22 + bob], [29, 22 + bob], [28, 33 + bob], [19, 33 + bob]], IRON)
  canvas.rect(19, 33 + bob, 28, 34 + bob, DARK_IRON)
  canvas.dots([[21, 26 + bob], [26, 30 + bob], [22, 31 + bob]], RUST)
  canvas.dots([[20, 23 + bob]], '#ffffff')
}

/** A round iron shoulder plate. */
const pauldron = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 4, 3, DARK_IRON)
  canvas.dots([[x + 1, y + 1]], RUST)
}

/** A full iron helm with a dark eye slit, two red eyes and a crest down the middle. */
const helm = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 8.5, 8, IRON)
  canvas.rect(x - 2, y - 1, x + 7, y, SOCKET, { edge: false })
  canvas.dots([[x + 1, y - 1], [x + 5, y - 1]], EYE_GLOW)
  canvas.rect(x - 1, y - 8, x, y - 3, DARK_IRON, { edge: false })
  canvas.dots([[x - 4, y - 5]], '#ffffff')
  canvas.dots([[x - 5, y + 3], [x + 3, y + 5]], RUST)
}

/** An iron boot on a foot. */
const boot = (canvas, [x, y], iron) => {
  canvas.rect(x - 2, y - 2, x + 3, y, iron)
}

/**
 * The great axe: a wooden haft with gold bands and a double crescent blade
 * at the far end, one crescent on each side of the haft.
 */
const greatAxe = (canvas, pose) => {
  const { at } = weaponAxis(pose.front, pose.aim)
  canvas.line(at(-8), at(15), 2.5, WOOD)
  for (const t of [-2, 6]) canvas.line(at(t), at(t + 1), 3, GOLD, { edge: false })
  for (const side of [1, -1]) {
    canvas.polygon([at(8, side), at(6, side * 7), at(11, side * 9), at(16, side * 7), at(14, side)], STEEL)
  }
  canvas.line(at(9), at(14), 3, AXE_NECK)
  canvas.dots([at(11.5).map(Math.round)], '#f87171')
}

/** Where the axe head is, for the dust on the hit frame. */
const axeHeadSpot = (pose) => {
  return weaponAxis(pose.front, pose.aim).at(14).map(Math.round)
}

/** A puff of dust and a few flying bits where the axe hits the ground. */
const dustPuff = (canvas, [x]) => {
  const dust = material('#a8977a')
  canvas.ellipse(x - 4, 45, 3, 2, dust, { edge: false })
  canvas.ellipse(x + 3, 45, 3, 2, dust, { edge: false })
  canvas.dots([[x - 8, 41], [x + 7, 40], [x - 6, 39], [x + 9, 43]], '#d6c8a8')
}
