/**
 * A giant spider seen from the side: a big hairy brown body with an orange
 * mark on its back, eight jointed legs, a cluster of glowing red eyes and two
 * fangs dripping green poison. In idle its legs shuffle and its body bobs.
 * Its attack: it rears back with its front legs up and fangs open, rears up
 * higher, lunges forward and bites (a green spray of poison), then settles.
 *
 * A spider isn't shaped like a person, so this file has its own poses.
 * Drawn facing right; the sheet is mirrored so it faces left.
 */
import { bend, material, tint } from '../frame.mjs'

export const id = 'giant_spider'

// Colours from the still picture (public/art/enemies/giant_spider.svg).
const BODY = material('#6b5545')
const NEAR_LEG = material('#5e4a3c')
const FAR_LEG = material('#3f332b')
const KNEE_BAND = material('#a08a74')
const HAIR = tint('#6b5545', 0.35)
const MARK = material('#c2410c')
const FANG = material('#7f1d1d')
const FACE = material('#2a211c')
const EYE_GLOW = '#f87171'
const EYE_CORE = '#fecaca'
const POISON = '#84cc16'
const POISON_LIGHT = '#d9f99d'

/** Where each leg joins the body (from the front pair to the back pair), before the pose moves it. */
const HIPS = [[32, 36], [30, 37], [28, 37], [26, 36]]
/** Where each near leg bends (its knee), high above the body: the front pairs lean forward, the back pairs back. */
const KNEES = [[42, 25], [37, 21], [20, 17], [10, 20]]
/** Where each near foot stands, and each far foot (a little behind and higher, since it's further away). */
const NEAR_FEET = [[46, 45], [41, 45], [15, 45], [4, 45]]
const FAR_FEET = [[43, 44], [37, 44], [21, 44], [11, 44]]

/**
 * A spider pose:
 * - x, bob: how far the whole body is moved forward and down,
 * - shuffle: how far each foot is nudged left or right (so the legs seem to shift),
 * - reach: where the two front feet are when they're lifted off the ground, or null,
 * - fangs: 0 for shut up to 1 for wide open, venom: true for the bite's poison spray.
 */
const spider = ({ x = 0, bob = 0, shuffle = [0, 0, 0, 0], reach = null, fangs = 0.2, venom = false }) => {
  return { x, bob, shuffle, reach, fangs, venom }
}

/** Two curved fangs that swing apart as they open, each with a drop of green poison at its tip. */
const fangs = (canvas, [x, y], open) => {
  const spread = Math.round(open * 3)
  for (const [dx, tip] of [[0, [x + 1 - spread, y + 5]], [3, [x + 4 + spread, y + 5]]]) {
    canvas.polygon([[x + dx - 1, y], [x + dx + 2, y], [tip[0] + 0.5, tip[1]], [tip[0] - 0.5, tip[1] - 1]], FANG)
    canvas.dots([[tip[0], tip[1] + 1]], POISON)
  }
  canvas.dots([[x + 1 - spread, y + 7]], POISON)
}

const IDLE = [
  spider({ shuffle: [0, 0, 0, 0] }),
  spider({ shuffle: [1, 0, -1, 0], fangs: 0.3 }),
  spider({ bob: 1, shuffle: [0, 1, 0, -1] }),
  spider({ bob: 1, shuffle: [-1, 0, 1, 0], fangs: 0.3 }),
]

const BITE = [
  spider({ x: -2, bob: -1, reach: [[41, 24], [38, 27]], fangs: 0.6 }),
  spider({ x: -3, bob: -3, reach: [[40, 16], [37, 20]], fangs: 1 }),
  spider({ x: 3, bob: 1, reach: [[46, 34], [44, 38]], fangs: 0, venom: true }),
  spider({ x: 1, bob: 1, fangs: 0.3 }),
]

export const rows = { idle: IDLE, attack: BITE }

export const draw = (canvas, pose) => {
  const move = ([px, py]) => [px + pose.x, py + pose.bob]
  // The legs first (the far ones a shade darker), then the body over their roots,
  // so the legs arch up around the body like a real spider's and never hide its face.
  HIPS.forEach((hip, i) => leg(canvas, move([hip[0] - 1, hip[1] - 1]), move([KNEES[i][0] + (i < 2 ? -3 : 3), KNEES[i][1] + 2]), footFor(pose, FAR_FEET, i, 1), FAR_LEG))
  HIPS.forEach((hip, i) => leg(canvas, move(hip), move(KNEES[i]), footFor(pose, NEAR_FEET, i, 0), NEAR_LEG))
  abdomen(canvas, move([15, 30]))
  head(canvas, move([31, 34]))
  eyes(canvas, move([31, 34]))
  fangs(canvas, move([36, 37]), pose.fangs)
  if (pose.venom) venomSpray(canvas, move([40, 39]))
}

/** Where leg `i`'s foot is: lifted to `reach` for a raised front leg, otherwise on the ground, nudged by shuffle. */
const footFor = (pose, feet, i, farSide) => {
  if (i === 0 && pose.reach) return [pose.reach[farSide][0] - farSide * 2, pose.reach[farSide][1] - farSide]
  if (i === 1 && pose.reach) return [pose.reach[1][0] - farSide * 3, pose.reach[1][1] + 3 - farSide]
  const [fx, fy] = feet[i]
  return [fx + pose.shuffle[i] + Math.round(pose.x / 2), fy]
}

/**
 * One leg: up from the hip to a high knee, then down to the foot, with a
 * few bristles sticking off it. A front leg lifted off the ground bends
 * forward and down instead (see liftedKnee).
 */
const leg = (canvas, hip, standingKnee, foot, mat) => {
  const knee = foot[1] < hip[1] ? liftedKnee(hip, foot) : standingKnee
  canvas.line(hip, knee, 2.5, mat)
  canvas.line(knee, foot, 1.6, mat)
  canvas.ellipse(knee[0], knee[1], 1.5, 1.5, mat === FAR_LEG ? mat : KNEE_BAND, { edge: false })
  for (const [from, to] of [[hip, knee], [knee, foot]]) {
    for (const t of [0.3, 0.65]) {
      const at = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
      canvas.dots([[Math.round(at[0]) + (to[0] > from[0] ? -1 : 1), Math.round(at[1]) - 1]], HAIR)
    }
  }
}

/** Where a lifted front leg bends: forward and down from halfway between the hip and the raised foot. */
const liftedKnee = (hip, foot) => {
  const middle = bend(hip, foot, [0, 0])
  return [middle[0] + 3, middle[1] + 3]
}

/** The big round back half (the abdomen): hairy tufts around its top and an orange arrow mark. */
const abdomen = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 10.5, 7.5, BODY)
  for (const [dx, dy] of [[-9, -5], [-5, -8], [0, -9], [5, -8], [9, -5], [-11, 0], [-10, 4]]) canvas.dots([[x + dx, y + dy - 1], [x + dx + 1, y + dy - 1]], HAIR)
  canvas.polygon([[x - 5, y - 4], [x + 1, y - 6], [x + 6, y - 3], [x + 1, y - 3]], MARK, { edge: false })
  canvas.polygon([[x - 3, y], [x + 1, y - 2], [x + 4, y + 1], [x + 1, y + 1]], MARK, { edge: false })
  canvas.dots([[x - 6, y - 6]], tint(BODY.base, 0.5))
}

/** The front half: a round, hairy head. */
const head = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 7, 5, BODY)
  for (const [dx, dy] of [[-3, -5], [0, -6], [3, -5]]) canvas.dots([[x + dx, y + dy - 1]], HAIR)
}

/** A cluster of glowing red eyes on the front of the head: two big ones with a bright middle, and four small ones. */
const eyes = (canvas, [x, y]) => {
  canvas.rect(x + 1, y - 5, x + 6, y - 1, FACE, { edge: false })
  for (const [dx, dy, big] of [[2, -3, true], [4, -2, true], [1, -5, false], [5, -4, false], [3, -5, false], [6, -2, false]]) {
    canvas.dots([[x + dx, y + dy]], big ? EYE_CORE : EYE_GLOW)
    if (big) canvas.dots([[x + dx + 1, y + dy]], EYE_GLOW)
  }
}

/** A green spray of poison flying off the fangs as they bite. */
const venomSpray = (canvas, [x, y]) => {
  for (const [dx, dy] of [[3, -2], [5, 0], [4, 2], [6, -3], [2, 4], [6, 3]]) canvas.dots([[x + dx, y + dy]], POISON)
  canvas.dots([[x + 4, y], [x + 5, y - 2]], POISON_LIGHT)
}
