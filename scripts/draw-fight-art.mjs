/**
 * Draws the things troops defend in a garrison fight (see src/battle/board/structures.ts),
 * at 36 x 36 pixels like the enemy pictures, into public/art/structures/<kind>.svg:
 * - cart: the convoy's covered cart, which the troops guard in an ambush,
 * - door: one of the two doors in a village's gate, which raiders break down.
 * Run it with:  node scripts/draw-fight-art.mjs
 *
 * (The wall and the gateway under the doors are grid tiles: see the rampart
 * and gate tiles in scripts/draw-gear-art.mjs.)
 *
 * It uses the shaded-shape canvas the other pictures use (see scripts/pixel-canvas.mjs).
 * To change a picture, change its shapes or colours here and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas, material, tint } from './pixel-canvas.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'structures')
const SIZE = 36

const WOOD = material('#9a6034')
const DARK_WOOD = material('#6a4024')
const IRON = material('#5a6070')
const CLOTH = material('#e8dcc0')
const GOLD = material('#e2b848')
const STONE = material('#8a8f99')
const SHINE = '#ffffff'

/** The convoy's cart, side on: a wooden bed under a cloth cover, two big wheels, crates peeking out, and the shaft in front. */
const cart = (canvas) => {
  // The shaft a horse would be hitched to, sticking out on the left.
  canvas.line([1, 24], [7, 22], 1.6, DARK_WOOD, { edge: false })
  // The cloth cover, arched over hoops.
  canvas.ellipse(18, 15, 14, 10, CLOTH)
  canvas.rect(4, 15, 32, 20, CLOTH)
  for (const x of [11, 18, 25]) canvas.rect(x, 6, x, 20, tint(CLOTH.base, -0.18), { edge: false })
  canvas.dots([[10, 8], [11, 7]], SHINE)
  // A crate and a sack showing at the open back.
  canvas.rect(27, 15, 31, 19, WOOD)
  canvas.ellipse(29, 14, 2, 1.5, material('#c8b080'))
  // The wooden bed.
  canvas.rect(3, 20, 33, 25, WOOD)
  for (const x of [9, 17, 25]) canvas.rect(x, 20, x, 25, WOOD.shade, { edge: false })
  // Two big wheels with gold hubs and spokes.
  for (const x of [10, 26]) {
    canvas.ellipse(x, 28, 5, 5, DARK_WOOD)
    canvas.ellipse(x, 28, 3, 3, material(tint(DARK_WOOD.base, 0.25)), { edge: false })
    canvas.line([x - 3, 28], [x + 3, 28], 1, DARK_WOOD, { edge: false })
    canvas.line([x, 25], [x, 31], 1, DARK_WOOD, { edge: false })
    canvas.ellipse(x, 28, 1.2, 1.2, GOLD, { edge: false })
  }
}

/** A gate door, seen from the front: thick planks with two iron bands and studs, a ring to pull it, in a stone arch. */
const door = (canvas) => {
  // The stone arch round it.
  canvas.rect(3, 6, 32, 35, STONE)
  canvas.ellipse(18, 8, 15, 7, STONE)
  // The planks.
  canvas.rect(7, 9, 28, 35, WOOD)
  canvas.ellipse(18, 10, 11, 5, WOOD)
  for (const x of [12, 17, 22]) canvas.rect(x, 7, x, 35, WOOD.shade, { edge: false })
  // Two iron bands with studs.
  for (const y of [14, 27]) {
    canvas.rect(7, y, 28, y + 1, IRON, { edge: false })
    for (const x of [9, 14, 19, 24]) canvas.dots([[x, y]], tint(IRON.base, 0.4))
  }
  // A ring to pull it open.
  canvas.ellipse(23, 21, 1.6, 1.6, IRON)
  canvas.dots([[23, 21]], tint(WOOD.base, -0.2))
}

const PICTURES = { cart, door }

/** Draws one picture, then the dark outline around it. */
const drawPicture = (draw) => {
  const canvas = new Canvas(SIZE, SIZE)
  draw(canvas)
  canvas.outline()
  return canvas.toSvg()
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [kind, draw] of Object.entries(PICTURES)) writeFileSync(join(OUT_DIR, `${kind}.svg`), drawPicture(draw))
console.log('Drew', Object.keys(PICTURES).length, 'fight structures at', `${SIZE} x ${SIZE}.`)
