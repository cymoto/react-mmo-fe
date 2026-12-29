/**
 * A golem gunner: a rock golem with a leather bandolier and a big musket with
 * a bayonet, sized for its huge fists (the colours of public/art/enemies/golem_gunner.svg
 * and public/art/gear/musket.svg). The body comes from parts/rock-golem.mjs.
 *
 * Idle: slow, heavy breathing with the musket held upright, its cracks and
 * eyes flaring as it breathes in.
 * Attack: it heaves the musket up to its shoulder, aims it level, fires with
 * a muzzle flash and a kick back, then a puff of smoke. Its feet never move,
 * because a gunner can't walk and shoot in the same turn.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { material, tint } from '../frame.mjs'
import { drawGolem } from './parts/rock-golem.mjs'

export const id = 'golem_gunner'

/** Puts the back fist on the stock (the trigger) and the front fist under the barrel. */
const withFistsOnGun = (pose) => {
  return { ...pose, back: pointAlong(pose.gun, 4), front: pointAlong(pose.gun, 12) }
}

/** The pixel `distance` along the musket from its butt. */
const pointAlong = ({ butt, aim }, distance) => {
  const length = Math.hypot(aim[0], aim[1]) || 1
  return [butt[0] + (aim[0] / length) * distance, butt[1] + (aim[1] / length) * distance]
}

/**
 * Its poses (see parts/rock-golem.mjs), plus
 * - gun: where the musket's butt is and which way it points,
 * - shot: 'flash' in the frame it fires, 'smoke' just after, or nothing.
 * The fists are worked out from the gun (see withFistsOnGun), so they always hold it.
 */
const IDLE = [
  withFistsOnGun({ bob: 0, gun: { butt: [34, 40], aim: [0.15, -1] }, glow: 'bright' }),
  withFistsOnGun({ bob: 0, gun: { butt: [34, 40], aim: [0.15, -1] }, glow: 'bright' }),
  withFistsOnGun({ bob: 1, gun: { butt: [34, 41], aim: [0.15, -1] } }),
  withFistsOnGun({ bob: 1, gun: { butt: [34, 41], aim: [0.15, -1] } }),
]

const SHOOT = [
  // Heaving the musket up to its shoulder.
  withFistsOnGun({ bob: 0, gun: { butt: [27, 27], aim: [0.8, -0.6] } }),
  // Aimed level, steady.
  withFistsOnGun({ bob: 1, gun: { butt: [26, 23], aim: [1, 0] }, glow: 'bright' }),
  // Bang: the flash, and the musket kicks back a pixel.
  withFistsOnGun({ bob: 1, gun: { butt: [25, 23], aim: [1, 0] }, shot: 'flash', glow: 'bright' }),
  // Smoke, with the barrel tipped up a little from the kick.
  withFistsOnGun({ bob: 1, gun: { butt: [25, 23], aim: [0.97, -0.25] }, shot: 'smoke' }),
]

export const rows = { idle: IDLE, attack: SHOOT }

// How far along the musket each part is, in pixels from the butt (a bit longer than a skeleton's).
const STOCK_END = 9
const LOCK_AT = 7
const MUZZLE_AT = 19
const BAYONET_END = 23

const STOCK = material('#9a6034')
const BARREL = material('#6a7286')
const GOLD = material('#e2b848')
const BAYONET = material('#d9dde6')
const STRAP = material('#4a3a2a')
const POUCH = material('#7a4a2c')

export const draw = (canvas, pose) => {
  drawGolem(canvas, pose, {
    onBody: (c, j) => drawBandolier(c, j.chest),
    inFront: (c) => {
      drawMusket(c, pose.gun)
      if (pose.shot === 'flash') drawMuzzleFlash(c, pointAlong(pose.gun, MUZZLE_AT + 1))
      if (pose.shot === 'smoke') drawSmoke(c, pointAlong(pose.gun, MUZZLE_AT + 1))
    },
  })
}

/** A thin leather strap across the chest with three little powder pouches hanging off it. */
const drawBandolier = (canvas, [cx, cy]) => {
  canvas.line([cx + 9, cy - 7], [cx - 9, cy + 8], 1.2, STRAP, { edge: false })
  for (const t of [0.3, 0.55, 0.8]) {
    const [x, y] = [Math.round(cx + 9 - 18 * t), Math.round(cy - 7 + 15 * t)]
    canvas.rect(x - 1, y, x + 1, y + 2, POUCH)
    canvas.dots([[x, y]], GOLD.base)
  }
}

/** Wooden stock, steel barrel with two gold bands, the flintlock, and the bayonet past the muzzle. */
const drawMusket = (canvas, gun) => {
  const at = (d) => pointAlong(gun, d)
  canvas.line(at(0), at(STOCK_END), 4, STOCK)
  canvas.line(at(STOCK_END - 3), at(MUZZLE_AT), 2.5, BARREL)
  for (const d of [12, 17]) canvas.ellipse(...at(d), 1.3, 1.3, GOLD, { edge: false })
  canvas.ellipse(...at(LOCK_AT), 1.4, 1.4, BAYONET, { edge: false })
  canvas.line(at(MUZZLE_AT), at(BAYONET_END), 1, BAYONET, { edge: false })
}

/** The shot: a bright burst at the muzzle, white in the middle, with spikes of fire. */
const drawMuzzleFlash = (canvas, [x, y]) => {
  canvas.ellipse(x + 1, y, 3.5, 2.5, material('#f59e0b'), { edge: false, flat: true })
  canvas.ellipse(x + 1, y, 2, 1.3, material('#fde68a'), { edge: false, flat: true })
  canvas.dots([[x + 4, y - 3], [x + 4, y + 3], [x + 2, y]], '#fef3c7')
}

/** Gun smoke: three grey puffs drifting up and away from the muzzle. */
const drawSmoke = (canvas, [x, y]) => {
  const smoke = material('#9ca3af')
  canvas.ellipse(x + 1, y - 2, 2.5, 2, smoke, { edge: false })
  canvas.ellipse(x + 3, y - 5, 2, 1.8, smoke, { edge: false })
  canvas.ellipse(x + 2, y - 8, 1.5, 1.5, material(tint(smoke.base, 0.3)), { edge: false })
}
