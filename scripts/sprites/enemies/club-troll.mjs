/**
 * A club troll: a big, hunched green-grey troll with tusks, yellow eyes and a
 * wooden club. It fills most of the frame. Its attack is a heavy smash: it
 * lifts the club and heaves it back over its head (wind-up), swings it down
 * in front, and slams it into the ground with a shockwave (the hit).
 *
 * A troll is wider than a person, so this file has its own poses (see SMASH)
 * instead of the shared hero poses. Drawn facing right; the sheet is mirrored.
 */
import { material, tint } from '../frame.mjs'
import { weaponAxis } from './armored-skeleton.mjs'

export const id = 'club_troll'

// Colours from the still picture (public/art/enemies/club_troll.svg) and the wooden club.
const SKIN = material('#6b8f4e')
const FAR_SKIN = material(tint('#6b8f4e', -0.18))
const BROW = material(tint('#6b8f4e', -0.4))
const TUSK = material('#ece6d2')
const EYE = '#facc15'
const LOINCLOTH = material('#5a3e22')
const WOOD = material('#9a6034')
const DARK_WOOD = material('#4d301a')
const LEATHER = material('#7a4a2c')
const IRON = material('#8a92a4')
const DUST = material('#a8977a')

/**
 * A troll pose: bob is how far the body sinks, hand is where the club hand is,
 * aim is which way the club points from it, raised means the club is up behind
 * the head (drawn before the head), impact adds the shockwave.
 */
const IDLE = [
  { bob: 0, hand: [37, 27], aim: [0.15, 1] },
  { bob: 0, hand: [37, 27], aim: [0.15, 1] },
  { bob: 1, hand: [37, 28], aim: [0.15, 1] },
  { bob: 1, hand: [37, 28], aim: [0.15, 1] },
]

const SMASH = [
  { bob: 0, hand: [28, 18], aim: [-0.2, -1], raised: true },
  { bob: -1, hand: [22, 13], aim: [-0.8, -0.6], raised: true },
  { bob: 1, hand: [31, 21], aim: [0.95, 0.3] },
  { bob: 2, hand: [34, 30], aim: [0.55, 0.85], impact: true },
]

export const rows = { idle: IDLE, attack: SMASH }

export const draw = (canvas, pose) => {
  const b = pose.bob
  const frontShoulder = [32, 22 + b]
  // Far side first: the back arm and the back leg, a shade darker.
  canvas.line([16, 22 + b], [10, 34 + b], 5, FAR_SKIN)
  canvas.ellipse(10, 35 + b, 3, 3, FAR_SKIN)
  leg(canvas, [18, 34 + b], [15, 45], FAR_SKIN)
  leg(canvas, [29, 34 + b], [31, 45], SKIN)
  belly(canvas, b)
  if (pose.raised) clubArm(canvas, frontShoulder, pose)
  head(canvas, [29, 14 + b])
  if (!pose.raised) clubArm(canvas, frontShoulder, pose)
  if (pose.impact) shockwave(canvas, clubHeadSpot(pose))
}

/** A thick leg from the hip to a wide, flat foot. */
const leg = (canvas, hip, foot, skin) => {
  canvas.line(hip, [foot[0], foot[1] - 2], 6, skin)
  canvas.rect(foot[0] - 3, foot[1] - 2, foot[0] + 4, foot[1], skin)
}

/** The big round body, a couple of warts, and a ragged loincloth. */
const belly = (canvas, b) => {
  canvas.ellipse(24, 27 + b, 12, 10, SKIN)
  canvas.dots([[18, 24 + b], [19, 24 + b], [28, 30 + b]], tint(SKIN.base, -0.3))
  canvas.polygon([[14, 32 + b], [34, 32 + b], [33, 38 + b], [29, 36 + b], [25, 39 + b], [21, 36 + b], [16, 38 + b]], LOINCLOTH)
}

/** A small head hunched forward: a heavy dark brow, yellow eyes and two tusks. */
const head = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 7, 6, SKIN)
  canvas.rect(x - 4, y - 2, x + 6, y - 1, BROW, { edge: false })
  canvas.dots([[x - 1, y], [x + 4, y]], EYE)
  canvas.polygon([[x - 1, y + 3], [x, y + 7], [x + 1, y + 3]], TUSK, { edge: false })
  canvas.polygon([[x + 4, y + 3], [x + 5, y + 7], [x + 6, y + 3]], TUSK, { edge: false })
  canvas.dots([[x - 4, y - 4]], tint(SKIN.base, 0.4))
}

/** The thick front arm, its fist, and the club in it. */
const clubArm = (canvas, shoulder, pose) => {
  if (pose.raised) woodenClub(canvas, pose)
  const elbow = [(shoulder[0] + pose.hand[0]) / 2 + 1, (shoulder[1] + pose.hand[1]) / 2 + 1]
  canvas.line(shoulder, elbow, 6, SKIN)
  canvas.line(elbow, pose.hand, 5, SKIN)
  canvas.ellipse(pose.hand[0], pose.hand[1], 3, 3, SKIN)
  if (!pose.raised) woodenClub(canvas, pose)
}

/**
 * The wooden club: a leather grip, then wood that gets fatter toward the end,
 * with a dark knot and three iron studs.
 */
const woodenClub = (canvas, pose) => {
  const { at } = weaponAxis(pose.hand, pose.aim)
  canvas.line(at(-4), at(2), 3, LEATHER)
  canvas.polygon([at(2, -2), at(11, -3.5), at(16, -5), at(17.5, 0), at(16, 5), at(11, 3.5), at(2, 2)], WOOD)
  canvas.ellipse(...at(11, 1), 1.4, 1.4, DARK_WOOD, { edge: false })
  for (const [t, s] of [[10, -2.5], [14, 3], [15.5, -2.5]]) canvas.dots([at(t, s).map(Math.round)], IRON.light)
}

/** Where the club's head is, for the shockwave on the hit frame. */
const clubHeadSpot = (pose) => {
  return weaponAxis(pose.hand, pose.aim).at(15).map(Math.round)
}

/** Dust clouds on both sides of the club and stones flying up where it slams the ground. */
const shockwave = (canvas, [x]) => {
  canvas.ellipse(x - 6, 45, 3.5, 2, DUST, { edge: false })
  canvas.ellipse(x + 4, 45, 3, 2, DUST, { edge: false })
  canvas.dots([[x - 9, 40], [x - 4, 38], [x + 3, 39], [x + 1, 36], [x - 11, 43]], '#d6c8a8')
}
