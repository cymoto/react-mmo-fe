/**
 * Makes the big dialogue portraits (the speaker beside the text box in a story scene) into
 * public/art/portraits/<id>.png, and their templates into public/art/portraits/templates/:
 * - <id>.png: a template per portrait, its size, the portrait faint underneath,
 * - portrait-template.png: a blank one, for a new character.
 * Run it with:  node scripts/draw-portrait-art.mjs
 * (scripts/draw-sprite-sheets.mjs runs it at the end too, after it has drawn the sprite sheets,
 * so a portrait always matches the sprite it's made from.)
 *
 * Each portrait is its own file in scripts/portraits/ (like noelani.mjs), which this script finds
 * by itself: it exports `id` and `sheet`, the battle sprite sheet (inside public/art/sprites/) the
 * portrait is made from. The portrait is that sheet's first idle frame, 3 times bigger
 * (96 x 144, see portraitRules.mjs), so it faces right like the sprite; the game mirrors it on the
 * right side of the screen.
 * A hand-drawn portrait goes in public/art/portraits/custom/<id>.png and wins (no script writes there).
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { fromPng, toPng } from './png.mjs'
import { PORTRAIT_SIZE, portraitFromSheet, portraitTemplate } from './portraits/portraitRules.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ART_DIR = join(HERE, '..', 'public', 'art')
const SPRITES_DIR = join(ART_DIR, 'sprites')
const OUT_DIR = join(ART_DIR, 'portraits')
const TEMPLATES_DIR = join(OUT_DIR, 'templates')

/** Every portrait module in scripts/portraits/, sorted by file name (portraitRules.mjs is the rules, not a portrait). */
const portraitModules = async () => {
  const dir = join(HERE, 'portraits')
  const files = readdirSync(dir).filter((name) => name.endsWith('.mjs') && name !== 'portraitRules.mjs').sort()
  return Promise.all(files.map((name) => import(pathToFileURL(join(dir, name)).href)))
}

/** One portrait as a grid of colours: its sprite sheet read from disk and its idle frame scaled up. */
const makePortrait = (portrait) => {
  const sheet = fromPng(readFileSync(join(SPRITES_DIR, portrait.sheet)))
  return portraitFromSheet(sheet)
}

const portraits = await portraitModules()
mkdirSync(TEMPLATES_DIR, { recursive: true })
for (const portrait of portraits) {
  const grid = makePortrait(portrait)
  writeFileSync(join(OUT_DIR, `${portrait.id}.png`), toPng(grid))
  writeFileSync(join(TEMPLATES_DIR, `${portrait.id}.png`), toPng(portraitTemplate([portrait.id.toUpperCase()], grid)))
}
writeFileSync(join(TEMPLATES_DIR, 'portrait-template.png'), toPng(portraitTemplate([`${PORTRAIT_SIZE.width}X${PORTRAIT_SIZE.height}`], null)))
console.log(`Made ${portraits.length} dialogue portrait(s) from their sprite sheets, and their templates, in public/art/portraits/.`)
