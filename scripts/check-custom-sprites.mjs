/**
 * Checks the hand-drawn pictures that replace drawn ones by name:
 * - the sprite sheets in public/art/sprites/custom/: the name must match a sheet in
 *   public/art/sprites/layout.json, the size must fit its frame grid, and the
 *   background must be see-through (rules in scripts/custom-sprites/checkSheet.mjs);
 * - the screen backgrounds in public/art/backgrounds/custom/: the name must be a screen's
 *   and the size 16:9 (rules in scripts/custom-sprites/checkBackground.mjs);
 * - the dialogue portraits in public/art/portraits/custom/: the name must be a drawn portrait's,
 *   the size 96 x 144 and the background see-through (rules in scripts/portraits/portraitRules.mjs).
 * Run it with:  npm run check-sprites
 *
 * It ends with exit code 1 if any file is wrong, so it can also stop a build.
 * (Pictures swapped in with scripts/png-to-svg.mjs are checked when you swap them.)
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkSheet } from './custom-sprites/checkSheet.mjs'
import { checkBackground } from './custom-sprites/checkBackground.mjs'
import { checkPortrait } from './portraits/portraitRules.mjs'

const ART_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art')
const SPRITES_DIR = join(ART_DIR, 'sprites')
const CUSTOM_DIR = join(SPRITES_DIR, 'custom')
const BACKGROUNDS_DIR = join(ART_DIR, 'backgrounds')
const CUSTOM_BACKGROUNDS_DIR = join(BACKGROUNDS_DIR, 'custom')
const PORTRAITS_DIR = join(ART_DIR, 'portraits')
const CUSTOM_PORTRAITS_DIR = join(PORTRAITS_DIR, 'custom')

/** Every .png under a folder (and its folders), as paths inside it like "armor/plate-armor.png". */
const pngsUnder = (dir) => {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { recursive: true })
    .filter((name) => name.toLowerCase().endsWith('.png'))
    .map((name) => relative(dir, join(dir, name)).split(sep).join('/'))
    .sort()
}

/** One line per file: OK and what it replaces, or WRONG and what the problem is. `folder` is where it sits, like "sprites/custom/". */
const report = (folder, result) => {
  if (result.problems.length === 0) return `  OK     ${folder}${result.file}`
  return result.problems.map((problem) => `  WRONG  ${folder}${result.file} ${problem}`).join('\n')
}

/** Every hand-drawn sprite sheet, checked against layout.json. */
const checkSpriteSheets = () => {
  const layout = JSON.parse(readFileSync(join(SPRITES_DIR, 'layout.json'), 'utf8'))
  return pngsUnder(CUSTOM_DIR).map((file) => checkSheet(layout, file, readFileSync(join(CUSTOM_DIR, file))))
}

/** Every hand-drawn screen background, checked against the drawn ones' names (public/art/backgrounds/<screen>.svg). */
const checkBackgrounds = () => {
  const screens = readdirSync(BACKGROUNDS_DIR).filter((name) => name.endsWith('.svg')).map((name) => name.replace(/\.svg$/, '')).sort()
  return pngsUnder(CUSTOM_BACKGROUNDS_DIR).map((file) => checkBackground(screens, file, readFileSync(join(CUSTOM_BACKGROUNDS_DIR, file))))
}

/** Every hand-drawn dialogue portrait, checked against the drawn ones' names (public/art/portraits/<id>.png). */
const checkPortraits = () => {
  const names = readdirSync(PORTRAITS_DIR).filter((name) => name.endsWith('.png')).map((name) => name.replace(/\.png$/, '')).sort()
  return pngsUnder(CUSTOM_PORTRAITS_DIR).map((file) => checkPortrait(names, file, readFileSync(join(CUSTOM_PORTRAITS_DIR, file))))
}

const main = () => {
  const sheets = checkSpriteSheets()
  const backgrounds = checkBackgrounds()
  const portraits = checkPortraits()
  if (sheets.length + backgrounds.length + portraits.length === 0) {
    console.log('No custom pictures yet. Drop PNGs into public/art/sprites/custom/ (see public/art/REPLACE-THE-ART.md).')
    return
  }
  console.log(`Checking ${sheets.length} custom sprite sheet(s), ${backgrounds.length} custom background(s) and ${portraits.length} custom portrait(s):`)
  sheets.forEach((result) => console.log(report('art/sprites/custom/', result)))
  backgrounds.forEach((result) => console.log(report('art/backgrounds/custom/', result)))
  portraits.forEach((result) => console.log(report('art/portraits/custom/', result)))
  const wrong = [...sheets, ...backgrounds, ...portraits].filter((result) => result.problems.length > 0).length
  if (wrong > 0) {
    console.log(`\n${wrong} file(s) need fixing. The game would still show them, but they'd be cut into frames wrong, look wrong or never be used.`)
    process.exitCode = 1
  } else {
    console.log('\nAll good. Push (or rebuild) and the game uses them.')
  }
}

main()
