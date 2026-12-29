/**
 * Arms, legs and sleeves for the armor sprites. Each one follows the same
 * joints as the body's own limbs (scripts/sprites/body.mjs), a little thicker,
 * so it covers the body's limb in every pose.
 */
import { bend, unit } from '../../frame.mjs'

/**
 * A covered arm from the shoulder to the hand, ending in a glove or gauntlet.
 * `slim` draws it half a pixel thinner (a tight-fitting suit), still just covering the body's arm.
 */
export const fittedArm = (canvas, shoulder, hand, mat, glove = mat, { slim = false } = {}) => {
  const thinner = slim ? 0.5 : 0
  const elbow = bend(shoulder, hand, [-1, 1])
  canvas.line(shoulder, elbow, 5 - thinner, mat)
  canvas.line(elbow, hand, 4.5 - thinner, mat)
  canvas.ellipse(hand[0], hand[1], 2.5, 2.5, glove)
}

/** A covered leg from the hip to the foot, ending in a boot. `slim` draws it half a pixel thinner, like fittedArm. */
export const fittedLeg = (canvas, hip, foot, mat, boot = mat, { slim = false } = {}) => {
  const thinner = slim ? 0.5 : 0
  const knee = bend(hip, foot, [1, 0])
  canvas.line(hip, knee, 5.5 - thinner, mat)
  canvas.line(knee, [foot[0], foot[1] - 2], 5 - thinner, mat)
  canvas.rect(foot[0] - 2, foot[1] - 3, foot[0] + 4, foot[1], boot)
}

/** A round pad on top of a shoulder (leather or padding). */
export const shoulderPad = (canvas, shoulder, mat) => {
  canvas.ellipse(shoulder[0], shoulder[1] + 1, 3.5, 3, mat)
}

/**
 * A wide robe sleeve: snug at the shoulder, flaring out toward a trimmed cuff
 * just short of the hand, so the hand (and whatever it holds) still shows.
 */
export const robeSleeve = (canvas, shoulder, hand, mat, trim) => {
  const elbow = bend(shoulder, hand, [-1, 1])
  const along = unit([hand[0] - elbow[0], hand[1] - elbow[1]])
  const wrist = [hand[0] - along[0] * 1.5, hand[1] - along[1] * 1.5]
  canvas.polygon(flare(shoulder, elbow, 2.5, 3), mat)
  canvas.polygon(flare(elbow, wrist, 3, 4), mat)
  // The cuff: a one-pixel band of trim across the wide end.
  const cuffStart = [wrist[0] - along[0], wrist[1] - along[1]]
  canvas.polygon(flare(cuffStart, wrist, 4, 4), trim, { edge: false })
}

/** The four corners of a strip from a to b that is `startHalf` wide at a and `endHalf` wide at b (half-widths). */
const flare = (a, b, startHalf, endHalf) => {
  const [dx, dy] = unit([b[0] - a[0], b[1] - a[1]])
  const [nx, ny] = [-dy, dx]
  return [
    [a[0] + nx * startHalf, a[1] + ny * startHalf],
    [b[0] + nx * endHalf, b[1] + ny * endHalf],
    [b[0] - nx * endHalf, b[1] - ny * endHalf],
    [a[0] - nx * startHalf, a[1] - ny * startHalf],
  ]
}
