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
function facingLeft(draw) {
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
function drWarmachine(canvas) {
  const armor = material('#5c6273')
  const darkArmor = material('#3e4250')
  const iron = material('#2e323c')
  const brass = material('#c9a03a')
  const turretSteel = material('#4a5468')
  const rivet = '#e2c56a'
  const fire = '#f97316'
  // Wheels and the rod joining them.
  for (const x of [8, 17, 26]) {
    canvas.ellipse(x, 31, 4, 4, material('#8b1e2c'))
    canvas.ellipse(x, 31, 1.2, 1.2, iron, { edge: false })
  }
  canvas.line([8, 32], [26, 32], 1.2, brass, { edge: false })
  canvas.rect(2, 26, 31, 27, iron)
  // The cab, with the doctor in goggles at the window.
  canvas.rect(1, 12, 10, 26, material('#6b2f2f'))
  canvas.rect(0, 10, 11, 12, darkArmor)
  canvas.rect(4, 14, 7, 18, material('#f5c26b'), { edge: false })
  canvas.ellipse(5.5, 16.5, 1.5, 1.5, material('#d9a47a'), { edge: false })
  canvas.dots([[4, 15], [6, 15]], brass.light)
  canvas.dots([[3, 14], [8, 14]], '#f3f4f6')
  // The smokestack, with a puff of smoke.
  canvas.rect(9, 5, 11, 16, iron)
  canvas.rect(8, 4, 12, 5, iron)
  canvas.ellipse(10, 1.5, 2, 1.5, material('#8b8f99'), { edge: false })
  // The boiler, its furnace grille, the plough and the flamethrower's nozzle.
  canvas.rect(10, 16, 29, 26, armor)
  canvas.ellipse(29, 21, 2, 5, darkArmor)
  for (const x of [15, 22]) canvas.rect(x, 16, x, 26, brass, { edge: false })
  for (let x = 12; x <= 28; x += 3) canvas.dots([[x, 18]], rivet)
  canvas.rect(30, 19, 31, 23, material('#7c2d12'), { edge: false })
  canvas.dots([[30, 20], [31, 22]], fire)
  canvas.polygon([[28, 28], [32, 28], [35, 35], [28, 35]], darkArmor)
  canvas.rect(31, 24, 33, 25, brass)
  canvas.dots([[34, 24]], fire)
  // The big domed turret and its long cannon.
  canvas.rect(12, 14, 27, 16, brass)
  canvas.line([23, 10], [32, 8], 4, iron)
  canvas.rect(32, 6, 34, 11, brass)
  canvas.ellipse(19, 10, 7, 5, turretSteel)
  canvas.rect(13, 11, 25, 11, brass, { edge: false })
  canvas.rect(21, 8, 24, 8, iron, { edge: false })
  canvas.dots([[15, 9], [19, 6], [17, 13], [22, 13]], rivet)
}

/** Dr Warmachine's picture, by enemy kind. */
export const WARMACHINE_PICTURES = {
  dr_warmachine: facingLeft(drWarmachine),
}
