/**
 * The rules scripts/check-custom-sprites.mjs uses to check a hand-drawn
 * sprite sheet in public/art/sprites/custom/. Pure functions: they get the
 * layout (public/art/sprites/layout.json) and the file's bytes, and never
 * touch the disk themselves, so they're easy to test.
 *
 * Paths here are inside the sprites folder, like "body.png" or
 * "armor/plate-armor.png" (the same inside custom/).
 */

import { tierSheets } from '../sprites/tierSheets.mjs'

/** The 8 bytes every PNG file starts with. */
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

/**
 * The folders that hold sheets, and the layout list naming each folder's sheets:
 * the layers and enemies and effects (each listed under its own folder's name), and the
 * heroes' own looks: bald bodies (body/, listed as "bodies"), hair (hair/) and armor
 * with no head cover (hero-armor/, listed as "heroArmor"), and the unique heroes' whole sheets (unique/).
 * A unique hero's battle sheet (like Noelani on her horse) is in unique/ too, but listed under
 * "battleSheets" with its own frame size and rows (see battleSheetFor).
 */
const LAYOUT_LISTS = { armor: 'armor', weapons: 'weapons', enemies: 'enemies', effects: 'effects', body: 'bodies', hair: 'hair', 'hero-armor': 'heroArmor', unique: 'unique' }
const FOLDERS = Object.keys(LAYOUT_LISTS)

/**
 * A PNG's width and height, or null if the bytes aren't a PNG.
 * A PNG starts with its signature, then an "IHDR" chunk whose first 8 bytes
 * of data are the width and height (bytes 16-19 and 20-23 of the file).
 */
export const pngSize = (bytes) => {
  const isPng = bytes.length >= 24 && bytes.subarray(0, 8).equals(PNG_SIGNATURE) && bytes.toString('ascii', 12, 16) === 'IHDR'
  if (!isPng) return null
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

/** PNG colour types that carry their own transparency: 4 is grey with alpha, 6 is colour with alpha (RGBA). */
const COLOR_TYPES_WITH_ALPHA = [4, 6]

/**
 * The chunk types in a PNG, in order. After the 8-byte signature a PNG is a list of chunks, each
 * 4 bytes of length, 4 letters of type, the data, then a 4-byte checksum.
 */
const chunkTypes = (bytes) => {
  const types = []
  for (let at = 8; at + 8 <= bytes.length; at += 12 + bytes.readUInt32BE(at)) types.push(bytes.toString('ascii', at + 4, at + 8))
  return types
}

/**
 * True when a PNG can have see-through pixels: it was saved with an alpha channel (RGBA, colour
 * type 6, byte 25 of the file), or it has a tRNS chunk, which marks palette or plain colours as see-through.
 * A plain RGB PNG has none, so its background shows as a white or black box in the game.
 */
export const hasTransparency = (bytes) => {
  return COLOR_TYPES_WITH_ALPHA.includes(bytes[25]) || chunkTypes(bytes).includes('tRNS')
}

/** The ids in one of the layout's lists. Weapons are listed as { id, row } and effects as { id, size, frames }; the rest are plain ids. */
const idsIn = (layout, folder) => {
  return (layout[LAYOUT_LISTS[folder]] ?? []).map((entry) => (typeof entry === 'string' ? entry : entry.id))
}

/**
 * Every sheet the layout knows about, like "body.png" and "armor/plate-armor.png", plus every
 * tier sheet of tiered gear, like "weapons/tiers/dagger@sapphire.png" (see scripts/sprites/tierSheets.mjs).
 */
export const knownSheets = (layout) => {
  const sheets = new Set(['body.png'])
  for (const folder of FOLDERS) for (const id of idsIn(layout, folder)) sheets.add(`${folder}/${id}.png`)
  for (const { path } of tierSheets(layout)) sheets.add(path)
  for (const id of Object.keys(layout.battleSheets ?? {})) sheets.add(`unique/${id}.png`)
  return sheets
}

/** A unique hero's battle sheet's entry in the layout ({ frame, rows }), or undefined for any other sheet. */
const battleSheetFor = (layout, file) => {
  if (!file.startsWith('unique/')) return undefined
  return layout.battleSheets?.[file.slice('unique/'.length, -'.png'.length)]
}

/** The frame size of a sheet: a battle sheet's own (like 64), else the layout's (48). */
const frameOf = (layout, file) => {
  return battleSheetFor(layout, file)?.frame ?? layout.frame
}

/** The rows a sheet has: a battle sheet its own, enemies theirs (plus any extra rows, like the dragon's "breathe"), everything else the hero rows. */
const rowsFor = (layout, file) => {
  const battleSheet = battleSheetFor(layout, file)
  if (battleSheet) return battleSheet.rows
  if (!file.startsWith('enemies/')) return layout.heroRows
  const id = file.slice('enemies/'.length, -'.png'.length)
  return [...layout.enemyRows, ...(layout.enemyExtraRows?.[id] ?? [])]
}

/** An effect sheet's entry in the layout ({ id, size, frames }), or undefined for any other sheet. */
const effectFor = (layout, file) => {
  if (!file.startsWith('effects/')) return undefined
  return (layout.effects ?? []).find((effect) => `effects/${effect.id}.png` === file)
}

/**
 * How big a sheet should be: one frame per column across, one frame per row down.
 * An effect sheet is one row of its own frames, each its own size square; a battle sheet's frames are its own size.
 */
export const expectedSize = (layout, file) => {
  const effect = effectFor(layout, file)
  if (effect) return { width: effect.size * effect.frames, height: effect.size }
  const size = frameOf(layout, file)
  return { width: size * layout.framesPerRow, height: size * rowsFor(layout, file).length }
}

/** Why a file name isn't a sheet, naming what it could be instead. */
const unknownNameProblem = (layout, file) => {
  const folder = file.split('/')[0]
  if (FOLDERS.includes(folder) && file.split('/').length === 2) {
    const names = idsIn(layout, folder).map((id) => `${id}.png`)
    return `is not the name of a sheet. Known ${folder} sheets: ${names.join(', ') || '(none yet)'}`
  }
  return `is not the name of a sheet. Sheets go in custom/ (body.png) or ${FOLDERS.map((name) => `custom/${name}/`).join(', ')} named after a sheet in layout.json`
}

/** Why a sheet's size is wrong, spelling out the grid it should follow. */
const sizeProblem = (layout, file, actual) => {
  const want = expectedSize(layout, file)
  if (actual.width === want.width && actual.height === want.height) return null
  const effect = effectFor(layout, file)
  if (effect) return `is ${actual.width} x ${actual.height} pixels, but should be ${want.width} x ${want.height} (${effect.frames} frames of ${effect.size} across, 1 row)`
  const rows = rowsFor(layout, file)
  return (
    `is ${actual.width} x ${actual.height} pixels, but should be ${want.width} x ${want.height} ` +
    `(${layout.framesPerRow} frames of ${frameOf(layout, file)} across, ${rows.length} rows down: ${rows.join(', ')})`
  )
}

/** What's wrong with a sheet saved with no transparency. */
const NO_TRANSPARENCY = 'has no see-through background (it was saved without transparency). Erase the background and export a PNG with transparency (RGBA)'

/**
 * Checks one custom file. `problems` is empty when it's fine.
 * The size is only checked for a known name, since the name says which grid it should follow.
 */
export const checkSheet = (layout, file, bytes) => {
  const known = knownSheets(layout).has(file)
  const size = pngSize(bytes)
  const problems = [
    known ? null : unknownNameProblem(layout, file),
    size ? null : 'is not a PNG file',
    known && size ? sizeProblem(layout, file, size) : null,
    size && !hasTransparency(bytes) ? NO_TRANSPARENCY : null,
  ]
  return { file, problems: problems.filter((problem) => problem !== null) }
}
