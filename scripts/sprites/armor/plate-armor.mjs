/**
 * Plate armor, drawn over the body in every hero pose: a round steel helmet
 * with a visor slit and a gold crest, a chest plate with a gold stripe and
 * belt, shoulder plates, gauntlets and greaves.
 *
 * Each armor file exports `id` (the armor's gear id) and `draw(canvas, pose, row)`.
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 */
import { bend, joints, material, tintMat } from '../frame.mjs'

export const id = 'plate-armor'

export function draw(canvas, pose) {
  const steel = material('#b8c0cc')
  const trim = material('#d4a72c')
  const j = joints(pose)
  // Back limbs.
  plateLeg(canvas, j.backHip, pose.feet[1], tintMat(steel, -0.15))
  plateArm(canvas, j.backShoulder, pose.back, tintMat(steel, -0.15))
  // Chest plate with a gold stripe and belt.
  canvas.polygon([[18, 22 + pose.bob], [29, 22 + pose.bob], [29, 34 + pose.bob], [18, 34 + pose.bob]], steel)
  canvas.rect(23, 23 + pose.bob, 24, 31 + pose.bob, trim)
  canvas.rect(18, 32 + pose.bob, 29, 34 + pose.bob, trim)
  plateLeg(canvas, j.frontHip, pose.feet[0], steel)
  const frontArm = () => {
    // The front arm is a shade darker than the chest plate, so it shows up against it.
    canvas.ellipse(j.frontShoulder[0], j.frontShoulder[1] + 1, 3.5, 3, trim)
    plateArm(canvas, [j.frontShoulder[0], j.frontShoulder[1] + 2], pose.front, material('#8f99a8'))
  }
  if (pose.raised) frontArm()
  // Helmet dome, a crest, and the visor slit.
  const [hx, hy] = j.head
  canvas.ellipse(hx, hy, 10, 9.5, steel)
  canvas.rect(hx - 1, hy - 11, hx + 1, hy - 7, trim)
  canvas.rect(hx + 1, hy, hx + 9, hy + 1, material('#1b1f2a'), { edge: false })
  if (!pose.raised) frontArm()
}

function plateArm(canvas, shoulder, hand, steel) {
  const elbow = bend(shoulder, hand, [-1, 1])
  canvas.line(shoulder, elbow, 5, steel)
  canvas.line(elbow, hand, 4.5, steel)
  canvas.ellipse(hand[0], hand[1], 2.5, 2.5, steel)
}

function plateLeg(canvas, hip, foot, steel) {
  const knee = bend(hip, foot, [1, 0])
  canvas.line(hip, knee, 5.5, steel)
  canvas.line(knee, [foot[0], foot[1] - 2], 5, steel)
  canvas.rect(foot[0] - 2, foot[1] - 3, foot[0] + 4, foot[1], steel)
}

