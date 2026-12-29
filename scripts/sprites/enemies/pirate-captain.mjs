/**
 * The Pirate Captain (boarding battles): a tanned, black-bearded man in a long navy
 * coat with gold trim and a red sash, a black tricorn hat with a gold band, a cutlass
 * in the front hand and a flintlock pistol in the back hand (n: "a pistol and a sword").
 * Its attack shows both, the way it fights: the pistol comes up and fires (a flash),
 * then the cutlass swings up and slashes down.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left). It's built from the same
 * parts as the heroes (the hero body and a coat cut like a suit of armor), so it stands
 * like a person; its still picture is public/art/enemies/pirate_captain.svg (scripts/enemy-art/pirates.mjs).
 */
import { heroBodyDrawer } from '../body.mjs'
import { POSES, material, unit } from '../frame.mjs'
import { look } from '../armor/parts/layers.mjs'
import { belt, drawSuit } from '../armor/parts/outfits.mjs'

export const id = 'pirate_captain'

const body = heroBodyDrawer('male', 'tan')

/** The coat: navy with gold trim. The same colours as its still picture. */
const COAT = look('#1f2f5a', '#e2b848')
const SASH = material('#a3242f')
const TROUSERS = material('#2a2a30')
const BOOTS = material('#2b1d14')
const HAT = material('#1b1b22')
const GOLD = material('#e2b848')
const BEARD = material('#22180f')
const STEEL = material('#d8dee8')
const GRIP = material('#6b4a2a')
const FLASH = material('#ffd75e')

/** Where the pistol hand rests at the hip, pointing down. */
const PISTOL_AT_HIP = { back: [19, 32], pistolAim: [0.2, 1] }

/**
 * Its poses: the heroes' idle poses with the pistol held at the hip, then its attack:
 * the pistol raised and aimed (the cutlass held low), the shot (a flash), the cutlass
 * raised high, and the slash down. Each pose has the usual fields (see POSES in frame.mjs),
 * plus `pistolAim` (which way the pistol points from the back hand) and `shot`.
 */
const IDLE = POSES.idle.map((pose) => ({ ...pose, ...PISTOL_AT_HIP }))

const ATTACK = [
  { ...POSES.idle[0], back: [33, 23], pistolAim: [1, 0] },
  { ...POSES.idle[0], back: [33, 23], pistolAim: [1, -0.1], shot: 'flash' },
  { ...POSES.swing[1], ...PISTOL_AT_HIP },
  { ...POSES.swing[2], ...PISTOL_AT_HIP },
]

export const rows = { idle: IDLE, attack: ATTACK }

export const draw = (canvas, pose) => {
  body(canvas, pose)
  drawSuit(canvas, pose, COAT, {
    // The coat leaves the face bare: the hat and beard go on instead of a hood.
    headCover: false,
    openHead: hatAndBeard,
    chestDetails: buttonsAndSash,
    legs: TROUSERS,
    boots: BOOTS,
    gloves: material('#d9a577'),
  })
  drawPistol(canvas, pose)
  drawCutlass(canvas, pose)
}

/** A black beard round the jaw, and a black tricorn hat with a gold band, its brim turned up. */
const hatAndBeard = (canvas, [hx, hy]) => {
  canvas.polygon([[hx + 1, hy + 4], [hx + 8, hy + 4], [hx + 7, hy + 8], [hx + 2, hy + 8]], BEARD, { edge: false })
  canvas.dots([[hx + 5, hy + 3], [hx + 6, hy + 3], [hx + 7, hy + 3]], BEARD.base)
  canvas.polygon([[hx - 13, hy - 9], [hx - 9, hy - 4], [hx + 9, hy - 4], [hx + 13, hy - 9], [hx + 6, hy - 7], [hx + 3, hy - 14], [hx - 3, hy - 14], [hx - 6, hy - 7]], HAT)
  canvas.rect(hx - 9, hy - 7, hx + 9, hy - 6, GOLD, { edge: false })
  // A gold edge along the turned-up corners of the brim.
  canvas.dots([[hx - 12, hy - 8], [hx + 12, hy - 8], [hx - 11, hy - 7], [hx + 11, hy - 7]], GOLD.base)
}

/** Gold buttons down the coat front, and a red sash for a belt. */
const buttonsAndSash = (canvas, pose) => {
  const b = pose.bob
  canvas.dots([[23, 24 + b], [23, 27 + b], [23, 30 + b]], GOLD.light)
  belt(canvas, b, SASH, GOLD)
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

/** The cutlass in the front hand: a brass basket guard and a curved steel blade, pointing the way the pose aims. */
const drawCutlass = (canvas, pose) => {
  const hand = pose.front
  const [dx, dy] = unit(pose.aim)
  const guard = [hand[0] + dx * 2, hand[1] + dy * 2]
  const middle = [hand[0] + dx * 9 - dy, hand[1] + dy * 9 + dx]
  const tip = [hand[0] + dx * 15, hand[1] + dy * 15]
  canvas.line([hand[0] - dx * 3, hand[1] - dy * 3], guard, 2.5, GRIP)
  canvas.line(guard, middle, 3, STEEL)
  canvas.line(middle, tip, 2.5, STEEL)
  canvas.ellipse(guard[0], guard[1], 2, 2, GOLD, { edge: false })
}
