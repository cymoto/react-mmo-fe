/**
 * The default captain (boarding battles): the naval officer who captains a ship of yours with
 * no hero assigned (n: "give him a sword and pistol like the pirate captain but give like
 * white/blue naval officer uniform"). A clean-shaven man in a blue officer's coat with gold
 * buttons and gold epaulettes, a white cross-belt, white breeches, white gloves and black boots,
 * and a black bicorne hat worn side to side with a white cockade. A straight officer's sword in
 * the front hand and a flintlock pistol in the back hand.
 * His attack shows both, the way he fights: the pistol comes up and fires (a flash), then the
 * sword swings up and slashes down. It's the Pirate Captain's sheet (pirate-captain.mjs) in a
 * navy uniform, with the same poses.
 *
 * He fights on the player's side, but like the Pirate Captain he's one whole sheet, so his file
 * sits with the enemies' and is drawn facing right here, then mirrored to face left like theirs
 * (the board flips him back to face the way he's going, see src/sprites/unitSprites.ts).
 * Like every enemy file: `id`, `rows` (idle, attack, and here a walk) and `draw(canvas, pose, row)`.
 */
import { heroBodyDrawer } from '../body.mjs'
import { POSES, material, unit } from '../frame.mjs'
import { look } from '../armor/parts/layers.mjs'
import { drawSuit } from '../armor/parts/outfits.mjs'

export const id = 'navy_captain'

const body = heroBodyDrawer('male', 'pale')

/** The coat: navy blue with gold trim. */
const COAT = look('#1f3f8a', '#e2b848')
const WHITE = material('#eef2f7')
const BOOTS = material('#1d1a1a')
const HAT = material('#16161c')
const GOLD = material('#e2b848')
const STEEL = material('#dfe6ef')
const GRIP = material('#6b4a2a')
const FLASH = material('#ffd75e')

/** Where the pistol hand rests at the hip, pointing down. */
const PISTOL_AT_HIP = { back: [19, 32], pistolAim: [0.2, 1] }

/**
 * His poses, the same as the Pirate Captain's: the heroes' idle poses with the pistol held at
 * the hip, then his attack: the pistol raised and aimed, the shot (a flash), the sword raised
 * high, and the slash down. Each pose has the usual fields (see POSES in frame.mjs), plus
 * `pistolAim` (which way the pistol points from the back hand) and `shot`.
 */
const IDLE = POSES.idle.map((pose) => ({ ...pose, ...PISTOL_AT_HIP }))

const ATTACK = [
  { ...POSES.idle[0], back: [33, 23], pistolAim: [1, 0] },
  { ...POSES.idle[0], back: [33, 23], pistolAim: [1, -0.1], shot: 'flash' },
  { ...POSES.swing[1], ...PISTOL_AT_HIP },
  { ...POSES.swing[2], ...PISTOL_AT_HIP },
]

/**
 * His walk: the heroes' walk with the pistol at the hip. Enemies don't walk on their sheet, but
 * he's on the player's side, and the board plays a walk row while the player moves him.
 * (layout.json lists it under enemyExtraRows, like the dragon's breath.)
 */
const WALK = POSES.walk.map((pose) => ({ ...pose, ...PISTOL_AT_HIP }))

export const rows = { idle: IDLE, attack: ATTACK, walk: WALK }

export const draw = (canvas, pose) => {
  body(canvas, pose)
  drawSuit(canvas, pose, COAT, {
    // The coat leaves the face bare: the bicorne goes on instead of a hood.
    headCover: false,
    openHead: bicorne,
    chestDetails: buttonsAndCrossBelt,
    legs: WHITE,
    boots: BOOTS,
    gloves: WHITE,
    // Gold epaulettes on the shoulders.
    pads: GOLD,
  })
  drawPistol(canvas, pose)
  drawSword(canvas, pose)
}

/** A black bicorne hat worn side to side: a wide half-moon, with a gold edge and a white cockade at the front. */
const bicorne = (canvas, [hx, hy]) => {
  canvas.polygon([[hx - 12, hy - 5], [hx - 7, hy - 9], [hx - 2, hy - 13], [hx + 2, hy - 13], [hx + 7, hy - 9], [hx + 12, hy - 5], [hx + 6, hy - 6], [hx - 6, hy - 6]], HAT)
  canvas.rect(hx - 8, hy - 6, hx + 8, hy - 5, GOLD, { edge: false })
  // The cockade: a white rosette with a gold centre.
  canvas.ellipse(hx + 4, hy - 9, 2, 2, WHITE, { edge: false })
  canvas.dots([[hx + 4, hy - 9]], GOLD.base)
}

/** Gold buttons down the coat front, a white cross-belt from shoulder to hip, and a white waist belt with a gold buckle. */
const buttonsAndCrossBelt = (canvas, pose) => {
  const b = pose.bob
  canvas.line([19, 22 + b], [28, 32 + b], 2, WHITE)
  canvas.dots([[22, 24 + b], [22, 27 + b], [25, 24 + b], [25, 27 + b]], GOLD.light)
  canvas.rect(18, 32 + b, 29, 34 + b, WHITE)
  canvas.rect(25, 32 + b, 27, 34 + b, GOLD)
}

/** The flintlock pistol in the back hand: a curved wooden grip and a short steel barrel, with a flash when it fires. */
const drawPistol = (canvas, pose) => {
  const hand = pose.back
  const [dx, dy] = unit(pose.pistolAim)
  const muzzle = [hand[0] + dx * 7, hand[1] + dy * 7]
  canvas.line([hand[0] - dy * 2, hand[1] + dx * 2], hand, 2.5, GRIP)
  canvas.line(hand, muzzle, 2, STEEL)
  if (pose.shot === 'flash') canvas.ellipse(muzzle[0] + dx * 3, muzzle[1] + dy * 3, 3, 2.5, FLASH, { edge: false })
}

/** The officer's sword in the front hand: a gold guard and a long straight steel blade, pointing the way the pose aims. */
const drawSword = (canvas, pose) => {
  const hand = pose.front
  const [dx, dy] = unit(pose.aim)
  const guard = [hand[0] + dx * 2, hand[1] + dy * 2]
  const tip = [hand[0] + dx * 16, hand[1] + dy * 16]
  canvas.line([hand[0] - dx * 3, hand[1] - dy * 3], guard, 2.5, GOLD)
  canvas.line(guard, tip, 2.5, STEEL)
  // The cross guard, across the blade.
  canvas.line([guard[0] - dy * 3, guard[1] + dx * 3], [guard[0] + dy * 3, guard[1] - dx * 3], 1.5, GOLD)
}
