/**
 * The body layer: a plain person in an undershirt, in every hero pose.
 * Armor and weapons are drawn over it (see armor/ and weapons/).
 *
 * There are two kinds of body:
 * - drawBody: body.png, the troops' and bandits' body: pale skin, short brown hair
 *   and a one-pixel eye. Their armor (armor/<id>.png) covers the head anyway.
 * - heroBodyDrawer(gender, skin): the heroes' bodies, body/<gender>-<skin>.png.
 *   These are BALD, with a simple face (a brow, and a mouth for men; no eyes), because
 *   each hero's hair is its own layer on top (hair/<style>-<color>.png, drawn by
 *   scripts/sprites/hair.mjs), and hero armor never covers the face (hero-armor/).
 */
import { bend, joints, material, tint, tintMat } from './frame.mjs'
import { EYE_COLOR, SKIN_TONES } from './heroLooks.mjs'

const SKIN = material('#f1c9a5')
const HAIR = material('#5b3a22')
const SHIRT = material('#9aa3b0')
const PANTS = material('#4b5563')
const SHOES = material('#3b2f2a')

/** The troops' and bandits' body (body.png): pale skin, brown hair, a small eye. */
export const drawBody = (canvas, pose) => {
  drawPerson(canvas, pose, SKIN, (at) => troopHead(canvas, at))
}

/**
 * A draw function for one hero body (body/<gender>-<skin>.png): bald, with the
 * man's or the woman's face, in skin tone `skin` (an id from scripts/sprites/heroLooks.mjs).
 */
export const heroBodyDrawer = (gender, skin) => {
  const skinMat = heroSkinMaterial(skin)
  const drawHead = heroHeadDrawer(gender, skinMat)
  return (canvas, pose) => drawPerson(canvas, pose, skinMat, (at) => drawHead(canvas, at))
}

/** A hero skin tone (an id from scripts/sprites/heroLooks.mjs) as a material, with its own darker side from the look config. */
export const heroSkinMaterial = (skin) => {
  const tone = SKIN_TONES[skin]
  return { ...material(tone.color), shade: tone.shade }
}

/**
 * Draws a bald hero head with the man's or the woman's face: (canvas, headPoint) => void.
 * The unique heroes' own sheets (scripts/sprites/unique/) use it too, so their faces match the heroes'.
 */
export const heroHeadDrawer = (gender, skinMat) => {
  const face = gender === 'female' ? femaleFace : maleFace
  return (canvas, at) => heroHead(canvas, at, skinMat, face)
}

/**
 * Draws the whole person in the body's order. `drawHead(headPoint)` draws the head.
 * Back leg and back arm first, so the front ones cover them; then the body, the
 * front leg, the head and the front arm (behind the head when it's raised for a swing).
 */
const drawPerson = (canvas, pose, skin, drawHead) => {
  const j = joints(pose)
  drawLeg(canvas, j.backHip, pose.feet[1], PANTS, SHOES, tintMat(PANTS, -0.15))
  drawArm(canvas, j.backShoulder, pose.back, tintMat(skin, -0.12), tintMat(SHIRT, -0.15))
  canvas.rect(19, 23 + pose.bob, 28, 34 + pose.bob, SHIRT)
  drawLeg(canvas, j.frontHip, pose.feet[0], PANTS, SHOES)
  if (pose.raised) drawArm(canvas, j.frontShoulder, pose.front, skin, SHIRT)
  drawHead(j.head)
  if (!pose.raised) drawArm(canvas, j.frontShoulder, pose.front, skin, SHIRT)
}

/** The troop head: skin, brown hair over the top and back, and one eye on the side facing right. */
const troopHead = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 9, 8.5, SKIN)
  canvas.polygon([[x - 9, y - 1], [x - 6, y - 8], [x + 3, y - 9], [x + 9, y - 4], [x + 6, y - 3], [x - 4, y - 3], [x - 6, y + 4]], HAIR)
  canvas.dots([[x + 5, y + 1], [x + 5, y + 2]], EYE_COLOR)
}

// ---------------------------------------------------------------------------
// Hero heads: bald, with an ear, and a man's or a woman's face
// ---------------------------------------------------------------------------

/** A bald hero head: the round head, an ear toward the back, then the face on the right side. */
const heroHead = (canvas, [x, y], skin, face) => {
  canvas.ellipse(x, y, 9, 8.5, skin)
  // The ear: a small darker oval a little behind the middle of the head, with a dot inside.
  canvas.ellipse(x - 2, y + 2, 1.6, 2.2, { ...skin, base: skin.shade, light: skin.shade }, { edge: false })
  canvas.dots([[x - 2, y + 2]], tint(skin.shade, -0.2))
  face(canvas, x, y, skin)
}

/**
 * The man's face: no eyes (n: "get rid of the eys too they look weird"), just a straight brow
 * and a short flat mouth.
 */
const maleFace = (canvas, x, y, skin) => {
  // A thick, straight eyebrow, in the skin's darkest tone so it suits every hair color.
  canvas.dots([[x + 4, y - 2], [x + 5, y - 2], [x + 6, y - 2], [x + 7, y - 2]], tint(skin.shade, -0.45))
  canvas.dots([[x + 5, y + 6], [x + 6, y + 6]], tint(skin.shade, -0.3))
}

/**
 * The woman's face: no eyes, and no pink blush or pink mouth (n: "get rid of the pink stuff
 * near the mouth... get rid of the eys too"), just a thin brow.
 */
const femaleFace = (canvas, x, y, skin) => {
  canvas.dots([[x + 5, y - 2], [x + 6, y - 2]], tint(skin.shade, -0.3))
}

// ---------------------------------------------------------------------------
// Limbs (the same for every body)
// ---------------------------------------------------------------------------

/** An arm from the shoulder to the hand, with a sleeve on the upper half. */
const drawArm = (canvas, shoulder, hand, skin, sleeve) => {
  const elbow = bend(shoulder, hand, [-1, 1])
  canvas.line(shoulder, elbow, 4, sleeve)
  canvas.line(elbow, hand, 3.5, skin)
  canvas.ellipse(hand[0], hand[1], 2, 2, skin, { edge: false })
}

/** A leg from the hip to the foot, with a shoe. */
const drawLeg = (canvas, hip, foot, pants, shoes, darker = pants) => {
  const knee = bend(hip, foot, [1, 0])
  canvas.line(hip, knee, 4.5, darker)
  canvas.line(knee, [foot[0], foot[1] - 2], 4, darker)
  canvas.rect(foot[0] - 2, foot[1] - 2, foot[0] + 3, foot[1], shoes)
}
