/**
 * A skeleton rifleman in a black tricorn hat with a musket and bayonet (the
 * colours of public/art/enemies/skeleton_rifleman.svg and public/art/gear/musket.svg).
 * Its attack: raise the musket, aim it level, fire with a muzzle flash (and
 * a little kick back), then a puff of smoke. Its feet never move, because a
 * rifleman can't walk and shoot in the same turn.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { material, tint } from '../frame.mjs'
import { boneHand, drawSkeleton } from './parts/undead-bones.mjs'

export const id = 'skeleton_rifleman'

const STANCE = [[28, 45], [19, 45]]

/** Puts the back hand on the stock (the trigger) and the front hand under the barrel. */
const withHandsOnGun = (pose) => {
  return { ...pose, back: pointAlong(pose.gun, 4), front: pointAlong(pose.gun, 11) }
}

/** The pixel `distance` along the musket from its butt. */
export const pointAlong = ({ butt, aim }, distance) => {
  return [butt[0] + aim[0] * distance, butt[1] + aim[1] * distance]
}

/**
 * Its own poses. Besides the usual fields (see POSES in frame.mjs), each has
 * - gun: where the butt of the musket is and which way it points,
 * - shot: 'flash' in the frame it fires, 'smoke' just after, or nothing.
 * The hands are worked out from the gun (see withHandsOnGun), so they always hold it.
 */
const IDLE = [0, 0, 1, 1].map((bob) => withHandsOnGun({ bob, feet: STANCE, gun: { butt: [30, 42 + bob], aim: [0.12, -1] } }))

const ATTACK = [
  // Raising the musket to the shoulder.
  withHandsOnGun({ bob: 0, feet: STANCE, gun: { butt: [22, 28], aim: [0.8, -0.6] } }),
  // Aimed level, steady.
  withHandsOnGun({ bob: 0, feet: STANCE, gun: { butt: [21, 25], aim: [1, 0] } }),
  // Bang: the flash, and the musket kicks back a pixel.
  withHandsOnGun({ bob: 0, feet: STANCE, gun: { butt: [20, 25], aim: [1, 0] }, shot: 'flash' }),
  // Smoke, with the barrel tipped up a little from the kick.
  withHandsOnGun({ bob: 0, feet: STANCE, gun: { butt: [20, 25], aim: [0.97, -0.25] }, shot: 'smoke' }),
]

export const rows = { idle: IDLE, attack: ATTACK }

// How far along the musket each part is, in pixels from the butt.
const STOCK_END = 8
const LOCK_AT = 6
export const MUZZLE_AT = 18
const BAYONET_END = 22

const STOCK = material('#9a6034')
const BARREL = material('#6a7286')
const GOLD = material('#e2b848')
const BAYONET = material('#d9dde6')
const FELT = material('#2a2a3a')

export const draw = (canvas, pose) => {
  drawSkeleton(canvas, pose, {
    onHead: (c, j) => drawTricorn(c, j.head),
    inFront: (c) => {
      drawMusket(canvas, pose.gun)
      boneHand(c, pose.front)
      boneHand(c, pose.back)
      if (pose.shot === 'flash') drawMuzzleFlash(c, pointAlong(pose.gun, MUZZLE_AT + 2))
      if (pose.shot === 'smoke') drawSmoke(c, pointAlong(pose.gun, MUZZLE_AT + 2))
    },
  })
}

/** Wooden stock, steel barrel with two gold bands, the flintlock, and the bayonet past the muzzle. */
export const drawMusket = (canvas, gun) => {
  const at = (d) => pointAlong(gun, d)
  canvas.line(at(0), at(STOCK_END), 3.5, STOCK)
  canvas.line(at(STOCK_END - 3), at(MUZZLE_AT), 2, BARREL)
  for (const d of [11, 16]) canvas.ellipse(...at(d), 1.2, 1.2, GOLD, { edge: false })
  canvas.ellipse(...at(LOCK_AT), 1.3, 1.3, BAYONET, { edge: false })
  canvas.line(at(MUZZLE_AT), at(BAYONET_END), 1, BAYONET, { edge: false })
}

/** A black three-cornered hat, as in the still picture: a wide peaked brim over a low crown, with gold trim. */
const drawTricorn = (canvas, [hx, hy]) => {
  canvas.rect(hx - 6, hy - 9, hx + 6, hy - 5, FELT)
  canvas.polygon([[hx - 12, hy - 4], [hx, hy - 12], [hx + 12, hy - 4], [hx + 8, hy - 3], [hx, hy - 6], [hx - 8, hy - 3]], FELT)
  canvas.rect(hx - 9, hy - 4, hx + 9, hy - 4, GOLD, { edge: false })
  canvas.dots([[hx - 3, hy - 9], [hx - 2, hy - 10]], tint(FELT.base, 0.4))
}

/** The shot: a bright burst at the muzzle, white in the middle, with spikes of fire. */
export const drawMuzzleFlash = (canvas, [x, y]) => {
  canvas.ellipse(x + 1, y, 3.5, 2.5, material('#f59e0b'), { edge: false, flat: true })
  canvas.ellipse(x + 1, y, 2, 1.3, material('#fde68a'), { edge: false, flat: true })
  canvas.dots([[x + 5, y], [x + 3, y - 3], [x + 3, y + 3], [x + 1, y]], '#fef3c7')
  canvas.dots([[x + 4, y - 4], [x + 4, y + 4], [x + 6, y - 1], [x + 6, y + 1]], '#f59e0b')
}

/** Gun smoke: three grey puffs drifting up and away from the muzzle. */
export const drawSmoke = (canvas, [x, y]) => {
  const smoke = material('#9ca3af')
  canvas.ellipse(x + 1, y - 2, 2.5, 2, smoke, { edge: false })
  canvas.ellipse(x + 4, y - 5, 2, 1.8, smoke, { edge: false })
  canvas.ellipse(x + 2, y - 8, 1.5, 1.5, tintMat(smoke), { edge: false })
}

/** A lighter grey for the farthest puff, which has thinned out. */
const tintMat = (mat) => {
  return material(tint(mat.base, 0.3))
}
