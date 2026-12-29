/**
 * A rock troll: a big, hunched, stone-grey troll with yellow eyes and tusks
 * (the colours of public/art/enemies/rock_troll.svg), carrying a boulder
 * (public/art/enemy-weapons/rock.svg). It throws the boulder from up to 3 tiles away.
 * Its attack: lift the boulder to its chest, heave it over its head, hurl
 * it forward, and follow through as it flies off.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { bend, material, tint } from '../frame.mjs'

export const id = 'rock_troll'

/**
 * Its own poses (a troll isn't built like the heroes, so it doesn't use POSES):
 * - bob: how far its body sinks,
 * - front / back: where its front and back fists are,
 * - armsUp: true when its arms are raised behind its head (drawn before the head),
 * - rock: where the boulder is, or null when it's gone, and streak: true while it flies.
 */
const IDLE = [0, 0, 1, 1].map((bob) => ({ bob, front: [36, 33 + bob], back: [11, 36 + bob], rock: [37, 37 + bob] }))

const ATTACK = [
  // Lifting the boulder to its chest.
  { bob: 1, front: [39, 33], back: [30, 34], rock: [40, 26] },
  // Heaving it up over its head.
  { bob: 0, front: [29, 10], back: [19, 10], armsUp: true, rock: [24, 6] },
  // Hurling it forward: arms out, the boulder just let go.
  { bob: 1, front: [40, 21], back: [36, 23], rock: [42, 15], streak: true },
  // Following through as the boulder flies out of the frame.
  { bob: 2, front: [38, 33], back: [33, 34], rock: [46, 20], rockSize: 3.5, streak: true },
]

export const rows = { idle: IDLE, attack: ATTACK }

const SKIN = material('#8a8f99')
const BACK_SKIN = material(tint('#8a8f99', -0.15))
const BUMP = material(tint('#8a8f99', -0.25))
const LOINCLOTH = material('#5a3e22')
const TUSK = material('#ece6d2')
// The boulder is a warmer, browner stone than the troll's skin, so it stands out against its body.
const ROCK = material('#8c7f6c')
const ROCK_LIGHT = material('#b8ad9a')
const MOSS = material('#5aa84a')

export const draw = (canvas, pose) => {
  const b = pose.bob
  const shoulders = { back: [15, 24 + b], front: [32, 24 + b] }
  drawArm(canvas, shoulders.back, pose.back, BACK_SKIN)
  drawLegs(canvas, b)
  drawBody(canvas, b)
  if (pose.armsUp) drawArm(canvas, shoulders.front, pose.front, SKIN)
  drawHead(canvas, [30, 18 + b])
  if (pose.rock) drawBoulder(canvas, pose)
  if (!pose.armsUp) drawArm(canvas, shoulders.front, pose.front, SKIN)
}

/** Two short, thick legs with big flat feet. */
const drawLegs = (canvas, b) => {
  for (const [hip, foot] of [[[19, 36 + b], [18, 44]], [[29, 36 + b], [30, 44]]]) {
    canvas.line(hip, foot, 7, SKIN)
    canvas.rect(foot[0] - 4, 44, foot[0] + 4, 46, BUMP)
  }
}

/** The big round hunched body with stony lumps on it and a loincloth. */
const drawBody = (canvas, b) => {
  canvas.ellipse(24, 29 + b, 12, 10, SKIN)
  for (const [x, y] of [[17, 25], [27, 23], [22, 31], [31, 30], [14, 30]]) canvas.ellipse(x, y + b, 1.6, 1.3, BUMP, { edge: false })
  canvas.rect(14, 35 + b, 34, 37 + b, LOINCLOTH)
}

/** A small head sunk between the shoulders: a heavy brow, yellow eyes and two tusks. */
const drawHead = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 6.5, 5.5, SKIN)
  canvas.rect(x - 4, y - 2, x + 5, y - 1, BUMP, { edge: false })
  canvas.dots([[x, y], [x + 3, y]], '#facc15')
  for (const tx of [x - 1, x + 3]) canvas.polygon([[tx, y + 5], [tx + 0.5, y + 2], [tx + 2, y + 5]], TUSK, { edge: false })
}

/** A thick arm from the shoulder to a big fist, bent a little at the elbow. */
const drawArm = (canvas, shoulder, fist, skin) => {
  const elbow = bend(shoulder, fist, [0, 1])
  canvas.line(shoulder, elbow, 6, skin)
  canvas.line(elbow, fist, 5.5, skin)
  canvas.ellipse(fist[0], fist[1], 3, 3, skin)
}

/** The rough boulder with a pale top and a patch of moss, and speed streaks behind it while it flies. */
const drawBoulder = (canvas, pose) => {
  const [x, y] = pose.rock
  const r = pose.rockSize ?? 5
  if (pose.streak) for (const dy of [-2, 0, 2]) canvas.dots([[x - r - 3, y + dy], [x - r - 5, y + dy]], '#d9d9d9')
  canvas.polygon([[x - r, y + 1], [x - r * 0.6, y - r], [x + r * 0.5, y - r], [x + r, y - 1], [x + r * 0.7, y + r], [x - r * 0.5, y + r]], ROCK)
  canvas.ellipse(x - r * 0.3, y - r * 0.45, r * 0.4, r * 0.25, ROCK_LIGHT, { edge: false })
  canvas.ellipse(x - r * 0.3, y + r * 0.6, r * 0.4, r * 0.2, MOSS, { edge: false })
}
