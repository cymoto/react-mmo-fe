/**
 * Dr Warmachine, a quest villain: a small armored steam train with a big
 * turret cannon on top (the colours of public/art/enemies/dr_warmachine.svg).
 * The doctor peers out of the cab window in brass goggles. Under the boiler's
 * front sits the nozzle of its flamethrower, with a little pilot flame.
 *
 * - idle: smoke puffs drift up from the stack, the pilot flame flickers and
 *   the wheels' connecting rod turns, as if the engine is ticking over.
 * - attack: the turret cannon fires: the muzzle glows, blasts, kicks the
 *   barrel back, and leaves a cloud of smoke. (Its flamethrower's jet of fire
 *   is the fight card's 'flame-jet' effect, scripts/sprites/effects/flame-jet.mjs.)
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { material, tint } from '../frame.mjs'

export const id = 'dr_warmachine'

/**
 * Its own poses (a train isn't built like a person):
 * - bob: how far the body sinks on its springs (the wheels stay put),
 * - rod: which quarter turn the wheels' connecting rod is at (0 to 3),
 * - recoil: how far the cannon barrel is kicked back, in pixels,
 * - flash: the muzzle's fire: 0 none, 1 a glow, 2 the full blast, 3 the fading blast,
 * - smoke: puffs of smoke as [x, y, radius], drawn last,
 * - pilot: how big the flamethrower's pilot flame is (1 or 2).
 */
const IDLE = [
  { bob: 0, rod: 0, recoil: 0, flash: 0, pilot: 1, smoke: [[14, 3, 2]] },
  { bob: 0, rod: 1, recoil: 0, flash: 0, pilot: 2, smoke: [[13, 2, 2.5]] },
  { bob: 1, rod: 2, recoil: 0, flash: 0, pilot: 1, smoke: [[15, 2, 2], [11, 0, 2]] },
  { bob: 1, rod: 3, recoil: 0, flash: 0, pilot: 2, smoke: [[14, 1, 2.5]] },
]

const ATTACK = [
  // The muzzle glows: it's about to fire.
  { bob: 0, rod: 0, recoil: 0, flash: 1, pilot: 1, smoke: [] },
  // BOOM: the full blast, the barrel kicked back.
  { bob: 1, rod: 0, recoil: 3, flash: 2, pilot: 2, smoke: [] },
  // The blast fades into smoke.
  { bob: 1, rod: 0, recoil: 2, flash: 3, pilot: 1, smoke: [[45, 11, 2.5]] },
  // The barrel slides back out through the smoke.
  { bob: 0, rod: 0, recoil: 1, flash: 0, pilot: 2, smoke: [[44, 9, 3], [40, 6, 2]] },
]

export const rows = { idle: IDLE, attack: ATTACK }

const ARMOR = material('#5c6273')
// The turret is a darker, bluer steel than the boiler, so it stands out on top.
const TURRET = material('#4a5468')
const DARK_ARMOR = material('#3e4250')
const IRON = material('#2e323c')
const BRASS = material('#c9a03a')
const WHEEL = material('#8b1e2c')
const CAB = material('#6b2f2f')
const GLASS = material('#f5c26b')
const SKIN = material('#d9a47a')
const RIVET = '#e2c56a'
const SMOKE = material('#8b8f99')
const FIRE = '#f97316'
const HOT = '#fde68a'

export const draw = (canvas, pose) => {
  const b = pose.bob
  wheels(canvas, pose.rod)
  chassis(canvas, b)
  cab(canvas, b)
  smokestack(canvas, b)
  boiler(canvas, b)
  cowcatcher(canvas)
  nozzle(canvas, b, pose.pilot)
  turret(canvas, b, pose.recoil)
  muzzleFire(canvas, b, pose.recoil, pose.flash)
  for (const [x, y, r] of pose.smoke) canvas.ellipse(x, y + b, r, r, SMOKE, { edge: false })
}

/** Three big red wheels with dark hubs and brass spokes, and a brass rod joining them that turns with `rod`. */
const wheels = (canvas, rod) => {
  const centers = [11, 22, 33]
  for (const x of centers) {
    canvas.ellipse(x, 41, 5, 5, WHEEL)
    canvas.line([x - 3, 41], [x + 3, 41], 1, BRASS, { edge: false })
    canvas.line([x, 38], [x, 44], 1, BRASS, { edge: false })
    canvas.ellipse(x, 41, 1.5, 1.5, IRON, { edge: false })
  }
  // The rod sits a little off each hub, at the quarter turn `rod` names, so it seems to go round.
  const [dx, dy] = [[2, 0], [0, -2], [-2, 0], [0, 2]][rod]
  canvas.line([centers[0] + dx, 41 + dy], [centers[2] + dx, 41 + dy], 1.4, BRASS, { edge: false })
}

/** The heavy iron frame the wheels hang from. */
const chassis = (canvas, b) => {
  canvas.rect(3, 34 + b, 41, 36 + b, IRON)
}

/** The driver's cab at the back: maroon walls, a dark roof, and a glowing window with the doctor in goggles. */
const cab = (canvas, b) => {
  canvas.rect(2, 16 + b, 13, 34 + b, CAB)
  canvas.rect(1, 14 + b, 14, 16 + b, DARK_ARMOR)
  canvas.rect(5, 19 + b, 10, 24 + b, GLASS, { edge: false })
  // The doctor: a face with white hair sticking out and brass goggles.
  canvas.ellipse(8, 22 + b, 2, 2, SKIN, { edge: false })
  canvas.dots([[6, 20 + b], [10, 20 + b], [5, 21 + b]], '#f3f4f6')
  canvas.dots([[7, 21 + b], [9, 21 + b]], BRASS.light)
  for (const y of [27, 31]) canvas.dots([[4, y + b], [11, y + b]], RIVET)
}

/** A tall black smokestack behind the turret, flared at the top. */
const smokestack = (canvas, b) => {
  canvas.rect(12, 8 + b, 15, 22 + b, IRON)
  canvas.rect(11, 6 + b, 16, 8 + b, IRON)
  canvas.dots([[12, 6 + b], [15, 6 + b]], tint('#2e323c', 0.4))
}

/** The armored boiler: grey plates, brass bands, a row of rivets, and the furnace's glowing grille at the front. */
const boiler = (canvas, b) => {
  canvas.rect(13, 21 + b, 39, 34 + b, ARMOR)
  canvas.ellipse(39, 27.5 + b, 3, 6.5, DARK_ARMOR)
  for (const x of [20, 30]) canvas.rect(x, 21 + b, x + 1, 34 + b, BRASS, { edge: false })
  for (let x = 15; x <= 37; x += 3) canvas.dots([[x, 23 + b]], RIVET)
  // The furnace grille: dark bars with fire showing between them.
  canvas.rect(39, 25 + b, 41, 30 + b, material('#7c2d12'), { edge: false })
  for (const y of [26, 28, 30]) canvas.dots([[40, y + b], [41, y + b]], FIRE)
}

/** The wedge-shaped plough at the front, low to the ground. */
const cowcatcher = (canvas) => {
  canvas.polygon([[37, 36], [43, 36], [47, 46], [37, 46]], DARK_ARMOR)
  for (const x of [40, 43]) canvas.line([x, 37], [x + 1, 45], 1, IRON, { edge: false })
}

/** The flamethrower's nozzle sticking out of the boiler's front, with a flickering pilot flame. */
const nozzle = (canvas, b, pilot) => {
  canvas.rect(41, 32 + b, 45, 33 + b, BRASS)
  canvas.rect(45, 31 + b, 46, 34 + b, IRON)
  canvas.dots([[47, 32 + b]], FIRE)
  if (pilot > 1) canvas.dots([[47, 31 + b], [47, 33 + b]], HOT)
}

/**
 * The big domed turret on top: a brass ring it turns on, a heavy dome with a
 * brass band and a dark sight slit, and a long, thick cannon pointing forward,
 * slid back by `recoil`.
 */
const turret = (canvas, b, recoil) => {
  canvas.rect(16, 19 + b, 35, 22 + b, BRASS)
  canvas.line([30 - recoil, 14 + b], [42 - recoil, 12 + b], 5, IRON)
  canvas.rect(41 - recoil, 9 + b, 44 - recoil, 16 + b, BRASS)
  canvas.ellipse(25, 15 + b, 9, 6.5, TURRET)
  canvas.rect(17, 16 + b, 33, 17 + b, BRASS, { edge: false })
  canvas.rect(27, 12 + b, 31, 13 + b, IRON, { edge: false })
  canvas.dots([[19, 14 + b], [23, 11 + b], [27, 10 + b], [21, 18 + b], [29, 18 + b]], RIVET)
}

/** The fire at the cannon's mouth: a small glow, the full blast, or the blast fading. */
const muzzleFire = (canvas, b, recoil, flash) => {
  if (flash === 0) return
  const [x, y] = [46 - recoil, 12.5 + b]
  if (flash === 1) return canvas.ellipse(x, y, 1.5, 1.5, material(FIRE), { edge: false, flat: true })
  const size = flash === 2 ? 4 : 2.5
  canvas.ellipse(x + 1, y, size, size * 0.9, material(FIRE), { edge: false, flat: true })
  canvas.ellipse(x + 1, y, size * 0.5, size * 0.45, material(HOT), { edge: false, flat: true })
}
