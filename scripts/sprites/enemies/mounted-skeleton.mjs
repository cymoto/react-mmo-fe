/**
 * A mounted skeleton: a plain skeleton riding a bare skeletal horse, with a
 * rusty sword. Horse and rider are drawn smaller than a skeleton on foot, so
 * both fit the same 48 x 48 frame. Its attack is a cut from the saddle: the
 * sword goes up behind the skull, high up, then cuts down past the horse's
 * neck as the horse surges forward a step.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { material } from '../frame.mjs'
import { weaponAxis } from './armored-skeleton.mjs'
import { drawSkeletalHorse, horsePose, saddle } from './parts/skeletal-horse.mjs'
import { BONE, DARK_BONE } from './parts/undead-bones.mjs'
import { drawSmallSkull } from './parts/mounted-rider.mjs'

export const id = 'mounted_skeleton'

const RUSTY_BLADE = material('#b0aaa6')
const RUST = '#9a5a34'
const GRIP = material('#5a3e22')
const GUARD = material('#8a6a3a')

/**
 * A pose is the horse's pose plus the rider's sword hand: `hand` is where it
 * is from the saddle, `aim` which way the sword points, `raised` true when
 * it's up behind the skull (drawn before the skull).
 */
const IDLE = [
  { horse: horsePose({ tail: [3, 33] }), hand: [4, -5], aim: [0.2, -0.98] },
  { horse: horsePose({ head: [0, 1], tail: [0, 35] }), hand: [4, -5], aim: [0.2, -0.98] },
  { horse: horsePose({ y: 1, tail: [1, 34] }), hand: [4, -4], aim: [0.2, -0.98] },
  { horse: horsePose({ y: 1, head: [0, -1], tail: [2, 31] }), hand: [4, -4], aim: [0.2, -0.98] },
]

const CUT = [
  { horse: horsePose({ head: [-1, -1], tail: [2, 31] }), hand: [-1, -17], aim: [-0.6, -0.8], raised: true },
  { horse: horsePose({ head: [-1, -2], tail: [2, 30] }), hand: [4, -20], aim: [0.3, -0.95], raised: true },
  { horse: horsePose({ x: 2, head: [1, 1], feet: [[36, 41], [32, 45], [14, 45], [9, 45]], tail: [4, 29] }), hand: [11, -9], aim: [0.95, 0.3] },
  { horse: horsePose({ x: 2, y: 1, feet: [[34, 45], [30, 45], [14, 45], [10, 45]], tail: [5, 31] }), hand: [11, -3], aim: [0.6, 0.8] },
]

export const rows = { idle: IDLE, attack: CUT }

export const draw = (canvas, pose) => {
  drawSkeletalHorse(canvas, pose.horse)
  const seat = saddle(pose.horse)
  const hand = [seat[0] + pose.hand[0], seat[1] + pose.hand[1]]
  ridingSkeleton(canvas, seat, hand, pose)
}

/** The rider: the far arm on the reins, ribs and pelvis on the saddle, the near leg down the horse's side, the skull and the sword arm. */
const ridingSkeleton = (canvas, [sx, sy], hand, pose) => {
  const shoulder = [sx + 2, sy - 10]
  canvas.line([sx + 1, sy - 10], [sx + 8, sy - 5], 2, DARK_BONE, { edge: false })
  canvas.rect(sx, sy - 11, sx + 1, sy, BONE)
  for (const y of [sy - 10, sy - 7.5, sy - 5]) canvas.rect(sx - 3, y, sx + 4, y + 0.6, BONE)
  canvas.rect(sx - 3, sy - 1, sx + 3, sy + 1, BONE)
  canvas.line([sx + 1, sy], [sx + 6, sy + 3], 2.5, BONE)
  canvas.line([sx + 6, sy + 3], [sx + 5, sy + 10], 2.2, BONE)
  if (pose.raised) swordArm(canvas, shoulder, hand, pose)
  drawSmallSkull(canvas, [sx + 2, sy - 16], BONE)
  if (!pose.raised) swordArm(canvas, shoulder, hand, pose)
}

const swordArm = (canvas, shoulder, hand, pose) => {
  if (pose.raised) rustySword(canvas, hand, pose.aim)
  canvas.line(shoulder, hand, 2.2, BONE)
  canvas.ellipse(hand[0], hand[1], 1.5, 1.5, BONE, { edge: false })
  if (!pose.raised) rustySword(canvas, hand, pose.aim)
}

/** A short rusty sword: a leather grip, a bronze guard and a pitted blade. */
const rustySword = (canvas, hand, aim) => {
  const { at } = weaponAxis(hand, aim)
  canvas.line(at(-2), at(1), 1.6, GRIP)
  canvas.line(at(1.5, -2.5), at(1.5, 2.5), 1.6, GUARD)
  canvas.polygon([at(2.5, -1.2), at(9.5, -1.2), at(11, 0), at(9.5, 1.2), at(2.5, 1.2)], RUSTY_BLADE)
  canvas.dots([at(5, 0).map(Math.round), at(8, 1).map(Math.round)], RUST)
}
