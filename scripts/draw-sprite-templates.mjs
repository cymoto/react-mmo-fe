/**
 * Draws the sprite sheet templates into public/art/sprites/templates/:
 * - hero-template.png (192 x 288) and enemy-template.png (192 x 96): the real
 *   size, see-through, with faint guide marks. Open one in a pixel art app,
 *   put it on its own layer, and paint on a layer above it.
 * - hero-template-guide.png and enemy-template-guide.png: the same marks 4
 *   times bigger, with labels and a legend, to read while you draw.
 * - enemies/<kind>.png: one per enemy sheet, its exact size and rows (extra
 *   rows like the dragon's "breathe" included), with that enemy's current
 *   placeholder drawn faintly underneath to trace over.
 * - effects/<id>.png: the same for every effect sheet.
 * - hair-template.png and hair-template-guide.png: the hero marks plus the head's
 *   outline, middle and eye in every frame, for drawing hair that follows the head.
 * - body/<gender>-<skin>.png, hair/<style>.png and hero-armor/<id>.png: one per hero
 *   body, hair style and hero armor sheet, with its placeholder faint underneath.
 * - body.png and armor/<id>.png: the troops' and bandits' plain body and every troop armor
 *   sheet (helmets and hoods included), the same way.
 * - weapons/<id>.png: one per weapon sheet, the same way.
 * - unique/<id>.png: one per unique hero's whole sheet (like Noelani's), the same way, and one per
 *   unique hero battle sheet (like unique/noelani-mounted.png, her on her horse) at its own frame size.
 * - weapons/tiers/<id>@<tier>.png and hero-armor/tiers/<id>@<tier>.png: one per tier sheet
 *   (each tiered weapon and hero armor in every tier above Copper, see scripts/sprites/tierSheets.mjs).
 * - effect-<size>.png: a blank template for each effect frame size.
 * Run it with:  node scripts/draw-sprite-templates.mjs
 * (scripts/draw-sprite-sheets.mjs runs it at the end, so the templates follow the placeholders.)
 *
 * Which templates there are comes from public/art/sprites/layout.json; the
 * marks are drawn in scripts/sprite-templates/templates.mjs and sheetTemplates.mjs.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fromPng, toPng } from './png.mjs'
import { templateFiles } from './sprite-templates/sheetTemplates.mjs'

const SPRITES_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'sprites')
const OUT_DIR = join(SPRITES_DIR, 'templates')

/** A placeholder sheet as a grid of colours, or null when there isn't one. */
const readPlaceholder = (path) => {
  if (!path || !existsSync(join(SPRITES_DIR, path))) return null
  return fromPng(readFileSync(join(SPRITES_DIR, path)))
}

const layout = JSON.parse(readFileSync(join(SPRITES_DIR, 'layout.json'), 'utf8'))
const files = templateFiles(layout)

// Clear the per-sheet folders first, so a removed enemy, effect, weapon or tier doesn't leave an old template behind.
for (const folder of ['enemies', 'effects', 'body', 'hair', 'hero-armor', 'armor', 'weapons', 'unique']) rmSync(join(OUT_DIR, folder), { recursive: true, force: true })
for (const { path, placeholder, draw } of files) {
  mkdirSync(dirname(join(OUT_DIR, path)), { recursive: true })
  writeFileSync(join(OUT_DIR, path), toPng(draw(readPlaceholder(placeholder))))
}
console.log(`Drew ${files.length} sprite templates into public/art/sprites/templates/.`)
