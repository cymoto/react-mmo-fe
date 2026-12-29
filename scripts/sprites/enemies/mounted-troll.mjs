/**
 * A mounted troll: a green club troll (the colours of club_troll) riding a
 * big grey, elephant-like beast with thick legs, a floppy ear, a long trunk
 * and two curved tusks. The troll sits in a wooden howdah (a riding box)
 * strapped on a red blanket. Both are drawn smaller than they'd be alone, so
 * they fit the same 48 x 48 frame as everyone else.
 *
 * Its attack: the troll heaves its club up and back while the beast rears its
 * near front leg and lifts its trunk; then the club swings forward and the
 * foot stamps down in a cloud of dust (the hit).
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { material, tint } from '../frame.mjs'
import { weaponAxis } from './armored-skeleton.mjs'

export const id = 'mounted_troll'

// The troll, from the still picture (public/art/enemies/mounted_troll.svg).
const TROLL = material('#6b8f4e')
const BROW = material(tint('#6b8f4e', -0.4))
const TROLL_EYE = '#facc15'
// The beast.
const HIDE = material('#8a7f78')
const FAR_HIDE = material(tint('#8a7f78', -0.2))
const EAR = material(tint('#8a7f78', -0.12))
const TUSK = material('#ece6d2')
const NAIL = '#d6cfc4'
// The howdah and its blanket.
const BLANKET = material('#9f1239')
const WOOD = material('#9a6034')
const DARK_WOOD = material('#4d301a')
const GOLD = material('#e2b848')
const LEATHER = material('#7a4a2c')
const IRON = material('#8a92a4')
const DUST = material('#a8977a')

/**
 * Its own poses:
 * - bob: how far the beast (and everything on it) sinks,
 * - lift: how far the beast's near front foot is off the ground,
 * - trunkUp: true when the beast lifts its trunk,
 * - hand / aim / raised: the troll's club hand, which way the club points, and
 *   whether it's up behind the troll's head,
 * - stomp: true on the frame the foot hits the ground.
 */
const IDLE = [0, 0, 1, 1].map((bob) => ({ bob, lift: 0, hand: [30, 15], aim: [0.3, 0.95] }))

const SMASH = [
  { bob: 0, lift: 2, hand: [27, 9], aim: [-0.3, -0.95], raised: true },
  { bob: -1, lift: 6, trunkUp: true, hand: [19, 9], aim: [-0.9, -0.45], raised: true },
  { bob: 0, lift: 4, trunkUp: true, hand: [31, 11], aim: [0.97, 0.25] },
  { bob: 2, lift: 0, hand: [32, 14], aim: [0.8, 0.6], stomp: true },
]

export const rows = { idle: IDLE, attack: SMASH }

export const draw = (canvas, pose) => {
  const b = pose.bob
  // Far side first: the beast's far legs, a shade darker.
  pillarLeg(canvas, [9, 33 + b], 45, FAR_HIDE)
  pillarLeg(canvas, [34, 32 + b], 45, FAR_HIDE)
  beastBody(canvas, b)
  pillarLeg(canvas, [13, 34 + b], 45, HIDE)
  pillarLeg(canvas, [29, 34 + b], 45 - pose.lift, HIDE)
  beastHead(canvas, [37, 24 + b], pose.trunkUp)
  howdah(canvas, b)
  troll(canvas, b, pose)
  if (pose.stomp) stompDust(canvas, 29)
}

// ---------------------------------------------------------------------------
// The beast
// ---------------------------------------------------------------------------

/** A thick, straight leg like a pillar, from the body down to a round foot with pale toenails. */
const pillarLeg = (canvas, [x, top], footY, hide) => {
  canvas.rect(x - 3, top, x + 3, footY - 1, hide)
  canvas.rect(x - 3, footY - 1, x + 3, footY, material(tint(hide.base, -0.15)))
  canvas.dots([[x - 2, footY], [x, footY], [x + 2, footY]], NAIL)
}

/** The big round body with a few wrinkles. */
const beastBody = (canvas, b) => {
  canvas.ellipse(21, 29 + b, 16, 9, HIDE)
  for (const [x, y] of [[9, 31], [11, 33], [30, 34]]) canvas.dots([[x, y + b], [x + 1, y + b]], HIDE.shade)
}

/**
 * The head: a big round head with a small dark eye, a floppy ear, two tusks
 * curving forward and a long trunk that hangs down and curls (or lifts up).
 */
const beastHead = (canvas, [x, y], trunkUp) => {
  canvas.ellipse(x, y, 7, 7, HIDE)
  trunk(canvas, [x + 5, y + 3], trunkUp)
  for (const [dx, tusk] of [[-1, material(tint(TUSK.base, -0.2))], [0, TUSK]]) {
    canvas.line([x + 2 + dx, y + 4], [x + 6 + dx, y + 7], 2, tusk)
    canvas.line([x + 6 + dx, y + 7], [x + 9 + dx, y + 4], 1.6, tusk)
  }
  canvas.ellipse(x - 3, y + 1, 4, 6, EAR)
  canvas.dots([[x - 4, y + 3], [x - 3, y + 5]], EAR.shade)
  canvas.rect(x + 2, y - 2, x + 3, y - 1, material('#15121e'), { edge: false })
  canvas.dots([[x + 2, y - 2]], '#ffffff')
}

/** The trunk: hanging down and curling at the tip, or lifted up and forward with its tip open. */
const trunk = (canvas, base, up) => {
  const points = up
    ? [base, [base[0] + 3, base[1] - 4], [base[0] + 3, base[1] - 10], [base[0] + 1, base[1] - 12]]
    : [base, [base[0] + 3, base[1] + 6], [base[0] + 3, base[1] + 12], [base[0] + 1, base[1] + 14]]
  const widths = [4, 3, 2.5]
  for (let i = 0; i < 3; i++) canvas.line(points[i], points[i + 1], widths[i], HIDE, { edge: false })
  for (const [px, py] of points.slice(1, 3)) canvas.dots([[Math.round(px) - 1, Math.round(py)]], HIDE.shade)
}

/** A red blanket over the beast's back and a wooden box on top, with gold corners and a little roof frame. */
const howdah = (canvas, b) => {
  canvas.polygon([[9, 21 + b], [32, 21 + b], [31, 29 + b], [27, 27 + b], [21, 29 + b], [15, 27 + b], [10, 29 + b]], BLANKET)
  canvas.rect(9, 21 + b, 32, 21 + b, GOLD, { edge: false })
  canvas.rect(11, 15 + b, 30, 20 + b, WOOD)
  canvas.rect(11, 15 + b, 30, 15 + b, DARK_WOOD, { edge: false })
  for (const x of [12, 29]) canvas.rect(x, 16 + b, x, 19 + b, GOLD, { edge: false })
  for (const x of [11, 30]) canvas.rect(x, 9 + b, x, 14 + b, DARK_WOOD, { edge: false })
}

// ---------------------------------------------------------------------------
// The troll in the howdah
// ---------------------------------------------------------------------------

/** The troll from the belly up: the far arm on the box's rim, its body, the head and the club arm. */
const troll = (canvas, b, pose) => {
  canvas.line([16, 11 + b], [13, 15 + b], 3.5, material(tint(TROLL.base, -0.18)))
  canvas.ellipse(21, 12 + b, 6.5, 5, TROLL)
  canvas.rect(14, 15 + b, 28, 16 + b, WOOD)
  const shoulder = [25, 10 + b]
  const hand = [pose.hand[0], pose.hand[1] + b]
  if (pose.raised) clubArm(canvas, shoulder, hand, pose.aim, true)
  trollHead(canvas, [24, 6 + b])
  if (!pose.raised) clubArm(canvas, shoulder, hand, pose.aim, false)
}

/** A small troll head: a heavy dark brow, yellow eyes and two little tusks. */
const trollHead = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 4.5, 4, TROLL)
  canvas.rect(x - 2, y - 1, x + 4, y - 1, BROW, { edge: false })
  canvas.dots([[x, y], [x + 3, y]], TROLL_EYE)
  canvas.dots([[x, y + 3], [x + 3, y + 3]], TUSK.base)
}

/** The thick club arm, its fist, and the club in it (behind the arm when raised, in front when not). */
const clubArm = (canvas, shoulder, hand, aim, raised) => {
  if (raised) club(canvas, hand, aim)
  canvas.line(shoulder, hand, 3.5, TROLL)
  canvas.ellipse(hand[0], hand[1], 2, 2, TROLL)
  if (!raised) club(canvas, hand, aim)
}

/** A wooden club, smaller than the club troll's: a leather grip and wood that gets fatter, with iron studs. */
const club = (canvas, hand, aim) => {
  const { at } = weaponAxis(hand, aim)
  canvas.line(at(-2), at(1.5), 2, LEATHER)
  canvas.polygon([at(1.5, -1.5), at(7, -2.5), at(10, -3.5), at(11, 0), at(10, 3.5), at(7, 2.5), at(1.5, 1.5)], WOOD)
  for (const [t, s] of [[7, -1.5], [9, 2]]) canvas.dots([at(t, s).map(Math.round)], IRON.light)
}

/** Dust puffing out on both sides of the foot as it stamps down. */
const stompDust = (canvas, x) => {
  canvas.ellipse(x - 6, 45, 3, 2, DUST, { edge: false })
  canvas.ellipse(x + 6, 45, 3, 2, DUST, { edge: false })
  canvas.dots([[x - 9, 41], [x + 8, 40], [x - 5, 39], [x + 10, 43]], '#d6c8a8')
}
