/**
 * An undead knight: a big skeleton in blackened full plate, with a bucket helm
 * whose eye slits glow red, a tattered red cape, a kite shield on its far arm
 * and a big dark sword. It's taller and broader than the armored skeleton.
 * Its attack is a heavy overhead cut: sword raised behind the helm, up high,
 * cutting down in front (with a pale slash trail), and ending low (the hit).
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 *
 * The plate, helm, cape and sword are exported too, so the mounted undead
 * knight (mounted-undead-knight.mjs) wears the very same kit, drawn smaller.
 */
import { material, tint } from '../frame.mjs'
import { weaponAxis } from './armored-skeleton.mjs'
import { BONE } from './parts/undead-bones.mjs'

export const id = 'undead_knight'

// Colours from the still picture (public/art/enemies/undead_knight.svg).
export const PLATE = material('#5c6273')
export const DARK_PLATE = material('#3e4250')
export const GOLD = material('#e2b848')
export const CAPE = material('#7f1d1d')
export const SLIT = material('#15121e')
export const EYE_GLOW = '#f87171'
export const EYE_CORE = '#fecaca'
const BLADE = material('#c4cad8')
const GRIP = material('#3b2a1e')
const SHIELD_FACE = material('#2f3340')

/**
 * Its own poses (a knight this big doesn't fit the hero poses):
 * - bob: how far the body sinks,
 * - hand: where the sword hand is, aim: which way the sword points from it,
 * - raised: true when the sword is up behind the helm (drawn before the helm),
 * - slash: true on the frames the sword leaves a pale trail behind it.
 */
/** Standing still with the sword held upright in front of it. */
const IDLE = [0, 0, 1, 1].map((bob) => ({ bob, hand: [37, 28 + bob], aim: [0.15, -1] }))

const CUT = [
  { bob: 0, hand: [24, 13], aim: [-0.6, -0.8], raised: true },
  { bob: -1, hand: [30, 9], aim: [0.25, -0.97], raised: true },
  { bob: 1, hand: [35, 21], aim: [0.92, 0.4], slash: true },
  { bob: 2, hand: [35, 30], aim: [0.5, 0.87], slash: true },
]

export const rows = { idle: IDLE, attack: CUT }

export const draw = (canvas, pose) => {
  const b = pose.bob
  tatteredCape(canvas, [[17, 19 + b], [26, 19 + b]], 43, 9)
  plateLeg(canvas, [21, 33 + b], [18, 45], DARK_PLATE)
  bonyWaist(canvas, b)
  plateLeg(canvas, [27, 33 + b], [29, 45], PLATE)
  // The far arm, a bare bone behind the breastplate, reaching forward to the shield.
  canvas.line([19, 22 + b], [30, 29 + b], 2.5, BONE)
  cuirass(canvas, [16, 18 + b], [32, 30 + b])
  kiteShield(canvas, [33, 30 + b], 0.85)
  if (pose.raised) swordArm(canvas, [29, 21 + b], pose)
  canvas.rect(23, 16 + b, 25, 18 + b, BONE)
  bucketHelm(canvas, [25, 9 + b], 1)
  pauldron(canvas, [29, 20 + b], 1)
  if (!pose.raised) swordArm(canvas, [29, 21 + b], pose)
  if (pose.slash) slashTrail(canvas, pose)
}

/** The bones that show below the breastplate: the spine, a last rib and the pelvis, with plate tassets hanging off the hips. */
const bonyWaist = (canvas, b) => {
  canvas.rect(23, 30 + b, 24, 34 + b, BONE)
  canvas.rect(19, 31 + b, 28, 31 + b, BONE)
  canvas.rect(19, 33 + b, 28, 35 + b, BONE)
  for (const x of [17, 26]) canvas.rect(x, 34 + b, x + 5, 37 + b, DARK_PLATE)
}

// ---------------------------------------------------------------------------
// The kit (also drawn on the mounted undead knight, with `size` below 1)
// ---------------------------------------------------------------------------

/**
 * A torn cape hanging from the shoulders down to `hemY`, ragged at the bottom
 * and flaring back by `flare` pixels (it trails behind, to the left).
 */
export const tatteredCape = (canvas, [left, right], hemY, flare) => {
  const width = right[0] - left[0]
  const hem = []
  for (let i = 0; i <= 6; i++) hem.push([right[0] - (i * (width + flare)) / 6, hemY - (i % 2 === 0 ? 0 : 3)])
  canvas.polygon([left, right, ...hem], CAPE)
  canvas.dots([[left[0] + 1, left[1] + 6], [left[0] - 2, hemY - 5]], tint(CAPE.base, -0.4))
}

/** A leg: a bare thigh bone from the hip, a knee cop, then a plated shin down to an iron boot. */
const plateLeg = (canvas, hip, foot, plate) => {
  const knee = [(hip[0] + foot[0]) / 2, (hip[1] + foot[1]) / 2]
  canvas.line(hip, knee, 2.5, BONE)
  canvas.line(knee, [foot[0], foot[1] - 2], 4.5, plate)
  canvas.ellipse(knee[0], knee[1], 2.5, 2, PLATE)
  canvas.rect(foot[0] - 2, foot[1] - 2, foot[0] + 4, foot[1], DARK_PLATE)
}

/** The breastplate from top-left to bottom-right corner: blackened steel, a gold rim and a sword belt. */
export const cuirass = (canvas, [x0, y0], [x1, y1]) => {
  canvas.polygon([[x0, y0], [x1, y0], [x1 - 1, y1], [x0 + 1, y1]], PLATE)
  canvas.rect(x0 + 1, y1 - 3, x1 - 1, y1 - 2, DARK_PLATE)
  canvas.rect(x0, y0, x1 - 1, y0, GOLD, { edge: false })
  const mid = Math.round((x0 + x1) / 2)
  canvas.rect(mid, y0 + 1, mid, y1 - 4, DARK_PLATE, { edge: false })
  canvas.dots([[x0 + 2, y0 + 2]], '#ffffff')
}

/** A big round shoulder plate with a gold rim. */
export const pauldron = (canvas, [x, y], size) => {
  canvas.ellipse(x, y, 5 * size, 4 * size, DARK_PLATE)
  canvas.rect(x - Math.round(4 * size), y + Math.round(2 * size), x + Math.round(4 * size), y + Math.round(2 * size), GOLD, { edge: false })
}

/**
 * A flat-topped bucket helm facing right: two glowing eye slits joined by a
 * dark T down the face, breathing holes, and a short crest on top.
 */
export const bucketHelm = (canvas, [x, y], size) => {
  const half = Math.round(6.5 * size)
  const tall = Math.round(7 * size)
  canvas.polygon([[x - half, y - tall + 2], [x - half + 2, y - tall], [x + half - 2, y - tall], [x + half, y - tall + 2], [x + half, y + tall], [x - half, y + tall]], PLATE)
  const slitY = y - Math.round(1 * size)
  canvas.rect(x - 1, slitY, x + half, slitY + 1, SLIT, { edge: false })
  canvas.rect(x + Math.round(3 * size), slitY, x + Math.round(4 * size), y + Math.round(5 * size), SLIT, { edge: false })
  canvas.dots([[x + 1, slitY], [x + half - 1, slitY]], EYE_GLOW)
  canvas.dots([[x + 1, slitY + 1], [x + half - 1, slitY + 1]], EYE_CORE)
  canvas.rect(x - half, y + tall - 1, x + half, y + tall, GOLD, { edge: false })
  canvas.rect(x - Math.round(2 * size), y - tall - 2, x + Math.round(1 * size), y - tall, CAPE, { edge: false })
  canvas.dots([[x - half + 2, y - tall + 2]], '#ffffff')
}

/**
 * A kite shield held up on the far arm: point down, a gold rim, and a pale
 * skull painted on its dark face. `at` is the middle of the shield.
 */
export const kiteShield = (canvas, [x, y], size) => {
  const w = 5 * size
  const h = 8 * size
  canvas.polygon([[x - w, y - h], [x + w, y - h], [x + w, y + h * 0.2], [x, y + h], [x - w, y + h * 0.2]], GOLD)
  canvas.polygon([[x - w + 1, y - h + 1], [x + w - 1, y - h + 1], [x + w - 1, y + h * 0.2], [x, y + h - 1.5], [x - w + 1, y + h * 0.2]], SHIELD_FACE, { edge: false })
  canvas.ellipse(x, y - 2 * size, 2.2 * size, 2 * size, BONE, { edge: false })
  canvas.dots([[Math.round(x - size), Math.round(y - 2 * size)], [Math.round(x + size), Math.round(y - 2 * size)]], SLIT.base)
}

/** The sword arm: plated upper arm, a bony forearm showing through, a fist and the sword in it. */
const swordArm = (canvas, shoulder, pose) => {
  if (pose.raised) bigSword(canvas, pose.hand, pose.aim, 1)
  const elbow = [(shoulder[0] + pose.hand[0]) / 2, (shoulder[1] + pose.hand[1]) / 2 + 1]
  canvas.line(shoulder, elbow, 4.5, PLATE)
  canvas.line(elbow, pose.hand, 2.5, BONE)
  canvas.ellipse(pose.hand[0], pose.hand[1], 2, 2, BONE, { edge: false })
  if (!pose.raised) bigSword(canvas, pose.hand, pose.aim, 1)
}

/**
 * A big dark sword: a pommel and grip behind the hand, a wide gold
 * crossguard, then a long steel blade with a dark groove (the fuller).
 * `size` shortens it for the mounted knight.
 */
export const bigSword = (canvas, hand, aim, size) => {
  const { at } = weaponAxis(hand, aim)
  const len = 14 * size
  canvas.line(at(-3 * size), at(1), 2, GRIP)
  canvas.ellipse(...at(-3.5 * size), 1.3, 1.3, GOLD, { edge: false })
  canvas.line(at(2, -3), at(2, 3), 2, GOLD)
  canvas.polygon([at(3, -1.6), at(len - 2, -1.6), at(len, 0), at(len - 2, 1.6), at(3, 1.6)], BLADE)
  canvas.line(at(4), at(len - 3), 1, DARK_PLATE, { edge: false })
}

/** A pale arc of dots behind the blade as it cuts down. */
const slashTrail = (canvas, pose) => {
  const { at } = weaponAxis(pose.hand, pose.aim)
  for (const [t, s] of [[8, -3], [11, -4], [13, -5], [6, -2]]) canvas.dots([at(t, s).map(Math.round)], '#e0f2fe')
}
