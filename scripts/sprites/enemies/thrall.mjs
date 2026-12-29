/**
 * A thrall: a fresh corpse the Lich of Ehramast drags out of the ground.
 * Rotting grey-green skin, a torn brown shirt with ribs showing through,
 * ragged trousers, dull yellow eyes and a slack open mouth. It stands
 * hunched forward with both arms reaching out, the way zombies shamble.
 * Its attack: it lifts both clawed hands high, then rakes them down in front.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { bend, material, tintMat } from '../frame.mjs'

export const id = 'thrall'

/**
 * Its own poses (it's hunched, so it doesn't use the hero poses):
 * - bob: how far it sags this frame, lurch: how far its head and chest tip forward,
 * - front / back: where its front and back hands are,
 * - feet: [front foot, back foot], one dragging behind,
 * - claw: true on the frame its hands rake down (a few scratch marks in front).
 */
const IDLE = [
  { bob: 0, lurch: 0, front: [37, 26], back: [34, 28], feet: [[27, 45], [19, 45]] },
  { bob: 1, lurch: 1, front: [38, 27], back: [35, 29], feet: [[28, 45], [19, 45]] },
  { bob: 1, lurch: 1, front: [37, 28], back: [34, 29], feet: [[27, 45], [20, 45]] },
  { bob: 0, lurch: 0, front: [36, 27], back: [33, 28], feet: [[26, 45], [20, 45]] },
]

const ATTACK = [
  { bob: 0, lurch: -1, front: [33, 13], back: [30, 15], feet: [[27, 45], [19, 45]] },
  { bob: 0, lurch: 0, front: [36, 11], back: [33, 13], feet: [[28, 45], [19, 45]] },
  { bob: 1, lurch: 2, front: [41, 26], back: [38, 28], feet: [[30, 45], [19, 45]], claw: true },
  { bob: 1, lurch: 1, front: [39, 31], back: [36, 32], feet: [[29, 45], [19, 45]] },
]

export const rows = { idle: IDLE, attack: ATTACK }

const SKIN = material('#7f9a6e')
const DARK_SKIN = tintMat(SKIN, -0.2)
const SHIRT = material('#6b5a45')
const DARK_SHIRT = tintMat(SHIRT, -0.2)
const TROUSERS = material('#4a4238')
const RIB = material('#cfc8b0')
const HAIR = material('#3a3a30')
const EYE = '#e8d36a'
const MOUTH = '#2a1a1a'
const SCRATCH = '#e5e7eb'

export const draw = (canvas, pose) => {
  const j = thrallJoints(pose)
  drawLeg(canvas, j.backHip, pose.feet[1], tintMat(TROUSERS, -0.15))
  drawArm(canvas, j.backShoulder, pose.back, DARK_SKIN, DARK_SHIRT)
  drawTorso(canvas, j)
  drawLeg(canvas, j.frontHip, pose.feet[0], TROUSERS)
  drawHead(canvas, j.head)
  drawArm(canvas, j.frontShoulder, pose.front, SKIN, SHIRT)
  if (pose.claw) drawScratches(canvas, pose.front)
}

/** Where its head, shoulders and hips are: the top half tipped forward (by `lurch`) like a hunched corpse. */
const thrallJoints = (pose) => {
  const b = pose.bob
  const lean = 2 + pose.lurch
  return {
    head: [26 + lean, 15 + b],
    frontShoulder: [28 + lean, 25 + b],
    backShoulder: [22 + lean, 25 + b],
    frontHip: [25, 35 + b],
    backHip: [21, 35 + b],
  }
}

/** The body: a torn shirt slanting forward, with a rip that shows its ribs, and ragged ends at the hem. */
const drawTorso = (canvas, j) => {
  const [sx, sy] = j.backShoulder
  const [hx, hy] = j.backHip
  canvas.polygon([[sx - 2, sy - 1], [sx + 9, sy - 1], [hx + 8, hy + 1], [hx - 2, hy + 1]], SHIRT)
  // Ragged hem: a few torn strips hanging below the shirt.
  for (const dx of [0, 3, 7]) canvas.rect(hx - 1 + dx, hy + 1, hx + dx, hy + 3 - (dx % 2), DARK_SHIRT, { edge: false })
  // The rip, with grey-green skin and two pale ribs inside it.
  canvas.ellipse(sx + 5, sy + 5, 2.6, 3, DARK_SKIN, { edge: false })
  for (const dy of [4, 6]) canvas.rect(sx + 3, sy + dy, sx + 7, sy + dy, RIB, { edge: false })
}

/** A sagging head: grey-green skin, thin dark hair, a dull yellow eye and a slack open mouth. */
const drawHead = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 8, 7.5, SKIN)
  canvas.polygon([[x - 8, y - 1], [x - 6, y - 7], [x + 1, y - 8], [x + 6, y - 5], [x + 2, y - 4], [x - 4, y - 3], [x - 6, y + 2]], HAIR)
  // A dark sunken patch round the eye, and the eye in it.
  canvas.ellipse(x + 4, y, 2, 1.8, DARK_SKIN, { edge: false })
  canvas.dots([[x + 4, y]], EYE)
  // The open mouth, hanging down.
  canvas.rect(x + 3, y + 4, x + 6, y + 5, { base: MOUTH, light: MOUTH, shade: MOUTH, edge: MOUTH }, { edge: false })
}

/** An arm reaching out: a torn sleeve to the elbow, then bare rotting skin and a clawed hand. */
const drawArm = (canvas, shoulder, hand, skin, sleeve) => {
  const elbow = bend(shoulder, hand, [0, 1])
  canvas.line(shoulder, elbow, 4, sleeve)
  canvas.line(elbow, hand, 3, skin)
  const [hx, hy] = hand
  canvas.ellipse(hx, hy, 2, 2, skin, { edge: false })
  // Three crooked fingers.
  canvas.dots([[hx + 2, hy - 1], [hx + 2, hy + 1], [hx + 1, hy + 2]], skin.shade)
}

/** A stiff leg in ragged trousers, with a bare grey-green foot. */
const drawLeg = (canvas, hip, foot, trousers) => {
  const knee = bend(hip, foot, [1, 0])
  canvas.line(hip, knee, 4.5, trousers)
  canvas.line(knee, [foot[0], foot[1] - 3], 4, trousers)
  canvas.rect(foot[0] - 2, foot[1] - 2, foot[0] + 3, foot[1], DARK_SKIN)
}

/** The rake landing: three short white scratch marks just past its hand. */
const drawScratches = (canvas, [hx, hy]) => {
  for (const dy of [-3, 0, 3]) {
    for (let step = 0; step < 4; step++) canvas.set(hx + 3 + step, hy + dy + step, SCRATCH)
  }
}
