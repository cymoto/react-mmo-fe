/**
 * Noelani's own standing sprite sheet (unique/noelani.png), used everywhere outside battle (in
 * battle she rides a brown horse: ./noelani-mounted.mjs). A unique hero (src/config/uniqueHeroes.ts) is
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
 * Her arms, body, pistols and hair are drawn by parts/noelaniParts.mjs, shared with her mounted sheet.
 *
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself: export `id`, `draw`,
 * and `poses` for any row whose poses aren't the heroes' own.
 */
import { bend, joints } from '../frame.mjs'
import { heroHeadDrawer } from '../body.mjs'
import { darker, drawArm, drawBody, drawHairOver, drawPistol } from './parts/noelaniParts.mjs'
import { PANTS, SHOES, SKIN } from './parts/noelaniLook.mjs'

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

/** The front arm with its pistol. */
const drawFrontArm = (canvas, j, pose, row) => {
  drawArm(canvas, j.frontShoulder, pose.front, false)
  drawPistol(canvas, pose.front, aimOf(pose, row, false), pose.fire === 'front', false)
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
