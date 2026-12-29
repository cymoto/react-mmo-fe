/**
 * Dr Warmachine: a quest villain with a picture of its own (see BOSS_PICTURES
 * in src/config/enemies.ts), drawn facing right and then flipped.
 */
import { Canvas, material } from '../pixel-canvas.mjs'
import { SIZE } from './shared.mjs'

/**
 * Draws a picture facing right, then flips it so it faces left, toward the
 * party. Handy for machines, whose shapes are easier to lay out front-right.
 */
const facingLeft = (draw) => {
  return (canvas) => {
    const right = new Canvas(SIZE, SIZE)
    draw(right)
    right.pixels.forEach((row, y) => row.forEach((color, x) => color && canvas.set(SIZE - 1 - x, y, color)))
  }
}

/**
 * Dr Warmachine: a small armored steam train (the colours of its sprite sheet,
 * scripts/sprites/enemies/dr-warmachine.mjs). Three red wheels with a brass
 * rod, a maroon cab with the goggled doctor in its window, a black smokestack,
 * a grey riveted boiler with a glowing furnace grille, a plough at the front
 * with the flamethrower's nozzle above it, and on top a big domed turret with
 * a long cannon.
 */
const drWarmachine = (canvas) => {
  // Drawn back to front, so each part covers the one before it.
  warmachineWheels(canvas)
  warmachineCab(canvas)
  warmachineSmokestack(canvas)
  warmachineBoiler(canvas)
  warmachineTurret(canvas)
}

/** The train's colours. `material` gives a colour its light, base and shade (see pixel-canvas.mjs). */
const ARMOR = material('#5c6273')
const DARK_ARMOR = material('#3e4250')
const IRON = material('#2e323c')
const BRASS = material('#c9a03a')
const TURRET_STEEL = material('#4a5468')
const RIVET = '#e2c56a'
const FIRE = '#f97316'

/** Three red wheels, the brass rod joining them, and the iron frame above. */
const warmachineWheels = (canvas) => {
  for (const x of [8, 17, 26]) {
    canvas.ellipse(x, 31, 4, 4, material('#8b1e2c'))
    canvas.ellipse(x, 31, 1.2, 1.2, IRON, { edge: false })
  }
  canvas.line([8, 32], [26, 32], 1.2, BRASS, { edge: false })
  canvas.rect(2, 26, 31, 27, IRON)
}

/** The cab, with the doctor in goggles at the window. */
const warmachineCab = (canvas) => {
  canvas.rect(1, 12, 10, 26, material('#6b2f2f'))
  canvas.rect(0, 10, 11, 12, DARK_ARMOR)
  canvas.rect(4, 14, 7, 18, material('#f5c26b'), { edge: false })
  canvas.ellipse(5.5, 16.5, 1.5, 1.5, material('#d9a47a'), { edge: false })
  canvas.dots([[4, 15], [6, 15]], BRASS.light)
  canvas.dots([[3, 14], [8, 14]], '#f3f4f6')
}

/** The smokestack, with a puff of smoke. */
const warmachineSmokestack = (canvas) => {
  canvas.rect(9, 5, 11, 16, IRON)
  canvas.rect(8, 4, 12, 5, IRON)
  canvas.ellipse(10, 1.5, 2, 1.5, material('#8b8f99'), { edge: false })
}

/** The riveted boiler, its glowing furnace grille, the plough and the flamethrower's nozzle. */
const warmachineBoiler = (canvas) => {
  canvas.rect(10, 16, 29, 26, ARMOR)
  canvas.ellipse(29, 21, 2, 5, DARK_ARMOR)
  for (const x of [15, 22]) canvas.rect(x, 16, x, 26, BRASS, { edge: false })
  for (let x = 12; x <= 28; x += 3) canvas.dots([[x, 18]], RIVET)
  canvas.rect(30, 19, 31, 23, material('#7c2d12'), { edge: false })
  canvas.dots([[30, 20], [31, 22]], FIRE)
  canvas.polygon([[28, 28], [32, 28], [35, 35], [28, 35]], DARK_ARMOR)
  canvas.rect(31, 24, 33, 25, BRASS)
  canvas.dots([[34, 24]], FIRE)
}

/** The big domed turret on top and its long cannon. */
const warmachineTurret = (canvas) => {
  canvas.rect(12, 14, 27, 16, BRASS)
  canvas.line([23, 10], [32, 8], 4, IRON)
  canvas.rect(32, 6, 34, 11, BRASS)
  canvas.ellipse(19, 10, 7, 5, TURRET_STEEL)
  canvas.rect(13, 11, 25, 11, BRASS, { edge: false })
  canvas.rect(21, 8, 24, 8, IRON, { edge: false })
  canvas.dots([[15, 9], [19, 6], [17, 13], [22, 13]], RIVET)
}

/** Dr Warmachine's picture, by enemy kind. */
export const WARMACHINE_PICTURES = {
  dr_warmachine: facingLeft(drWarmachine),
}
