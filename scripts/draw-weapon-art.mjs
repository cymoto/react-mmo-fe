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
 * Tiers (n's tier art plan): every weapon but the wooden club is drawn once per
 * gear tier. Only its tips and edges take the tier's colour, and on gem tiers
 * small gems are set into its metal (see weapon-art/tier-parts.mjs). Copper keeps
 * the plain file name (gear/dagger.svg); the other tiers go in gear/tiers/, like
 * gear/tiers/dagger@sapphire.svg (names from scripts/tier-art/tierPalette.mjs).
 * Enemy weapons have no tiers.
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
import { tierLook } from './weapon-art/tier-parts.mjs'
import { TIER_IDS, tierFolder, tieredName } from './tier-art/tierPalette.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'gear')
const ENEMY_OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'enemy-weapons')
const WIDTH = 72
const HEIGHT = 84

/** Every weapon the armory sells, by gear id (the id is the picture's file name). */
const WEAPONS = { ...HAND_WEAPONS, ...RANGED_WEAPONS, ...LIGHT_WEAPONS }

/**
 * Items whose id has this word come only in Copper, so they get no tier files.
 * Keep it the same as COPPER_ONLY_WORD in src/config/gearTiers.ts.
 */
const COPPER_ONLY_WORD = 'club'

/** Draws one weapon in a tier's look (enemy weapons get no look), then the dark outline around it. */
const drawWeapon = (draw, look) => {
  const canvas = new Canvas(WIDTH, HEIGHT)
  draw(canvas, look)
  canvas.outline()
  return canvas.toSvg()
}

/** The tiers a weapon is drawn in: just Copper for clubs, all 19 for the rest. */
const tiersOf = (id) => {
  return id.includes(COPPER_ONLY_WORD) ? ['copper'] : TIER_IDS
}

/** Writes one weapon's picture in one tier, to gear/<id>.svg (Copper) or gear/tiers/<id>@<tier>.svg. */
const writeTieredWeapon = (id, draw, tier) => {
  const folder = join(OUT_DIR, tierFolder(tier))
  mkdirSync(folder, { recursive: true })
  writeFileSync(join(folder, `${tieredName(id, tier)}.svg`), drawWeapon(draw, tierLook(tier)))
}

let pictures = 0
for (const [id, draw] of Object.entries(WEAPONS)) {
  for (const tier of tiersOf(id)) {
    writeTieredWeapon(id, draw, tier)
    pictures++
  }
}
mkdirSync(ENEMY_OUT_DIR, { recursive: true })
for (const [id, draw] of Object.entries(ENEMY_WEAPONS)) writeFileSync(join(ENEMY_OUT_DIR, `${id}.svg`), drawWeapon(draw))
console.log('Drew', Object.keys(WEAPONS).length, 'weapons in', pictures, 'tier pictures, and', Object.keys(ENEMY_WEAPONS).length, 'enemy weapons, at', `${WIDTH} x ${HEIGHT}.`)
