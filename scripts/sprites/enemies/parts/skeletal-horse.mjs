/**
 * A skeletal warhorse seen from the side, facing right, filling the width of
 * a 48 x 48 frame. The mounted skeleton rides it bare; the mounted undead
 * knight rides it in barding (a cloth over its body and an iron plate on its
 * face). Each mounted enemy draws its rider on top, sitting at `saddle(pose)`.
 *
 * Like the other helpers in this sub-folder, this file isn't an enemy itself
 * (scripts/draw-sprite-sheets.mjs only loads the files directly in enemies/).
 */
import { bend, material, tint } from '../../frame.mjs'
import { BONE, DARK_BONE } from './undead-bones.mjs'

const SPINE = material(tint('#e8e2d0', -0.2))
const SOCKET = material('#15121e')
const EYE_GLOW = '#f87171'
const HOOF = material('#4a4440')
const WISP = material('#6b7280')

/**
 * A horse pose. Everything is in pixels in the 48 x 48 frame:
 * - x, y: how far the whole body is moved from where it stands.
 * - head: how far the head is moved on top of that (it nods and tosses).
 * - feet: [near front, far front, near back, far back] hoof positions.
 * - tail: where the tip of the tail is.
 */
export const horsePose = ({ x = 0, y = 0, head = [0, 0], feet, tail = [1, 33] } = {}) => {
  return { x, y, head, feet: feet ?? standingHooves(x), tail }
}

/** Where the four hooves are when it just stands. */
export const standingHooves = (x = 0) => {
  return [[31 + x, 45], [28 + x, 45], [12 + x, 45], [8 + x, 45]]
}

/** Where the rider's seat is (the middle of the back), so riders sit on the horse wherever it moves. */
export const saddle = (pose) => {
  return [19 + pose.x, 25 + pose.y]
}

/**
 * Draws the horse. `barding` is an optional cloth material for the knight's
 * warhorse: it covers the body and hangs down in a ragged hem, and puts an
 * iron plate (a chanfron) on its face.
 */
export const drawSkeletalHorse = (canvas, pose, { barding = null, plate = null } = {}) => {
  const hip = [10 + pose.x, 27 + pose.y]
  const withers = [29 + pose.x, 25 + pose.y]
  const poll = [35 + pose.x + pose.head[0], 12 + pose.y + pose.head[1]]
  // The far legs first (a shade darker), so the near ones cover them.
  hindLeg(canvas, hip, pose.feet[3], DARK_BONE)
  foreLeg(canvas, [withers[0] - 1, withers[1] + 4], pose.feet[1], DARK_BONE)
  ghostTail(canvas, hip, pose.tail)
  spineAndRibs(canvas, hip, withers)
  if (barding) bardingCloth(canvas, hip, withers, barding)
  hindLeg(canvas, hip, pose.feet[2], BONE)
  foreLeg(canvas, [withers[0], withers[1] + 4], pose.feet[0], BONE)
  neck(canvas, withers, poll)
  ghostMane(canvas, withers, poll)
  horseSkull(canvas, poll, plate)
}

/** The spine from hip to withers, five ribs hanging under it, and the pelvis. */
const spineAndRibs = (canvas, hip, withers) => {
  canvas.line(hip, withers, 3, SPINE, { edge: false })
  for (let i = 0; i < 5; i++) {
    const t = 0.3 + i * 0.15
    const top = [hip[0] + (withers[0] - hip[0]) * t, hip[1] + (withers[1] - hip[1]) * t]
    canvas.line(top, [top[0] + 1, top[1] + 8 - Math.abs(i - 2)], 1.8, BONE, { edge: false })
  }
  canvas.ellipse(hip[0], hip[1] + 1, 4, 3, BONE)
}

/** A hind leg: a thigh, then the shin bends backward at the hock, down to a dark hoof. */
const hindLeg = (canvas, hip, foot, bone) => {
  const hock = bend(hip, foot, [-2, 2])
  canvas.line(hip, hock, 3, bone, { edge: false })
  canvas.line(hock, [foot[0], foot[1] - 1], 2, bone, { edge: false })
  hoof(canvas, foot)
}

/** A foreleg: nearly straight, a knob at the knee, down to a dark hoof. */
const foreLeg = (canvas, shoulder, foot, bone) => {
  const knee = bend(shoulder, foot, [1, 0])
  canvas.line(shoulder, knee, 3, bone, { edge: false })
  canvas.ellipse(knee[0], knee[1], 1.5, 1.5, bone, { edge: false })
  canvas.line(knee, [foot[0], foot[1] - 1], 2, bone, { edge: false })
  hoof(canvas, foot)
}

const hoof = (canvas, [x, y]) => {
  canvas.rect(x - 1, y - 1, x + 2, y, HOOF)
}

/** A tail of grey ghostly wisps instead of hair, from the hip to its tip. */
const ghostTail = (canvas, hip, tip) => {
  const middle = bend(hip, tip, [-1, -2])
  canvas.line(hip, middle, 2.5, WISP, { edge: false })
  canvas.line(middle, tip, 1.5, WISP, { edge: false })
  canvas.dots([[tip[0] + 1, tip[1] + 2], [tip[0] - 1, tip[1] - 2]], tint(WISP.base, 0.3))
}

/** The neck bones from the withers up to the back of the skull, with a knob for each bone. */
const neck = (canvas, withers, poll) => {
  canvas.line(withers, poll, 3.5, SPINE, { edge: false })
  for (const t of [0.3, 0.6]) {
    const knob = [withers[0] + (poll[0] - withers[0]) * t, withers[1] + (poll[1] - withers[1]) * t]
    canvas.ellipse(knob[0] - 1, knob[1], 1.5, 1.5, BONE, { edge: false })
  }
}

/**
 * A long horse skull pointing down and forward from the poll (the top of the
 * head): a round back, a long face down to the muzzle, a lower jaw under it,
 * teeth, a nose hole, a hollow eye with a red glow and two pointed ears.
 * `plate` adds an iron face plate (a chanfron) down its nose.
 */
const horseSkull = (canvas, [x, y], plate) => {
  canvas.line([x + 1, y + 4], [x + 8, y + 10], 2, DARK_BONE, { edge: false })
  canvas.polygon([[x - 2, y - 1], [x + 2, y - 3], [x + 11, y + 6], [x + 11, y + 9], [x + 8, y + 9], [x, y + 4]], BONE)
  canvas.ellipse(x + 1, y, 3.5, 3, BONE)
  for (const dx of [-2, 0]) canvas.polygon([[x + dx - 1, y - 2], [x + dx, y - 6], [x + dx + 1.5, y - 2]], BONE)
  for (const tx of [x + 7, x + 9]) canvas.dots([[tx, y + 9]], '#f4f1e6')
  if (plate) {
    canvas.polygon([[x + 1, y - 3], [x + 4, y - 3], [x + 10, y + 5], [x + 8, y + 7]], plate)
    canvas.dots([[x + 3, y - 2], [x + 4, y - 1]], plate.light)
  }
  canvas.rect(x + 1, y - 1, x + 2, y, SOCKET, { edge: false })
  canvas.dots([[x + 2, y - 1]], EYE_GLOW)
  canvas.dots([[x + 10, y + 6]], SOCKET.base)
}

/** A mane of grey ghostly wisps along the top of the neck. */
const ghostMane = (canvas, withers, poll) => {
  for (let i = 0; i < 4; i++) {
    const t = 0.15 + i * 0.22
    const root = [withers[0] + (poll[0] - withers[0]) * t - 1, withers[1] + (poll[1] - withers[1]) * t - 1]
    canvas.line(root, [root[0] - 4, root[1] + 1 + (i % 2)], 1.5, WISP, { edge: false })
  }
}

/** A ragged cloth over the horse's body, with a gold trim along its top. */
const bardingCloth = (canvas, hip, withers, cloth) => {
  const hem = []
  for (let i = 0; i <= 8; i++) hem.push([withers[0] + 2 - i * ((withers[0] - hip[0] + 6) / 8), 37 + (i % 2 === 0 ? 1 : -1) + (hip[1] - 27)])
  canvas.polygon([[hip[0] - 3, hip[1] - 2], [withers[0] + 2, withers[1] - 2], ...hem], cloth)
  canvas.line([hip[0] - 3, hip[1] - 2], [withers[0] + 2, withers[1] - 2], 1, material('#e2b848'), { edge: false })
}
