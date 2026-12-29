/**
 * Draws the enemy pictures (public/art/enemies/<kind>.svg) at 36 x 36 pixels,
 * three times the old 12 x 12 figures, so each kind of enemy looks different.
 * Run it with:  node scripts/draw-enemy-art.mjs
 *
 * It uses the shaded-shape canvas the armor and weapons use (see
 * scripts/pixel-canvas.mjs). Each family of enemies is drawn in its own file
 * in scripts/enemy-art/:
 *
 * - skeletons.mjs: skeletons share one body and add their own hat, hood, armor or keg.
 * - monsters.mjs: the hound, trolls, casters, wraith, slime, worm and spider have bodies of their own.
 * - bandits.mjs: bandits share one human body (a masked face, a tunic, boots) and add their own hood, hat or armor.
 * - undead-knights.mjs: undead knights wear full plate over their bones; the mounted ones ride a
 *   skeletal horse or (the troll) an elephant-like beast, drawn small enough that rider and mount fit one tile.
 * - automatons.mjs: brass-and-steel robots floating over a rolling iron ball.
 * - golems.mjs, drakes.mjs, chaos-siren.mjs (she rides a black pegasus), dr-warmachine.mjs.
 * - sprite-sheet-pictures.mjs: the dragon, the lich and its thralls, and the Pirate Captain, drawn from their sprite sheets.
 * - shared.mjs: the picture size and the colours and eyes many of them share.
 *
 * Weapons are separate pictures drawn beside the enemy on the grid (see
 * scripts/draw-weapon-art.mjs and src/config/enemies.ts).
 *
 * To change a picture, change its shapes or colours in its file and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas } from './pixel-canvas.mjs'
import { AUTOMATON_PICTURES } from './enemy-art/automatons.mjs'
import { BANDIT_PICTURES } from './enemy-art/bandits.mjs'
import { SIREN_PICTURES } from './enemy-art/chaos-siren.mjs'
import { WARMACHINE_PICTURES } from './enemy-art/dr-warmachine.mjs'
import { DRAKE_PICTURES } from './enemy-art/drakes.mjs'
import { GOLEM_PICTURES } from './enemy-art/golems.mjs'
import { MONSTER_PICTURES } from './enemy-art/monsters.mjs'
import { SIZE } from './enemy-art/shared.mjs'
import { SKELETON_PICTURES } from './enemy-art/skeletons.mjs'
import { SPRITE_SHEET_PICTURES } from './enemy-art/sprite-sheet-pictures.mjs'
import { KNIGHT_PICTURES } from './enemy-art/undead-knights.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'enemies')

/** Every enemy's drawing, by kind (the kind is the picture's file name). */
const ENEMY_PICTURES = {
  ...SKELETON_PICTURES,
  ...MONSTER_PICTURES,
  ...BANDIT_PICTURES,
  ...KNIGHT_PICTURES,
  ...AUTOMATON_PICTURES,
  ...GOLEM_PICTURES,
  ...DRAKE_PICTURES,
  ...SIREN_PICTURES,
  ...WARMACHINE_PICTURES,
  ...SPRITE_SHEET_PICTURES,
}

/** Draws one enemy, then the dark outline around it. */
const drawEnemy = (draw) => {
  const canvas = new Canvas(SIZE, SIZE)
  draw(canvas)
  canvas.outline()
  return canvas.toSvg()
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [kind, draw] of Object.entries(ENEMY_PICTURES)) writeFileSync(join(OUT_DIR, `${kind}.svg`), drawEnemy(draw))
console.log('Drew', Object.keys(ENEMY_PICTURES).length, 'enemy pictures at', `${SIZE} x ${SIZE}.`)
