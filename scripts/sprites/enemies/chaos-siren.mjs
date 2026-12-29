/**
 * The chaos siren: a horned, bat-winged demon woman riding a black pegasus (the colours of
 * public/art/enemies/chaos_siren.svg). She's fully covered: a dark breastplate with a high
 * crimson collar, long sleeves, and a long dark-red robe hanging down the horse's side.
 * Horse and rider are drawn small enough that both fit one 48 x 48 frame.
 *
 * Idle: the pegasus beats its feathered wing up and down and she sways with it.
 * Attack: a claw strike from the saddle: she rears back with her arm up, the pegasus surges
 * forward, her claws rake down with three pink streaks, then she settles back.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { bend, material, tint } from '../frame.mjs'

export const id = 'chaos_siren'

const PEGASUS = material('#2b2535')
const FAR_PEGASUS = material('#1f1a28')
const HOOF = material('#6b6478')
const MANE = material('#6d28d9')
const FEATHER = material('#4a4058')
const FEATHER_LINE = material(tint('#4a4058', -0.35))
const FEATHER_TIP = '#a79bbd'
const SKIN = material('#d4b4d8')
const HAIR = material('#4c1d3d')
const ARMOR = material('#3a3050')
const SLEEVE = material('#4a3f63')
const COLLAR = material('#be123c')
const ROBE = material('#5b1730')
const BAT_WING = material('#8b1e3f')
const WING_BONE = material('#3b0d1f')
const HORN = material('#e3d7c3')
const GLOW = '#f472b6'

/** Long dark hair down her back, a pale violet face with a glowing pink eye, and two horns curving back. */
const head = (canvas, at) => {
  canvas.polygon([at(20, 5), at(24, 2), at(26, 4), at(25, 10), at(25, 18), at(20, 16), at(19, 9)], HAIR)
  canvas.ellipse(...at(26, 7.5), 2.6, 3.4, SKIN)
  canvas.polygon([at(22, 4), at(25, 2), at(28.5, 3.5), at(27.5, 5), at(25, 5), at(24, 8)], HAIR, { edge: false })
  canvas.dots([at(27, 7)], GLOW)
  canvas.dots([at(28, 10), at(27, 11)], SKIN.shade)
  for (const [root, curve, tip] of [[at(24, 3), at(22, 0), at(19, 0)], [at(26, 2.5), at(25, 0), at(23, -1)]]) {
    canvas.line(root, curve, 1.6, HORN, { edge: false })
    canvas.line(curve, tip, 1.2, HORN, { edge: false })
  }
}

/**
 * A pose, everything in pixels in the 48 x 48 frame:
 * - x, y: how far horse and rider are moved (a surge forward, a bob down),
 * - head: how far the horse's head is moved on top of that (it nods and tosses),
 * - wing: where the pegasus's wing tip is (it beats up and down),
 * - hand: where her claw hand is, from her shoulder,
 * - slash: true on the frame her claws strike (three pink streaks in front of her hand).
 */
const IDLE = [
  { x: 0, y: 0, head: [0, 0], wing: [8, 3], hand: [6, 2] },
  { x: 0, y: 0, head: [0, 1], wing: [4, 12], hand: [6, 2] },
  { x: 0, y: 1, head: [0, 1], wing: [5, 22], hand: [6, 3] },
  { x: 0, y: 1, head: [0, -1], wing: [4, 12], hand: [6, 3] },
]

const CLAW = [
  { x: -1, y: 0, head: [0, -2], wing: [8, 3], hand: [1, -9] },
  { x: 0, y: -1, head: [-1, -2], wing: [4, 12], hand: [5, -11] },
  { x: 2, y: 0, head: [1, 2], wing: [5, 22], hand: [12, 1], slash: true },
  { x: 1, y: 1, head: [0, 1], wing: [4, 12], hand: [8, 4] },
]

export const rows = { idle: IDLE, attack: CLAW }

export const draw = (canvas, pose) => {
  const at = (px, py) => [px + pose.x, py + pose.y]
  batWing(canvas, at)
  pegasusWing(canvas, at, pose.wing)
  blackPegasus(canvas, at, pose.head)
  siren(canvas, at, pose)
}

// ---------------------------------------------------------------------------
// The pegasus
// ---------------------------------------------------------------------------

/** The black pegasus side on, facing right: far legs, a violet tail, the body, near legs, neck, mane and head. */
const blackPegasus = (canvas, at, head) => {
  leg(canvas, at(12, 32), at(10, 45), FAR_PEGASUS, -1)
  leg(canvas, at(31, 32), at(30, 45), FAR_PEGASUS, 1)
  tail(canvas, at)
  canvas.ellipse(...at(22, 30), 12, 5.5, PEGASUS)
  leg(canvas, at(14, 32), at(14, 45), PEGASUS, -1)
  leg(canvas, at(33, 32), at(35, 45), PEGASUS, 1)
  const poll = at(38 + head[0], 14 + head[1])
  canvas.line(at(31, 28), poll, 5, PEGASUS)
  mane(canvas, at(31, 26), poll)
  horseHead(canvas, poll)
}

/** One leg: a bend at the knee (or hock, for the back legs, which bend the other way), down to a grey hoof. */
const leg = (canvas, top, foot, mat, front) => {
  const knee = bend(top, foot, [front, 0])
  canvas.line(top, knee, 3, mat, { edge: false })
  canvas.line(knee, [foot[0], foot[1] - 1], 2.2, mat, { edge: false })
  canvas.rect(foot[0] - 1, foot[1] - 1, foot[0] + 2, foot[1], HOOF)
}

/** A long violet tail streaming back from the hip and down. */
const tail = (canvas, at) => {
  canvas.line(at(11, 28), at(4, 31), 3, MANE, { edge: false })
  canvas.line(at(4, 31), at(2, 40), 2, MANE, { edge: false })
}

/** Violet strands along the top of the neck. */
const mane = (canvas, withers, poll) => {
  for (let i = 0; i < 4; i++) {
    const t = 0.15 + i * 0.25
    const root = [withers[0] + (poll[0] - withers[0]) * t - 1, withers[1] + (poll[1] - withers[1]) * t]
    canvas.line(root, [root[0] - 4, root[1] + 2], 1.6, MANE, { edge: false })
  }
}

/** The head from the poll (its top) down to the muzzle, with an ear and a pink-glowing eye. */
const horseHead = (canvas, [x, y]) => {
  canvas.polygon([[x - 2, y - 2], [x + 3, y - 2], [x + 9, y + 5], [x + 8, y + 8], [x + 4, y + 8], [x - 2, y + 3]], PEGASUS)
  canvas.polygon([[x - 1, y - 2], [x, y - 6], [x + 2, y - 2]], PEGASUS)
  canvas.dots([[x + 2, y]], GLOW)
  canvas.dots([[x + 7, y + 6]], '#15121e')
}

/** The feathered wing, raised behind the rider from the pegasus's shoulders out to `tip`, with darker feather lines and pale tips. */
const pegasusWing = (canvas, at, tip) => {
  const root = at(26, 27)
  const front = at(31, 25)
  const tipAt = at(...tip)
  const mid = [(root[0] + tipAt[0]) / 2 - 2, (root[1] + tipAt[1]) / 2 + 6]
  canvas.polygon([root, front, [tipAt[0] + 6, tipAt[1] - 1], tipAt, mid], FEATHER)
  for (let i = 1; i <= 4; i++) {
    const t = i / 5
    const along = [front[0] + (tipAt[0] - front[0]) * t, front[1] + (tipAt[1] - front[1]) * t]
    canvas.line(root, along, 1, FEATHER_LINE, { edge: false })
  }
  canvas.dots([tipAt.map(Math.round), [Math.round(tipAt[0] + 3), Math.round(tipAt[1])]], FEATHER_TIP)
}

// ---------------------------------------------------------------------------
// The rider
// ---------------------------------------------------------------------------

/** A bat wing rising from her back: dark red skin stretched between three bony fingers. */
const batWing = (canvas, at) => {
  const root = at(21, 15)
  const tips = [at(17, 2), at(10, 3), at(7, 10)]
  canvas.polygon([root, at(20, 7), tips[0], at(13, 5), tips[1], at(10, 8), tips[2], at(13, 13), at(17, 19)], BAT_WING)
  for (const tip of tips) canvas.line(root, tip, 1, WING_BONE, { edge: false })
  canvas.dots([tips[0].map(Math.round)], HORN.base)
}

/** The siren in the saddle: robe, breastplate, hair, head, horns and her claw arm (with the slash on a strike). */
const siren = (canvas, at, pose) => {
  canvas.polygon([at(20, 22), at(29, 22), at(31, 37), at(27, 36), at(24, 38), at(21, 36), at(18, 37)], ROBE)
  canvas.polygon([at(21, 12), at(28, 12), at(29, 24), at(20, 24)], ARMOR)
  canvas.rect(...at(22, 11), ...at(27, 12), COLLAR, { edge: false })
  head(canvas, at)
  clawArm(canvas, at(26, 15), pose)
}

/** Her near arm in a long dark sleeve, from the shoulder to pale clawed fingers. On a strike, three pink streaks rake past the claws. */
const clawArm = (canvas, shoulder, pose) => {
  const hand = [shoulder[0] + pose.hand[0], shoulder[1] + pose.hand[1]]
  const elbow = bend(shoulder, hand, [0, 2])
  canvas.line(shoulder, elbow, 2.6, SLEEVE)
  canvas.line(elbow, hand, 2.2, SLEEVE)
  const [hx, hy] = hand.map(Math.round)
  canvas.dots([[hx + 1, hy - 1], [hx + 2, hy], [hx + 1, hy + 1]], SKIN.light)
  if (pose.slash) for (let i = 0; i < 3; i++) canvas.line([hx + 2 + i * 2, hy - 5], [hx + 5 + i * 2, hy + 3], 1, material(GLOW), { edge: false })
}
