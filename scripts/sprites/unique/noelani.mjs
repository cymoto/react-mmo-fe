/**
 * Noelani's own sprite sheet (unique/noelani.png): a unique hero (src/config/uniqueHeroes.ts) is
 * drawn whole on one sheet, with no layers stacked on top, because her outfit and pistols are her
 * own and never change. It's the same size and rows as a hero sheet (192 x 288: idle, walk, swing,
 * shoot-bow, shoot-gun, cast) and faces right like the heroes.
 *
 * Her look (n): an anime girl with long blue hair, a sleeveless red crop top, baggy white pants,
 * and two pistols, one in each hand.
 * - She stands in the hero poses (scripts/sprites/frame.mjs), so she lines up with everyone else.
 * - Her shots play the shoot-gun row with BOTH arms out (TWIN_SHOT below): she brings both pistols
 *   up, aims, then the front pistol fires (frame 3) and the back one (frame 4), each kicking up.
 *   Her shoot-bow row is the same, since she never holds a bow.
 * - Everywhere else she holds a pistol in each hand, pointing the way the pose's `aim` points.
 * - Her face is the heroes' woman's face (no eyes, n found them weird that small). Her hair is her
 *   own (n): blue, spiky on top and falling in gentle waves down her back (parts/noelaniHair.mjs).
 *
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself: export `id`, `draw`,
 * and `poses` for any row whose poses aren't the heroes' own.
 */
import { Canvas, FRAME, bend, joints, unit } from '../frame.mjs'
import { heroHeadDrawer } from '../body.mjs'
import { noelaniHairDrawer } from './parts/noelaniHair.mjs'
import { BELT, DARK_STEEL, GOLD, GRIP, PANTS, SHOES, SKIN, STEEL, TOP } from './parts/noelaniLook.mjs'

export const id = 'noelani'

/** Feet planted apart, ready to shoot (the same as the heroes' shooting stance). */
const STANCE = [[28, 45], [19, 45]]

/**
 * Her twin-pistol shot, both arms out at shoulder height. `backAim` is where the back pistol points
 * (the same as `aim` when left out); `fire` says which pistol fires in that frame.
 */
const TWIN_SHOT = [
  { bob: 0, front: [32, 28], back: [31, 26], feet: STANCE, aim: [1, 0.4] },
  { bob: 0, front: [37, 26], back: [36, 21], feet: STANCE, aim: [1, 0] },
  { bob: 0, front: [36, 25], back: [36, 21], feet: STANCE, aim: [1, -0.35], backAim: [1, 0], fire: 'front' },
  { bob: 0, front: [37, 26], back: [35, 20], feet: STANCE, aim: [1, 0], backAim: [1, -0.35], fire: 'back' },
]

/** Standing and walking, she holds both pistols low and pointing forward, ready (the hero poses point a sword straight down). */
const LOW_READY = [0.8, 0.6]

/** Where a pistol points in this pose: its own aim when shooting, swinging or casting, else low and forward. */
const aimOf = (pose, row, isBack) => {
  if (row === 'idle' || row === 'walk') return LOW_READY
  return isBack ? pose.backAim ?? pose.aim : pose.aim
}

/** The rows whose poses aren't the heroes' own: both shooting rows are her twin-pistol shot. */
export const poses = { 'shoot-gun': TWIN_SHOT, 'shoot-bow': TWIN_SHOT }

const drawHead = heroHeadDrawer('female', SKIN)
const drawHair = noelaniHairDrawer()

/**
 * One frame of her, back to front: back leg, back arm and pistol, body, front leg, head, hair,
 * then the front arm and pistol (before the head when it's raised behind it for a swing).
 */
export const draw = (canvas, pose, row) => {
  const j = joints(pose)
  drawLeg(canvas, j.backHip, pose.feet[1], true)
  drawArm(canvas, j.backShoulder, pose.back, true)
  drawPistol(canvas, pose.back, aimOf(pose, row, true), pose.fire === 'back', true)
  drawBody(canvas, pose.bob)
  drawLeg(canvas, j.frontHip, pose.feet[0], false)
  if (pose.raised) drawFrontArm(canvas, j, pose, row)
  drawHead(canvas, j.head)
  drawHairOver(canvas, pose)
  if (!pose.raised) drawFrontArm(canvas, j, pose, row)
}

/**
 * Her hair, laid over the frame. It's drawn on a canvas of its own first, because the hair styles
 * cut the face back out of the hair (wiping pixels), which would wipe her face too on this canvas.
 */
const drawHairOver = (canvas, pose) => {
  const hair = new Canvas(FRAME, FRAME)
  drawHair(hair, pose)
  hair.pixels.forEach((line, y) => line.forEach((color, x) => color && canvas.set(x, y, color)))
}

/** The front arm with its pistol. */
const drawFrontArm = (canvas, j, pose, row) => {
  drawArm(canvas, j.frontShoulder, pose.front, false)
  drawPistol(canvas, pose.front, aimOf(pose, row, false), pose.fire === 'front', false)
}

/** A colour a little darker, for the arm and leg further from us. */
const darker = (mat) => {
  return { ...mat, base: mat.shade, light: mat.base }
}

/**
 * Her body: bare shoulders and midriff, the red crop top across the chest, and a belt with a gold
 * buckle where the baggy pants start.
 */
const drawBody = (canvas, b) => {
  canvas.rect(19, 23 + b, 28, 31 + b, SKIN)
  canvas.rect(19, 24 + b, 28, 28 + b, TOP)
  canvas.rect(19, 32 + b, 28, 36 + b, PANTS)
  canvas.rect(19, 32 + b, 28, 32 + b, BELT, { edge: false })
  canvas.dots([[26, 32 + b], [27, 32 + b]], GOLD.base)
}

/** A bare arm (sleeveless top) from the shoulder to the hand, nearly straight. */
const drawArm = (canvas, shoulder, hand, isBack) => {
  const skin = isBack ? darker(SKIN) : SKIN
  const elbow = bend(shoulder, hand, [-0.5, 1])
  canvas.line(shoulder, elbow, 3.5, skin)
  canvas.line(elbow, hand, 3, skin)
  canvas.ellipse(hand[0], hand[1], 2, 2, skin, { edge: false })
}

/** A baggy white trouser leg: wide all the way down, gathered into a cuff at the ankle, then a dark shoe. */
const drawLeg = (canvas, hip, foot, isBack) => {
  const pants = isBack ? darker(PANTS) : PANTS
  const knee = bend(hip, foot, [1, 0])
  canvas.line(hip, knee, 6.5, pants)
  canvas.line(knee, [foot[0], foot[1] - 4], 7, pants)
  // The cuff: the pants gathered in tight just above the shoe.
  canvas.rect(foot[0] - 2, foot[1] - 3, foot[0] + 2, foot[1] - 2, darker(PANTS), { edge: false })
  canvas.rect(foot[0] - 2, foot[1] - 1, foot[0] + 3, foot[1], isBack ? darker(SHOES) : SHOES)
}

/**
 * A small flintlock pistol in the hand, its barrel pointing along `aim`: a steel barrel, a gold
 * lock where the hand holds it, and a dark wooden grip below. When `firing`, a flash at the muzzle
 * (and the pose tilts the barrel up: the kick).
 */
const drawPistol = (canvas, hand, aim, firing, isBack) => {
  const d = unit(aim)
  // "Below the barrel" is a quarter turn round from the way it points.
  const down = [-d[1], d[0]]
  const along = (t, s = 0) => [hand[0] + d[0] * t + down[0] * s, hand[1] + d[1] * t + down[1] * s]
  canvas.line(along(0.5, 1), along(-1.5, 3.5), 2.2, GRIP)
  canvas.line(along(-1.5, -0.5), along(7.5, -0.5), 2.4, isBack ? DARK_STEEL : STEEL)
  canvas.dots([along(0, -1).map(Math.round)], GOLD.base)
  if (firing) drawMuzzleFlash(canvas, along(9.5, -0.5))
}

/** A small burst of fire at the muzzle: a yellow middle and orange points. */
const drawMuzzleFlash = (canvas, [x, y]) => {
  const cx = Math.round(x)
  const cy = Math.round(y)
  canvas.dots([[cx, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]], '#fff3a0')
  canvas.dots([[cx + 2, cy], [cx - 1, cy - 1], [cx - 1, cy + 1], [cx + 1, cy - 2], [cx + 1, cy + 2]], '#f59e0b')
}
