/**
 * Draws the big dialogue portraits (the speaker beside the text box in a story scene) into
 * public/art/portraits/<id>.png, and their templates into public/art/portraits/templates/:
 * - <id>.png: a template per portrait, its size, the drawn portrait faint underneath,
 * - portrait-template.png: a blank one, for a new character.
 * Run it with:  node scripts/draw-portrait-art.mjs
 * (scripts/draw-sprite-sheets.mjs runs it at the end too.)
 *
 * Each portrait is its own file in scripts/portraits/ (like noelani.mjs), which this script finds
 * by itself: it exports `id`, `width`, `height` (96 x 128, see portraitRules.mjs) and `draw(canvas)`.
 * Portraits are drawn facing right; the game mirrors one on the right side of the screen.
 * A hand-drawn portrait goes in public/art/portraits/custom/<id>.png and wins (no script writes there).
 */
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Canvas } from './pixel-canvas.mjs'
import { toPng } from './png.mjs'
import { PORTRAIT_SIZE, portraitTemplate } from './portraits/portraitRules.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = join(HERE, '..', 'public', 'art', 'portraits')
const TEMPLATES_DIR = join(OUT_DIR, 'templates')

/** Every portrait module in scripts/portraits/, sorted by file name (portraitRules.mjs is the rules, not a portrait). */
const portraitModules = async () => {
  const dir = join(HERE, 'portraits')
  const files = readdirSync(dir).filter((name) => name.endsWith('.mjs') && name !== 'portraitRules.mjs').sort()
  return Promise.all(files.map((name) => import(pathToFileURL(join(dir, name)).href)))
}

/** One portrait drawn on a fresh canvas, as a grid of colours. Throws if its module says the wrong size. */
const drawPortrait = (portrait) => {
  if (portrait.width !== PORTRAIT_SIZE.width || portrait.height !== PORTRAIT_SIZE.height) {
    throw new Error(`${portrait.id}'s portrait is ${portrait.width} x ${portrait.height}; every portrait is ${PORTRAIT_SIZE.width} x ${PORTRAIT_SIZE.height}.`)
  }
  const canvas = new Canvas(portrait.width, portrait.height)
  portrait.draw(canvas)
  return canvas.pixels
}

const portraits = await portraitModules()
mkdirSync(TEMPLATES_DIR, { recursive: true })
for (const portrait of portraits) {
  const grid = drawPortrait(portrait)
  writeFileSync(join(OUT_DIR, `${portrait.id}.png`), toPng(grid))
  writeFileSync(join(TEMPLATES_DIR, `${portrait.id}.png`), toPng(portraitTemplate([portrait.id.toUpperCase()], grid)))
}
writeFileSync(join(TEMPLATES_DIR, 'portrait-template.png'), toPng(portraitTemplate([`${PORTRAIT_SIZE.width}X${PORTRAIT_SIZE.height}`], null)))
console.log(`Drew ${portraits.length} dialogue portrait(s) and their templates into public/art/portraits/.`)
