/**
 * The rules for the big dialogue portraits (public/art/portraits/<id>.png, see
 * src/sprites/dialoguePortraits.ts): their size, the check for a hand-drawn one in
 * public/art/portraits/custom/, and their templates. Pure: everything here gets names, bytes or
 * grids handed to it and never touches the disk, so it's easy to test.
 *
 * A grid is a list of rows, each a list of colours like '#ff3030' or '#9ca3af50' (the last two
 * digits say how solid), or null for see-through.
 */
import { hasTransparency, pngSize } from '../custom-sprites/checkSheet.mjs'
import { boxOutline, blankGrid, SHEET_COLORS } from '../sprite-templates/templates.mjs'
import { faint, LABEL_COLOR } from '../sprite-templates/sheetTemplates.mjs'
import { drawText } from '../sprite-templates/pixelFont.mjs'

/** Every dialogue portrait is this size, in pixels (src/sprites/dialoguePortraits.ts says the same). */
export const PORTRAIT_SIZE = { width: 96, height: 128 }

/**
 * The template's guide lines, so every portrait has its head at the same size and height (the
 * same as Noelani's): the top of the head, the eyes, the chin and the shoulders, in pixels from the top.
 */
export const PORTRAIT_GUIDES = { headTop: 8, eyes: 44, chin: 64, shoulders: 78 }

/** Why the name is wrong, listing the names that would work. */
const unknownPortraitProblem = (names) => {
  return `is not the name of a portrait. Known portraits: ${names.map((name) => `${name}.png`).join(', ')}`
}

/**
 * Checks one hand-drawn portrait, like "noelani.png". `names` are the drawn portraits' ids.
 * `problems` is empty when it's fine.
 */
export const checkPortrait = (names, file, bytes) => {
  const size = pngSize(bytes)
  const { width, height } = PORTRAIT_SIZE
  const problems = [
    names.includes(file.replace(/\.png$/, '')) ? null : unknownPortraitProblem(names),
    size ? null : 'is not a PNG file',
    size && (size.width !== width || size.height !== height) ? `is ${size.width} x ${size.height} pixels, but should be ${width} x ${height}` : null,
    size && !hasTransparency(bytes) ? 'has no see-through background (save it as an RGBA PNG with the background empty)' : null,
  ]
  return { file, problems: problems.filter((problem) => problem !== null) }
}

/** A dotted line straight across the picture at height y, every other pixel. */
const dottedRow = (grid, y, color) => {
  for (let x = 1; x < PORTRAIT_SIZE.width; x += 2) grid[y][x] = color
}

/**
 * A portrait template: the portrait's size, the drawn portrait faint underneath (when there is one
 * of the right size), its edge, a dotted line down the middle and across at each guide height, and
 * `words` as a label in the top left. Paint on a layer above it, then hide this one before you export.
 */
export const portraitTemplate = (words, placeholder) => {
  const { width, height } = PORTRAIT_SIZE
  const fits = placeholder && placeholder.length === height && placeholder[0].length === width
  const grid = fits ? faint(placeholder) : blankGrid(width, height)
  const plot = (x, y, color) => (grid[y][x] = color)
  boxOutline(plot, 0, 0, width - 1, height - 1, SHEET_COLORS.edge)
  for (let y = 1; y < height; y += 2) grid[y][width / 2] = SHEET_COLORS.middle
  for (const y of Object.values(PORTRAIT_GUIDES)) dottedRow(grid, y, SHEET_COLORS.ground)
  words.forEach((word, i) => drawText(grid, word, 2, 2 + i * 6, 1, LABEL_COLOR))
  return grid
}
