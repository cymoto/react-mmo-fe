/**
 * The rock golem body that golem.mjs, golem-guardian.mjs and golem-gunner.mjs
 * share: chunky grey-brown boulders for a body, short thick legs, huge stone
 * fists, a small square head sunk between the shoulders, mossy patches, and
 * orange cracks and eyes glowing from inside (the colours of
 * public/art/enemies/golem.svg). Drawn facing right, like every enemy sheet.
 *
 * This file sits in the parts/ sub-folder on purpose: scripts/draw-sprite-sheets.mjs
 * only loads the .mjs files directly inside enemies/, so a helper here isn't
 * mistaken for an enemy.
 *
 * A golem pose (each golem file makes its own lists of these):
 * - bob: how far the body sinks (a slow, heavy breath, or bracing for a blow),
 * - lean: how far the whole body (not the feet) shifts right, toward the heroes,
 * - front / back: where the near fist and the far fist are,
 * - glow: 'bright' to make the cracks and eyes flare (breathing in, or hitting).
 */
import { bend, material, tint } from '../../frame.mjs'

export const ROCK = material('#8f8574')
export const DARK_ROCK = material('#62584b')
export const FAR_ROCK = material(tint('#8f8574', -0.2))
export const MOSS = material('#5f8a3a')
const GLOW = '#fbbf24'
const BRIGHT_GLOW = '#fef08a'

/**
 * Draws one golem. `extras` can add the golem's own parts at three moments:
 * - behind(canvas, j): before anything (a weapon held behind the back),
 * - onBody(canvas, j): over the chest, under the head and front arm (a bandolier),
 * - onHead(canvas, j): over the head (a helm),
 * - inFront(canvas, j): last, over the front arm (a weapon in the front fist).
 * `j` holds the joints worked out from the pose (shoulders, head), so extras line up.
 */
export const drawGolem = (canvas, pose, extras = {}) => {
  const j = golemJoints(pose)
  extras.behind?.(canvas, j)
  drawArm(canvas, j.backShoulder, pose.back, FAR_ROCK)
  drawLegs(canvas, pose)
  drawChest(canvas, j, pose)
  extras.onBody?.(canvas, j)
  drawHead(canvas, j.head, pose)
  extras.onHead?.(canvas, j)
  drawArm(canvas, j.frontShoulder, pose.front, ROCK)
  extras.inFront?.(canvas, j)
}

/** Where the shoulders, the middle of the chest and the head are for this pose. */
export const golemJoints = ({ bob = 0, lean = 0 }) => {
  return {
    backShoulder: [14 + lean, 21 + bob],
    frontShoulder: [33 + lean, 21 + bob],
    chest: [23 + lean, 27 + bob],
    head: [26 + lean, 12 + bob],
  }
}

/** Two short, thick stone legs planted wide, with flat slab feet. They never move. */
const drawLegs = (canvas, { bob = 0, lean = 0 }) => {
  for (const [hipX, footX, mat] of [[18, 16, FAR_ROCK], [29, 31, ROCK]]) {
    canvas.line([hipX + lean / 2, 35 + bob], [footX, 42], 7, mat)
    canvas.rect(footX - 4, 42, footX + 4, 46, DARK_ROCK)
  }
}

/** The big boulder chest, its shaded lower half, a shoulder boulder each side, moss and glowing cracks. */
const drawChest = (canvas, j, pose) => {
  const [cx, cy] = j.chest
  canvas.polygon([[cx - 12, cy - 8], [cx + 11, cy - 8], [cx + 14, cy + 1], [cx + 9, cy + 10], [cx - 9, cy + 10], [cx - 14, cy + 1]], ROCK)
  canvas.polygon([[cx + 1, cy + 2], [cx + 14, cy + 1], [cx + 9, cy + 10], [cx + 1, cy + 10]], DARK_ROCK, { edge: false })
  canvas.ellipse(...j.backShoulder, 5, 4.5, FAR_ROCK)
  canvas.ellipse(...j.frontShoulder, 5.5, 5, ROCK)
  canvas.ellipse(cx - 6, cy - 7, 4, 1.8, MOSS, { edge: false })
  canvas.ellipse(j.frontShoulder[0] + 1, j.frontShoulder[1] - 4, 3, 1.5, MOSS, { edge: false })
  const glow = glowColor(pose)
  canvas.dots([[cx - 3, cy - 4], [cx - 2, cy - 3], [cx - 2, cy - 2], [cx - 1, cy - 1], [cx, cy]], glow)
  canvas.dots([[cx + 5, cy + 4], [cx + 6, cy + 5], [cx + 5, cy + 6]], glow)
}

/** A small square head with a heavy brow, two glowing eyes, a dark mouth slit and a tuft of moss. */
const drawHead = (canvas, [hx, hy], pose) => {
  canvas.rect(hx - 5, hy - 5, hx + 5, hy + 4, ROCK)
  canvas.rect(hx - 5, hy - 5, hx + 5, hy - 3, DARK_ROCK, { edge: false })
  const glow = glowColor(pose)
  for (const x of [hx - 2, hx + 3]) canvas.dots([[x, hy - 1], [x - 1, hy - 1]], glow)
  canvas.rect(hx - 1, hy + 2, hx + 3, hy + 2, DARK_ROCK.shade, { edge: false })
  canvas.dots([[hx - 4, hy - 6], [hx - 3, hy - 6], [hx - 2, hy - 6]], MOSS.base)
}

/** A thick stone arm from the shoulder to a big round fist, bent a little at the elbow. */
const drawArm = (canvas, shoulder, fist, mat) => {
  const elbow = bend(shoulder, fist, [0, 2])
  canvas.line(shoulder, elbow, 6, mat)
  canvas.line(elbow, fist, 5.5, mat)
  drawFist(canvas, fist, mat)
}

/** A big blocky fist with knuckle lines. */
export const drawFist = (canvas, fist, mat = ROCK) => {
  const [x, y] = fist.map(Math.round)
  canvas.ellipse(x, y, 4, 3.5, mat)
  canvas.dots([[x - 1, y - 1], [x + 1, y - 1]], mat.shade)
}

/** The colour of the cracks and eyes in this pose: they flare bright when breathing in or striking. */
const glowColor = (pose) => {
  return pose.glow === 'bright' ? BRIGHT_GLOW : GLOW
}

/** Dust and chips of stone flying up where a heavy blow lands at [x, y]. */
export const drawDust = (canvas, [x, y]) => {
  const dust = material('#a8977a')
  canvas.ellipse(x - 4, y, 3.5, 2, dust, { edge: false })
  canvas.ellipse(x + 4, y + 1, 3, 2, dust, { edge: false })
  canvas.dots([[x - 7, y - 4], [x - 2, y - 6], [x + 3, y - 5], [x + 6, y - 3]], '#d6c8a8')
}
