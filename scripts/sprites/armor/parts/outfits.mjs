/**
 * The two kinds of outfit the armor sprites are built from:
 * - drawSuit: fitted armor (padding, leather, mail, a combat suit): covered arms,
 *   covered legs with boots, and a chest piece.
 * - drawRobe: a long robe: wide sleeves, and a skirt that falls from the
 *   shoulders to just above the feet, swinging with the steps.
 *
 * Each armor file picks one, gives it its colours and its head (a hood or a
 * helmet), and can add its own details to the chest.
 */
import { joints, tintMat } from '../../frame.mjs'
import { drawInBodyOrder } from './layers.mjs'
import { fittedArm, fittedLeg, robeSleeve, shoulderPad } from './limbs.mjs'

/**
 * Fitted armor. `options`:
 * - head(canvas, headPoint): draws the hood or helmet.
 * - chestDetails(canvas, pose): draws stripes, straps or a belt over the chest piece.
 * - boots, gloves, pads: materials for the boots, hands and shoulder pads (the main colour if left out).
 * - frontShade, backShade: how much lighter (> 0) or darker (< 0) than the chest the
 *   front and back limbs are, so the front arm shows up against the chest.
 */
export function drawSuit(canvas, pose, look, options) {
  const { head, chestDetails, boots = look.main, gloves = look.main, pads, frontShade = -0.15, backShade = -0.25 } = options
  const j = joints(pose)
  const back = tintMat(look.main, backShade)
  const front = tintMat(look.main, frontShade)
  drawInBodyOrder(pose, {
    backLeg: () => fittedLeg(canvas, j.backHip, pose.feet[1], back, tintMat(boots, -0.15)),
    backArm: () => fittedArm(canvas, j.backShoulder, pose.back, back, tintMat(gloves, -0.15)),
    chest: () => {
      chestPiece(canvas, pose.bob, look.main)
      chestDetails?.(canvas, pose)
    },
    frontLeg: () => fittedLeg(canvas, j.frontHip, pose.feet[0], tintMat(look.main, frontShade / 2), boots),
    frontArm: () => {
      if (pads) shoulderPad(canvas, j.frontShoulder, pads)
      fittedArm(canvas, [j.frontShoulder[0], j.frontShoulder[1] + (pads ? 2 : 0)], pose.front, front, gloves)
    },
    head: () => head(canvas, j.head),
  })
}

/** The chest piece: a little wider than the body's shirt so it covers it. */
function chestPiece(canvas, bob, mat) {
  canvas.rect(18, 22 + bob, 29, 34 + bob, mat)
}

/** A belt across the waist with a buckle. */
export function belt(canvas, bob, trim, buckle) {
  canvas.rect(18, 32 + bob, 29, 34 + bob, trim)
  canvas.rect(25, 32 + bob, 27, 34 + bob, buckle)
}

/**
 * A long robe. `options.head` draws the hood. The robe has a stripe down the
 * front, a sash with a gem, fold lines and a trimmed hem.
 */
export function drawRobe(canvas, pose, look, { head }) {
  const j = joints(pose)
  drawInBodyOrder(pose, {
    // The back sleeve is plain and darker; the front one is a shade darker than the robe, so it shows up against it.
    backArm: () => robeSleeve(canvas, j.backShoulder, pose.back, tintMat(look.main, -0.3), tintMat(look.main, -0.3)),
    chest: () => robeSkirt(canvas, pose, look),
    frontArm: () => robeSleeve(canvas, j.frontShoulder, pose.front, tintMat(look.main, -0.18), look.trim),
    head: () => head(canvas, j.head),
  })
}

/** The bottom of the robe, which stops just above the shoes. */
const HEM_Y = 42

/**
 * Where the hem's left and right ends are: just past the feet, so the skirt
 * swings out over the stepping legs, but never narrower than a plain A shape.
 */
function hemEnds(feet) {
  const xs = feet.map((foot) => foot[0])
  return [Math.min(16, Math.min(...xs) - 3), Math.max(31, Math.max(...xs) + 4)]
}

/** The robe from the shoulders down: body and skirt, folds, front stripe, sash and hem. */
function robeSkirt(canvas, pose, look) {
  const b = pose.bob
  const [left, right] = hemEnds(pose.feet)
  canvas.polygon([[18, 22 + b], [30, 22 + b], [30, 31 + b], [right, HEM_Y + 1], [left, HEM_Y + 1], [17, 31 + b]], look.main)
  // Folds: darker lines fanning down the skirt.
  const fold = { ...look.main, light: look.main.shade, base: look.main.shade, edge: look.main.shade }
  canvas.line([21, 35 + b], [left + 3, HEM_Y], 1, fold, { edge: false })
  canvas.line([28, 35 + b], [right - 3, HEM_Y], 1, fold, { edge: false })
  // A stripe down the front, a sash at the waist with a gem, and the trimmed hem.
  canvas.polygon([[25, 22 + b], [27, 22 + b], [28, HEM_Y + 1], [25, HEM_Y + 1]], look.trim, { edge: false })
  canvas.rect(17, 31 + b, 30, 32 + b, look.trim, { edge: false })
  canvas.ellipse(26.5, 31.5 + b, 1.5, 1.5, look.gem, { edge: false })
  canvas.rect(left, HEM_Y - 1, right - 1, HEM_Y, look.trim, { edge: false })
}
