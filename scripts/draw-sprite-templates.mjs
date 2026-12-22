/**
 * Draws the sprite sheet templates into public/art/sprites/templates/:
 * - hero-template.png (192 x 288) and enemy-template.png (192 x 96): the real
 *   size, see-through, with faint guide marks. Open one in a pixel art app,
 *   put it on its own layer, and paint on a layer above it.
 * - hero-template-guide.png and enemy-template-guide.png: the same marks 4
 *   times bigger, with labels and a legend, to read while you draw.
 * Run it with:  node scripts/draw-sprite-templates.mjs
 *
 * The marks themselves are drawn in scripts/sprite-templates/templates.mjs.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { toPng } from './sprite-templates/png.mjs'
import { enemyGuide, enemyTemplate, heroGuide, heroTemplate } from './sprite-templates/templates.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'sprites', 'templates')

const PICTURES = {
  'hero-template.png': heroTemplate,
  'enemy-template.png': enemyTemplate,
  'hero-template-guide.png': heroGuide,
  'enemy-template-guide.png': enemyGuide,
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [name, draw] of Object.entries(PICTURES)) writeFileSync(join(OUT_DIR, name), toPng(draw()))
console.log(`Drew ${Object.keys(PICTURES).length} sprite templates into public/art/sprites/templates/.`)
