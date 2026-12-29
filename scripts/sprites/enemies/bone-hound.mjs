/**
 * A bone hound: a skeletal dog seen from the side. In idle it breathes and
 * wags its tail; its attack is a lunging bite: it crouches (wind-up), leaps
 * with its jaw wide open, snaps its jaw shut (the hit), then lands.
 *
 * A dog isn't shaped like a person, so this file has its own kind of pose
 * (see HOUND below) instead of the shared hero poses. Drawn facing right; the
 * sheet is mirrored so it faces left, like the still picture.
 */
import { bend, material, tint } from '../frame.mjs'

export const id = 'bone_hound'

// Colours from the still picture (public/art/enemies/bone_hound.svg).
const BONE = material('#ece6d2')
const FAR_BONE = material('#b8b09a')
const SPINE = material(tint('#ece6d2', -0.2))
const SOCKET = material('#15121e')
const EYE_GLOW = '#f87171'

/**
 * A hound pose. Everything is in pixels in the 48 x 48 frame:
 * - x, y: how far the whole body (hips, shoulders, head) is moved from where it stands.
 * - head: where the skull's middle is (already moved).
 * - jaw: 0 for a shut mouth up to 1 for wide open.
 * - feet: [near front, far front, near back, far back] foot positions.
 * - tail: where the tip of the tail is.
 * - bite: true on the frame the jaw snaps shut on something.
 */
const hound = ({ x = 0, y = 0, head, jaw = 0, feet, tail, bite = false }) => {
  return { x, y, head: head ?? [30 + x, 19 + y], jaw, feet: feet ?? standingFeet(x), tail, bite }
}

/** Where the four feet are when it just stands. */
const standingFeet = (x) => {
  return [[27 + x, 45], [24 + x, 45], [12 + x, 45], [9 + x, 45]]
}

/** A bony tail curving up from the hip to its tip. */
const tail = (canvas, hip, tip) => {
  const middle = bend(hip, tip, [1, -1])
  canvas.line(hip, middle, 2, BONE, { edge: false })
  canvas.line(middle, tip, 1.5, BONE, { edge: false })
}

const IDLE = [
  hound({ tail: [3, 15] }),
  hound({ tail: [2, 18] }),
  hound({ y: 1, tail: [3, 15] }),
  hound({ y: 1, tail: [4, 12] }),
]

const LUNGE = [
  // Wind-up: crouches low with the head down, snarling.
  hound({ x: -2, y: 3, head: [27, 24], jaw: 0.3, feet: standingFeet(0), tail: [1, 25] }),
  // Leaps forward with its jaw wide open, front legs reaching.
  hound({ x: 3, y: -3, jaw: 1, feet: [[37, 37], [34, 40], [5, 45], [8, 43]], tail: [1, 14] }),
  // The hit: the jaw snaps shut as the front feet land.
  hound({ x: 4, y: -1, jaw: 0, feet: [[33, 45], [30, 45], [10, 45], [13, 44]], tail: [4, 12], bite: true }),
  // Lands and settles back.
  hound({ x: 2, y: 1, jaw: 0.2, tail: [3, 16] }),
]

export const rows = { idle: IDLE, attack: LUNGE }

export const draw = (canvas, pose) => {
  const hip = [12 + pose.x, 29 + pose.y]
  const shoulder = [26 + pose.x, 27 + pose.y]
  // The far legs first (a shade darker), so the near ones cover them.
  backLeg(canvas, hip, pose.feet[3], FAR_BONE)
  frontLeg(canvas, shoulder, pose.feet[1], FAR_BONE)
  tail(canvas, hip, pose.tail)
  spineAndRibs(canvas, hip, shoulder)
  backLeg(canvas, hip, pose.feet[2], BONE)
  frontLeg(canvas, shoulder, pose.feet[0], BONE)
  canvas.line(shoulder, pose.head, 3, SPINE, { edge: false })
  houndSkull(canvas, pose.head, pose.jaw)
  if (pose.bite) biteFlash(canvas, pose.head)
}

/** The spine from hip to shoulder, ribs hanging under it, and a little pelvis. */
const spineAndRibs = (canvas, hip, shoulder) => {
  canvas.line(hip, shoulder, 3, SPINE, { edge: false })
  for (let i = 0; i < 4; i++) {
    const t = 0.3 + i * 0.18
    const top = [hip[0] + (shoulder[0] - hip[0]) * t, hip[1] + (shoulder[1] - hip[1]) * t]
    canvas.line(top, [top[0] - 1, top[1] + 6 - i], 1.8, BONE, { edge: false })
  }
  canvas.ellipse(hip[0], hip[1], 2.5, 2, BONE)
}

/** A back leg: thigh, then the shin bends backward at the hock like a dog's. */
const backLeg = (canvas, hip, foot, bone) => {
  const hock = bend(hip, foot, [-2, 1])
  canvas.line(hip, hock, 3, bone, { edge: false })
  canvas.line(hock, foot, 2.2, bone, { edge: false })
  canvas.rect(foot[0], foot[1] - 1, foot[0] + 2, foot[1], bone)
}

/** A front leg: nearly straight, with a paw. */
const frontLeg = (canvas, shoulder, foot, bone) => {
  const knee = bend(shoulder, foot, [1, 0])
  canvas.line(shoulder, knee, 3, bone, { edge: false })
  canvas.line(knee, foot, 2.2, bone, { edge: false })
  canvas.rect(foot[0], foot[1] - 1, foot[0] + 2, foot[1], bone)
}

/**
 * The long dog skull: a round back of the head with a pointed ear, a long
 * snout, and a lower jaw that swings open from a hinge under the eye.
 */
const houndSkull = (canvas, [x, y], jaw) => {
  // The lower jaw first, so the snout covers its hinge.
  const hinge = [x + 1, y + 2]
  const jawTip = [x + 10, y + 3 + jaw * 6]
  canvas.polygon([hinge, jawTip, [jawTip[0] - 1, jawTip[1] + 2], [x, y + 4]], BONE)
  canvas.polygon([[x + 7, y + 1 + jaw * 2], [x + 8, y + 2 + jaw * 3], [x + 6, y + 2 + jaw * 2]], material('#f4f1e6'), { edge: false })
  canvas.ellipse(x, y, 5.5, 4.5, BONE)
  canvas.polygon([[x - 3, y - 2], [x - 1, y - 8], [x + 1, y - 3]], BONE)
  canvas.polygon([[x + 2, y - 2], [x + 11, y], [x + 11, y + 2], [x + 3, y + 2]], BONE)
  // Teeth along the top of the snout, an eye hole with a red glow, and a nose hole.
  for (const tx of [x + 5, x + 7, x + 9]) canvas.dots([[tx, y + 3]], '#f4f1e6')
  canvas.rect(x, y - 1, x + 1, y, SOCKET, { edge: false })
  canvas.dots([[x + 1, y - 1]], EYE_GLOW)
  canvas.dots([[x + 10, y]], SOCKET.base)
}

/** White sparks above and below the snout on the frame the jaw snaps shut. */
const biteFlash = (canvas, [x, y]) => {
  canvas.dots([[x + 8, y - 4], [x + 9, y - 5], [x + 11, y - 3], [x + 12, y - 4], [x + 8, y + 6], [x + 9, y + 7], [x + 11, y + 6]], '#ffffff')
}
