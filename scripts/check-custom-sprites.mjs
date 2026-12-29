/**
 * Checks the hand-drawn sprite sheets in public/art/sprites/custom/.
 * Run it with:  npm run check-sprites
 *
 * For every PNG in that folder it says whether the name matches a sheet in
 * public/art/sprites/layout.json and whether the size fits the frame grid.
 * It ends with exit code 1 if any file is wrong, so it can also stop a build.
 * The rules themselves are in scripts/custom-sprites/checkSheet.mjs.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkSheet } from './custom-sprites/checkSheet.mjs'

const SPRITES_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'sprites')
const CUSTOM_DIR = join(SPRITES_DIR, 'custom')

/** Every .png under a folder (and its folders), as paths inside it like "armor/plate-armor.png". */
const pngsUnder = (dir) => {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { recursive: true })
    .filter((name) => name.toLowerCase().endsWith('.png'))
    .map((name) => relative(dir, join(dir, name)).split(sep).join('/'))
    .sort()
}

/** One line per file: OK and what it replaces, or WRONG and what the problem is. */
const report = (result) => {
  if (result.problems.length === 0) return `  OK     custom/${result.file} (replaces ${result.file})`
  return result.problems.map((problem) => `  WRONG  custom/${result.file} ${problem}`).join('\n')
}

const main = () => {
  const layout = JSON.parse(readFileSync(join(SPRITES_DIR, 'layout.json'), 'utf8'))
  const files = pngsUnder(CUSTOM_DIR)
  if (files.length === 0) {
    console.log('No custom sprite sheets yet. Drop PNGs into public/art/sprites/custom/ (see public/art/sprites/README.md).')
    return
  }
  const results = files.map((file) => checkSheet(layout, file, readFileSync(join(CUSTOM_DIR, file))))
  console.log(`Checking ${files.length} custom sprite sheet(s):`)
  results.forEach((result) => console.log(report(result)))
  const wrong = results.filter((result) => result.problems.length > 0).length
  if (wrong > 0) {
    console.log(`\n${wrong} file(s) need fixing. The game would still show them, but they'd be cut into frames wrong or never used.`)
    process.exitCode = 1
  } else {
    console.log('\nAll good. Push (or rebuild) and the game uses them.')
  }
}

main()
