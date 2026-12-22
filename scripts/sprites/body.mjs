/**
 * The body layer: a plain person in an undershirt, in every hero pose.
 * Armor and weapons are drawn over it (see armor/ and weapons/).
 */
import { bend, joints, material, tintMat } from './frame.mjs'

const SKIN = material('#f1c9a5')
const HAIR = material('#5b3a22')
const SHIRT = material('#9aa3b0')
const PANTS = material('#4b5563')
const SHOES = material('#3b2f2a')

export function drawBody(canvas, pose) {
  const j = joints(pose)
  // Back leg and back arm first, so the front ones cover them.
  drawLeg(canvas, j.backHip, pose.feet[1], PANTS, SHOES, tintMat(PANTS, -0.15))
  drawArm(canvas, j.backShoulder, pose.back, tintMat(SKIN, -0.12), tintMat(SHIRT, -0.15))
  // Body, then the front leg, then the head, then the front arm.
  canvas.rect(19, 23 + pose.bob, 28, 34 + pose.bob, SHIRT)
  drawLeg(canvas, j.frontHip, pose.feet[0], PANTS, SHOES)
  if (pose.raised) drawArm(canvas, j.frontShoulder, pose.front, SKIN, SHIRT)
  drawHead(canvas, j.head)
  if (!pose.raised) drawArm(canvas, j.frontShoulder, pose.front, SKIN, SHIRT)
}

function drawHead(canvas, [x, y]) {
  canvas.ellipse(x, y, 9, 8.5, SKIN)
  // Hair over the top and back of the head.
  canvas.polygon([[x - 9, y - 1], [x - 6, y - 8], [x + 3, y - 9], [x + 9, y - 4], [x + 6, y - 3], [x - 4, y - 3], [x - 6, y + 4]], HAIR)
  // One eye, on the side facing right.
  canvas.dots([[x + 5, y + 1], [x + 5, y + 2]], '#1b1f2a')
}

/** An arm from the shoulder to the hand, with a sleeve on the upper half. */
function drawArm(canvas, shoulder, hand, skin, sleeve) {
  const elbow = bend(shoulder, hand, [-1, 1])
  canvas.line(shoulder, elbow, 4, sleeve)
  canvas.line(elbow, hand, 3.5, skin)
  canvas.ellipse(hand[0], hand[1], 2, 2, skin, { edge: false })
}

/** A leg from the hip to the foot, with a shoe. */
function drawLeg(canvas, hip, foot, pants, shoes, darker = pants) {
  const knee = bend(hip, foot, [1, 0])
  canvas.line(hip, knee, 4.5, darker)
  canvas.line(knee, [foot[0], foot[1] - 2], 4, darker)
  canvas.rect(foot[0] - 2, foot[1] - 2, foot[0] + 3, foot[1], shoes)
}


