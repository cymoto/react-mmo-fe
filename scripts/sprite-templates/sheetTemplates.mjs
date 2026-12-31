/**
 * Templates made for one sheet each: one per enemy kind and one per effect,
 * plus one per effect frame size. Each is the exact size of its sheet, with
 * the usual faint guides (frame edges, ground and middle lines), and the
 * current placeholder art drawn faintly underneath, so you can trace over it.
 *
 * Everything comes from public/art/sprites/layout.json, so a new enemy, a new
 * extra row (like the dragon's "breathe") or a new effect gets a template the
 * next time scripts/draw-sprite-templates.mjs runs.
 *
 * A grid here is the same as in templates.mjs: rows of colours like
 * '#ff3030' or '#9ca3af50' (last two digits = how solid), null = see-through.
 */
import { tierSheets } from '../sprites/tierSheets.mjs'
import { drawText } from './pixelFont.mjs'
import { enemyGuide, hairGuide, heroGuide } from './guides.mjs'
import { GROUND_Y, SHEET_COLORS, blankGrid, boxOutline, enemyTemplate, hairTemplate, heroTemplate } from './templates.mjs'

/** How solid the placeholder art is under the guides (hex 00-ff). Faint, so your own drawing stands out. */
const FAINT_ALPHA = '48'
/** The colour of the little name labels: solid teal, easy to spot. */
export const LABEL_COLOR = '#5eead4'
/** One line of the 3 x 5 pixel font, plus a 1-pixel gap. */
const LINE_HEIGHT = 6

// ---------------------------------------------------------------------------
// Small drawing helpers
// ---------------------------------------------------------------------------

/** A copy of a picture with every coloured pixel made faint (same colour, see-through). */
export const faint = (picture) => {
  return picture.map((line) => line.map((color) => (color ? color.slice(0, 7) + FAINT_ALPHA : null)))
}

/** The placeholder made faint, or a blank grid when there's no placeholder (or it's the wrong size). */
const underlay = (placeholder, width, height) => {
  const fits = placeholder && placeholder.length === height && placeholder[0].length === width
  return fits ? faint(placeholder) : blankGrid(width, height)
}

/** A pen for one square cell of a sheet: plot(x, y, colour) with x and y inside the cell. */
const cellPen = (grid, left, top, size) => {
  return (x, y, color) => {
    if (x < 0 || x >= size || y < 0 || y >= size) return
    grid[top + y][left + x] = color
  }
}

/** A dotted line every other pixel, straight down the middle of a cell (stops above `bottom`). */
const middleColumn = (plot, size, bottom) => {
  for (let y = 1; y < bottom; y += 2) plot(Math.floor(size / 2), y, SHEET_COLORS.middle)
}

/** A dotted line every other pixel, straight across the middle of a cell. */
const middleRow = (plot, size) => {
  for (let x = 1; x < size; x += 2) plot(x, Math.floor(size / 2), SHEET_COLORS.middle)
}

/** Writes words one under the other, starting at (x, y). Labels are part of the guide layer, so they go too when you delete it. */
const label = (grid, words, x, y) => {
  words.forEach((word, i) => drawText(grid, word, x, y + i * LINE_HEIGHT, 1, LABEL_COLOR))
}

/** "mounted_undead_knight" -> ['MOUNTED', 'UNDEAD', 'KNIGHT'], so long names fit inside a 48-pixel frame. */
const wordsOf = (id) => {
  return id.toUpperCase().split(/[_\s]+/)
}

// ---------------------------------------------------------------------------
// Enemy templates
// ---------------------------------------------------------------------------

/** An enemy sheet's rows: idle and attack, then any extra rows layout.json lists for that kind. */
export const enemyRowsOf = (layout, id) => {
  return [...layout.enemyRows, ...(layout.enemyExtraRows?.[id] ?? [])]
}

/** The guides in one enemy frame: its edge, the ground line, and the dotted middle line. */
const enemyFrameMarks = (plot, size) => {
  boxOutline(plot, 0, 0, size - 1, size - 1, SHEET_COLORS.edge)
  for (let x = 0; x < size; x++) plot(x, GROUND_Y, SHEET_COLORS.ground)
  middleColumn(plot, size, GROUND_Y)
}

/**
 * One enemy kind's template: the size of its sheet (one row per animation,
 * extra rows included), its placeholder faint underneath, the guides in every
 * frame, each row's name in its first frame, and the kind's name under the first.
 */
export const enemyKindTemplate = (layout, id, placeholder) => {
  const size = layout.frame
  const rows = enemyRowsOf(layout, id)
  const grid = underlay(placeholder, size * layout.framesPerRow, size * rows.length)
  rows.forEach((row, r) => {
    for (let c = 0; c < layout.framesPerRow; c++) enemyFrameMarks(cellPen(grid, c * size, r * size, size), size)
    label(grid, [row.toUpperCase()], 2, r * size + 2)
  })
  label(grid, wordsOf(id), 2, 2 + LINE_HEIGHT)
  return grid
}

// ---------------------------------------------------------------------------
// Hero look templates (a hero's bald body, hair and armor with no head cover)
// ---------------------------------------------------------------------------

/** The rows of a hero sheet, in order (the same for every hero layer). */
const heroRowCount = (layout) => layout.heroRows.length

/**
 * A template for one of the heroes' own sheets: the hero template's marks (or the hair
 * template's, which add the head) over that sheet's placeholder drawn faintly, with a label.
 */
export const heroLookTemplate = (layout, words, placeholder, marks = heroTemplate()) => {
  const size = layout.frame
  const grid = underlay(placeholder, size * layout.framesPerRow, size * heroRowCount(layout))
  marks.forEach((line, y) => line.forEach((color, x) => color && (grid[y][x] = color)))
  label(grid, words, 2, 2)
  return grid
}

/** One hair style's id from a hair sheet id, like "middle-part-blonde" -> "middle-part" (the color is the last word). */
export const hairStyleOf = (hairId) => {
  return hairId.slice(0, hairId.lastIndexOf('-'))
}

/** Every hair style the layout has sheets for, each with its first sheet (drawn faintly under the style's template). */
const hairStyles = (layout) => {
  const firstSheet = new Map()
  for (const id of layout.hair ?? []) if (!firstSheet.has(hairStyleOf(id))) firstSheet.set(hairStyleOf(id), id)
  return [...firstSheet.entries()].map(([style, sheet]) => ({ style, sheet }))
}

/** The templates for the heroes' own sheets: one per body, one per hair style, one per hero armor. */
const heroLookFiles = (layout) => {
  return [
    ...(layout.bodies ?? []).map((id) => ({
      path: `body/${id}.png`,
      placeholder: `body/${id}.png`,
      draw: (placeholder) => heroLookTemplate(layout, ['BODY', ...wordsOf(id.replaceAll('-', ' '))], placeholder),
    })),
    ...hairStyles(layout).map(({ style, sheet }) => ({
      path: `hair/${style}.png`,
      placeholder: `hair/${sheet}.png`,
      draw: (placeholder) => heroLookTemplate(layout, ['HAIR', ...wordsOf(style.replaceAll('-', ' '))], placeholder, hairTemplate()),
    })),
    ...(layout.heroArmor ?? []).map((id) => ({
      path: `hero-armor/${id}.png`,
      placeholder: `hero-armor/${id}.png`,
      draw: (placeholder) => heroLookTemplate(layout, wordsOf(id.replaceAll('-', ' ')), placeholder),
    })),
  ]
}

// ---------------------------------------------------------------------------
// Troop templates (the plain body troops and bandits share, and their helmeted armor)
// ---------------------------------------------------------------------------

/**
 * The templates for the troops' and bandits' layers, each at the same path as its sheet:
 * body.png (the plain body) and armor/<id>.png (armor with its helmet or hood), on the hero marks.
 */
const troopFiles = (layout) => {
  return [
    { path: 'body.png', placeholder: 'body.png', draw: (placeholder) => heroLookTemplate(layout, ['TROOP', 'BODY'], placeholder) },
    ...(layout.armor ?? []).map((id) => ({
      path: `armor/${id}.png`,
      placeholder: `armor/${id}.png`,
      draw: (placeholder) => heroLookTemplate(layout, wordsOf(id.replaceAll('-', ' ')), placeholder),
    })),
  ]
}

// ---------------------------------------------------------------------------
// Weapon and tier templates (each weapon sheet, and every tiered sheet in each tier above Copper)
// ---------------------------------------------------------------------------

/** "redDiamond" -> ['RED', 'DIAMOND']: a tier's name as label words. */
const tierWords = (tier) => {
  return wordsOf(tier.replace(/([a-z])([A-Z])/g, '$1 $2'))
}

/**
 * One template per weapon sheet (weapons/<id>.png, drawn on the hero rows), and one per tier
 * sheet (weapons/tiers/<id>@<tier>.png and hero-armor/tiers/<id>@<tier>.png, see
 * scripts/sprites/tierSheets.mjs), each with that sheet faint underneath and its name and tier as the label.
 */
const weaponAndTierFiles = (layout) => {
  return [
    ...(layout.weapons ?? []).map(({ id }) => ({
      path: `weapons/${id}.png`,
      placeholder: `weapons/${id}.png`,
      draw: (placeholder) => heroLookTemplate(layout, wordsOf(id.replaceAll('-', ' ')), placeholder),
    })),
    ...tierSheets(layout).map(({ base, tier, path }) => ({
      path,
      placeholder: path,
      draw: (placeholder) => heroLookTemplate(layout, [...wordsOf(base.replaceAll('-', ' ')), ...tierWords(tier)], placeholder),
    })),
  ]
}

// ---------------------------------------------------------------------------
// Unique hero templates (each unique hero's whole sheet, like Noelani's, and any battle sheet of hers)
// ---------------------------------------------------------------------------

/** One template per unique hero sheet (unique/<id>.png), on the hero marks, with that sheet faint underneath. */
const uniqueHeroFiles = (layout) => {
  return (layout.unique ?? []).map((id) => ({
    path: `unique/${id}.png`,
    placeholder: `unique/${id}.png`,
    draw: (placeholder) => heroLookTemplate(layout, ['UNIQUE', ...wordsOf(id.replaceAll('-', ' '))], placeholder),
  }))
}

/**
 * The guides in one battle sheet frame (`size` square): its edge, the ground line two pixels above
 * the bottom (the hooves or feet stand just above it, like a hero's on y = 45 of 48), and the dotted
 * middle line, where the frame is stood on the tile.
 */
const battleFrameMarks = (plot, size) => {
  boxOutline(plot, 0, 0, size - 1, size - 1, SHEET_COLORS.edge)
  for (let x = 0; x < size; x++) plot(x, size - 2, SHEET_COLORS.ground)
  middleColumn(plot, size, size - 2)
}

/**
 * One unique hero's battle sheet template (like Noelani on her horse, layout.json's battleSheets):
 * its own frame size and rows, its placeholder faint underneath, the guides in every frame, each
 * row's name in its first frame, and the sheet's name under the first.
 */
export const battleSheetTemplate = (layout, id, placeholder) => {
  const { frame: size, rows } = layout.battleSheets[id]
  const grid = underlay(placeholder, size * layout.framesPerRow, size * rows.length)
  rows.forEach((row, r) => {
    for (let c = 0; c < layout.framesPerRow; c++) battleFrameMarks(cellPen(grid, c * size, r * size, size), size)
    label(grid, [row.toUpperCase()], 2, r * size + 2)
  })
  label(grid, wordsOf(id.replaceAll('-', ' ')), 2, 2 + LINE_HEIGHT)
  return grid
}

/** One template per unique hero battle sheet (unique/<id>.png), with that sheet faint underneath. */
const battleSheetFiles = (layout) => {
  return Object.keys(layout.battleSheets ?? {}).map((id) => ({
    path: `unique/${id}.png`,
    placeholder: `unique/${id}.png`,
    draw: (placeholder) => battleSheetTemplate(layout, id, placeholder),
  }))
}

// ---------------------------------------------------------------------------
// Effect templates
// ---------------------------------------------------------------------------

/** The guides in one effect frame: its edge and a dotted cross through the middle (effects are centred, no ground). */
const effectFrameMarks = (plot, size) => {
  boxOutline(plot, 0, 0, size - 1, size - 1, SHEET_COLORS.edge)
  middleColumn(plot, size, size)
  middleRow(plot, size)
}

/** One row of effect frames over a grid. */
const effectMarks = (grid, size, frames) => {
  for (let f = 0; f < frames; f++) effectFrameMarks(cellPen(grid, f * size, 0, size), size)
  return grid
}

/** A blank template for any effect with this frame size and frame count: one row of square frames. */
export const effectSizeTemplate = (size, frames) => {
  const grid = effectMarks(blankGrid(size * frames, size), size, frames)
  label(grid, [String(size)], 2, 2)
  return grid
}

/** One effect's template: its sheet's size, its placeholder faint underneath, the guides, and its name across the top. */
export const effectTemplate = (effect, placeholder) => {
  const grid = effectMarks(underlay(placeholder, effect.size * effect.frames, effect.size), effect.size, effect.frames)
  label(grid, [effect.id.toUpperCase()], 2, 2)
  return grid
}

/** The file name of the blank template for one effect size, like "effect-16.png" (frame count added when it isn't 4). */
const effectSizeFile = (size, frames) => {
  return frames === 4 ? `effect-${size}.png` : `effect-${size}-${frames}-frames.png`
}

/** Every different (frame size, frame count) the effects use, smallest first. */
const effectSizes = (layout) => {
  const seen = new Map()
  for (const { size, frames } of layout.effects ?? []) seen.set(`${size}x${frames}`, { size, frames })
  return [...seen.values()].sort((a, b) => a.size - b.size || a.frames - b.frames)
}

// ---------------------------------------------------------------------------
// Every template file
// ---------------------------------------------------------------------------

/**
 * Every template picture to save, as { path, placeholder, draw }:
 * - path: where it goes inside public/art/sprites/templates/
 * - placeholder: the sheet to draw faintly underneath (a path inside public/art/sprites/), if any
 * - draw(placeholderGrid): makes the picture (placeholderGrid is null when there's none)
 * Effect size templates also carry effectSize and frames, so a test can find them.
 */
export const templateFiles = (layout) => {
  return [
    { path: 'hero-template.png', draw: heroTemplate },
    { path: 'enemy-template.png', draw: enemyTemplate },
    { path: 'hero-template-guide.png', draw: heroGuide },
    { path: 'enemy-template-guide.png', draw: enemyGuide },
    { path: 'hair-template.png', draw: hairTemplate },
    { path: 'hair-template-guide.png', draw: hairGuide },
    ...heroLookFiles(layout),
    ...troopFiles(layout),
    ...weaponAndTierFiles(layout),
    ...uniqueHeroFiles(layout),
    ...battleSheetFiles(layout),
    ...layout.enemies.map((id) => ({
      path: `enemies/${id}.png`,
      placeholder: `enemies/${id}.png`,
      draw: (placeholder) => enemyKindTemplate(layout, id, placeholder),
    })),
    ...(layout.effects ?? []).map((effect) => ({
      path: `effects/${effect.id}.png`,
      placeholder: `effects/${effect.id}.png`,
      draw: (placeholder) => effectTemplate(effect, placeholder),
    })),
    ...effectSizes(layout).map(({ size, frames }) => ({
      path: effectSizeFile(size, frames),
      effectSize: size,
      frames,
      draw: () => effectSizeTemplate(size, frames),
    })),
  ]
}
