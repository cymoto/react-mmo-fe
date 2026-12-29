/**
 * A rock golem with a stone club (the colours of public/art/enemies/golem.svg
 * and public/art/enemy-weapons/stone-club.svg). The body comes from
 * parts/rock-golem.mjs.
 *
 * Idle: slow, heavy breathing. It sinks a pixel as it breathes out, and its
 * cracks and eyes flare brighter as it breathes in.
 * Attack: a heavy overhead swing. It heaves the club up behind its head
 * (wind-up), brings it over the top, then smashes it down in front with its
 * cracks blazing and dust and stone chips flying (the hit).
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { material } from '../frame.mjs'
import { weaponAxis } from './armored-skeleton.mjs'
import { DARK_ROCK, drawDust, drawGolem, MOSS, ROCK } from './parts/rock-golem.mjs'

export const id = 'golem'

const BACK_FIST = [12, 33]

/**
 * Its poses (see parts/rock-golem.mjs), plus
 * - aim: which way the club points from the front fist,
 * - raised: true when the club is up behind its head, so it's drawn first,
 * - impact: true on the frame the club hits the ground.
 */
const IDLE = [
  { bob: 0, front: [37, 31], back: BACK_FIST, aim: [0.4, 1], glow: 'bright' },
  { bob: 0, front: [37, 31], back: BACK_FIST, aim: [0.4, 1], glow: 'bright' },
  { bob: 1, front: [37, 32], back: [12, 34], aim: [0.4, 1] },
  { bob: 1, front: [37, 32], back: [12, 34], aim: [0.4, 1] },
]

const SWING = [
  { bob: 0, lean: -1, front: [31, 15], back: BACK_FIST, aim: [-0.9, -0.6], raised: true },
  { bob: -1, lean: 0, front: [32, 9], back: BACK_FIST, aim: [-1, -0.15], raised: true, glow: 'bright' },
  { bob: 1, lean: 2, front: [35, 16], back: BACK_FIST, aim: [0.6, -0.8] },
  { bob: 2, lean: 3, front: [39, 30], back: [13, 35], aim: [0.35, 1], impact: true, glow: 'bright' },
]

export const rows = { idle: IDLE, attack: SWING }

const LEATHER = material('#7a4a2c')
const GLOW = '#fbbf24'

export const draw = (canvas, pose) => {
  drawGolem(canvas, pose, {
    behind: (c) => pose.raised && drawStoneClub(c, pose),
    inFront: (c) => !pose.raised && drawStoneClub(c, pose),
  })
  if (pose.impact) drawDust(canvas, clubHead(pose).map(Math.round))
}

/** The stone club in the front fist: a leather-bound handle, then a lumpy boulder head with moss and a glowing crack. */
const drawStoneClub = (canvas, pose) => {
  const { at } = weaponAxis(pose.front, pose.aim)
  canvas.line(at(-3), at(5), 3.5, LEATHER)
  canvas.polygon([at(4, -2.5), at(9, -4.5), at(14, -6), at(17, -2), at(17, 2), at(14, 6), at(9, 4.5), at(4, 2.5)], ROCK)
  canvas.polygon([at(10, 1), at(14, 6), at(17, 2)], DARK_ROCK, { edge: false })
  canvas.ellipse(...at(12, -4), 2.5, 1.4, MOSS, { edge: false })
  canvas.dots([at(9, 1), at(10, 0), at(11, 1), at(12, 0), at(14, -1)].map((p) => p.map(Math.round)), GLOW)
}

/** Where the club's head is, for the dust on the hit frame. */
const clubHead = (pose) => {
  return weaponAxis(pose.front, pose.aim).at(16)
}
