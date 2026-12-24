/**
 * Draws the weapon pictures (public/art/gear/<weapon id>.svg), and the
 * enemies' own weapons (public/art/enemy-weapons/<id>.svg), in the same
 * anime pixel style and size as the armor: 72 x 84 pixels, shaded part by
 * part with light from the top left, with shines, gems and sparkles.
 * Run it with:  node scripts/draw-weapon-art.mjs
 * (Armor is drawn by scripts/draw-armor-art.mjs; spells and grid tiles by
 * scripts/draw-gear-art.mjs. The canvas they share is scripts/pixel-canvas.mjs.)
 * *
 * Each group of weapons is drawn in its own file in scripts/weapon-art/:
 * hand-weapons.mjs, ranged-weapons.mjs, light-weapons.mjs and
 * enemy-weapons.mjs. The colours and drawing helpers they share (like the
 * "frame", a ruler laid along a slanted weapon) are in tools.mjs.
 *
 * To change a picture, change its shapes or colours in its file and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas } from './pixel-canvas.mjs'
import { ENEMY_WEAPONS } from './weapon-art/enemy-weapons.mjs'
import { HAND_WEAPONS } from './weapon-art/hand-weapons.mjs'
import { LIGHT_WEAPONS } from './weapon-art/light-weapons.mjs'
import { RANGED_WEAPONS } from './weapon-art/ranged-weapons.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'gear')
const ENEMY_OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'enemy-weapons')
const WIDTH = 72
const HEIGHT = 84

/** Every weapon the armory sells, by gear id (the id is the picture's file name). */
const WEAPONS = { ...HAND_WEAPONS, ...RANGED_WEAPONS, ...LIGHT_WEAPONS }

/** Draws one weapon, then the dark outline around it. */
function drawWeapon(draw) {
  const canvas = new Canvas(WIDTH, HEIGHT)
  draw(canvas)
  canvas.outline()
  return canvas.toSvg()
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [id, draw] of Object.entries(WEAPONS)) writeFileSync(join(OUT_DIR, `${id}.svg`), drawWeapon(draw))
mkdirSync(ENEMY_OUT_DIR, { recursive: true })
for (const [id, draw] of Object.entries(ENEMY_WEAPONS)) writeFileSync(join(ENEMY_OUT_DIR, `${id}.svg`), drawWeapon(draw))
console.log('Drew', Object.keys(WEAPONS).length, 'weapons and', Object.keys(ENEMY_WEAPONS).length, 'enemy weapons at', `${WIDTH} x ${HEIGHT}.`)
