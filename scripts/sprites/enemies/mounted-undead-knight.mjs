/**
 * A mounted undead knight: the undead knight (same blackened plate, glowing
 * helm slits and torn red cape, see undead-knight.mjs) riding a skeletal
 * warhorse in red barding with an iron face plate. It carries a lance and a
 * small kite shield. Horse and rider are drawn smaller than a knight on foot,
 * so both fit the same 48 x 48 frame.
 *
 * Its attack is a lance charge: lance up, lance lowered level, then the horse
 * surges forward with its head down and the lance strikes (a white spark at
 * the point), then the lance comes back up.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { FRAME, material, unit } from '../frame.mjs'
import { drawSkeletalHorse, horsePose, saddle } from './parts/skeletal-horse.mjs'
import { BONE } from './parts/undead-bones.mjs'
import { bucketHelm, CAPE, cuirass, DARK_PLATE, GOLD, kiteShield, PLATE, pauldron, tatteredCape } from './undead-knight.mjs'

export const id = 'mounted_undead_knight'

const WOOD = material('#5a3e22')
const STEEL = material('#c4cad8')

/** How far the lance reaches in front of the hand and behind it, in pixels (cut short at the frame's edge). */
const LANCE_FRONT = 20
const LANCE_BACK = 8

/**
 * A pose is the horse's pose plus the rider's lance hand: `hand` is where it
 * is from the saddle, `dir` the way the lance points, `hit` true on the frame
 * the point strikes.
 */
const IDLE = [
  { horse: horsePose({ tail: [3, 33] }), hand: [7, -6], dir: [0.3, -1] },
  { horse: horsePose({ head: [0, 1], tail: [2, 35] }), hand: [7, -6], dir: [0.3, -1] },
  { horse: horsePose({ y: 1, tail: [3, 34] }), hand: [7, -5], dir: [0.3, -1] },
  { horse: horsePose({ y: 1, head: [0, -1], tail: [4, 31] }), hand: [7, -5], dir: [0.3, -1] },
]

const CHARGE = [
  { horse: horsePose({ head: [-1, -1], tail: [2, 31] }), hand: [5, -9], dir: [0.6, -0.8] },
  { horse: horsePose({ head: [0, 2], tail: [2, 31] }), hand: [6, -10], dir: [1, 0.05] },
  { horse: horsePose({ x: 2, head: [1, 4], feet: [[36, 40], [33, 44], [13, 45], [9, 45]], tail: [0, 28] }), hand: [9, -10], dir: [1, 0.1], hit: true },
  { horse: horsePose({ x: 1, y: 1, head: [0, 1], tail: [3, 31] }), hand: [7, -8], dir: [0.8, -0.6] },
]

export const rows = { idle: IDLE, attack: CHARGE }

export const draw = (canvas, pose) => {
  const seat = saddle(pose.horse)
  const hand = [seat[0] + pose.hand[0], seat[1] + pose.hand[1]]
  tatteredCape(canvas, [[seat[0] - 3, seat[1] - 12], [seat[0] + 2, seat[1] - 12]], seat[1] + 2, 8)
  drawSkeletalHorse(canvas, pose.horse, { barding: CAPE, plate: DARK_PLATE })
  ridingKnight(canvas, seat, hand)
  lance(canvas, hand, pose)
  ridingHand(canvas, hand)
}

/** The knight in the saddle: a plated leg down the horse's side, the breastplate, the far-arm shield, the helm and a shoulder plate. */
const ridingKnight = (canvas, [sx, sy]) => {
  canvas.line([sx + 1, sy], [sx + 6, sy + 3], 3.5, PLATE)
  canvas.line([sx + 6, sy + 3], [sx + 5, sy + 10], 3, DARK_PLATE)
  canvas.rect(sx + 4, sy + 9, sx + 8, sy + 10, DARK_PLATE)
  cuirass(canvas, [sx - 4, sy - 12], [sx + 5, sy + 1])
  kiteShield(canvas, [sx + 9, sy - 3], 0.6)
  bucketHelm(canvas, [sx + 1, sy - 17], 0.62)
  pauldron(canvas, [sx + 3, sy - 11], 0.6)
}

/** The near arm from the shoulder to the lance: a plated upper arm and a bony forearm. */
const ridingHand = (canvas, hand) => {
  canvas.ellipse(hand[0], hand[1], 1.6, 1.6, DARK_PLATE, { edge: false })
}

/**
 * The lance: a dark wooden shaft, a steel cone (the vamplate) guarding the
 * hand, and a steel point at the front end. It's cut short so it never
 * leaves the frame, and the point is always drawn at the end it reaches.
 */
const lance = (canvas, hand, pose) => {
  const dir = unit(pose.dir)
  const front = Math.min(LANCE_FRONT, reachInFrame(hand, dir))
  const along = (t) => [hand[0] + dir[0] * t, hand[1] + dir[1] * t]
  const side = [-dir[1], dir[0]]
  const off = ([x, y], s) => [x + side[0] * s, y + side[1] * s]
  const shoulder = [hand[0] - 7, hand[1] - 3]
  canvas.line(shoulder, [hand[0] - 3, hand[1] + 1], 3, PLATE)
  canvas.line([hand[0] - 3, hand[1] + 1], hand, 2, BONE)
  canvas.line(along(-LANCE_BACK), along(front - 3), 2, WOOD)
  canvas.polygon([off(along(1), -2.5), off(along(1), 2.5), along(5)], STEEL)
  canvas.polygon([off(along(front - 4), -1.5), off(along(front - 4), 1.5), along(front)], STEEL)
  canvas.dots([along(front - 7).map(Math.round)], GOLD.base)
  if (pose.hit) strikeSpark(canvas, along(front).map(Math.round))
}

/** How far from the hand a line in direction `dir` can go before it leaves the frame (keeping a pixel for the outline). */
const reachInFrame = ([x, y], [dx, dy]) => {
  const limits = []
  if (dx > 0) limits.push((FRAME - 2 - x) / dx)
  if (dx < 0) limits.push((1 - x) / dx)
  if (dy > 0) limits.push((FRAME - 2 - y) / dy)
  if (dy < 0) limits.push((1 - y) / dy)
  return Math.floor(Math.min(...limits))
}

/** A little white star where the lance point strikes. */
const strikeSpark = (canvas, [x, y]) => {
  canvas.dots([[x - 1, y - 3], [x - 2, y + 3], [x - 3, y - 1], [x - 3, y + 1], [x, y - 2], [x, y + 2]], '#ffffff')
}
