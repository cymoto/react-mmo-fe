/**
 * Which picture to use for a sprite sheet: its address on the site.
 *
 * The placeholder sheets are drawn by scripts/draw-sprite-sheets.mjs into
 * public/art/sprites/. A hand-drawn sheet dropped at the same path under
 * public/art/sprites/custom/ wins over its placeholder (see the README there).
 *
 * Everything here is pure: the caller says which custom files exist, so this
 * file never looks at the disk or the network and is easy to test.
 */
import { splitTier } from '../gear/gearTiers'
import type { SheetKind } from './spriteSheets'

/** Files in public/ are served from the site's root, so public/art/sprites is /art/sprites. */
const SPRITES_URL = '/art/sprites'
const CUSTOM_URL = `${SPRITES_URL}/custom`

/** The kinds a sheet can be: the sheet kinds, plus effects (which aren't cut like the rest, see EffectSheet). */
export type SheetFolder = SheetKind | 'effects'

/** The folder each kind's sheets are in, inside the sprites folder (most kinds' folder is their own name). */
const FOLDER_NAMES: Record<SheetFolder, string> = {
  body: 'body',
  armor: 'armor',
  weapons: 'weapons',
  enemies: 'enemies',
  effects: 'effects',
  hair: 'hair',
  heroArmor: 'hero-armor',
  unique: 'unique',
}

/**
 * A sheet's file name inside the sprites folder: "body.png" for the body with no id,
 * or "<folder>/<id>.png" for the rest (a hero's body is "body/<id>.png", hero armor "hero-armor/<id>.png").
 * Tiered gear above Copper ("short-sword@sapphire") sits in a tiers/ folder beside its Copper
 * sheet: "weapons/tiers/short-sword@sapphire.png".
 */
const sheetFile = (kind: SheetFolder, id?: string): string => {
  if (kind === 'body' && !id) return 'body.png'
  if (!id) throw new Error(`A ${kind} sheet needs an id (like "plate-armor").`)
  return `${FOLDER_NAMES[kind]}/${tierFolderOf(id)}${id}.png`
}

/** "tiers/" for gear in a tier above Copper ("short-sword@sapphire"), "" for anything else (see src/gear/gearTiers.ts). */
const tierFolderOf = (id: string): string => {
  const tier = splitTier(id)?.tier
  return tier && tier !== 'copper' ? 'tiers/' : ''
}

/** Where the drawn placeholder sheet is, like "/art/sprites/armor/plate-armor.png". */
export const placeholderSheetUrl = (kind: SheetFolder, id?: string): string => {
  return `${SPRITES_URL}/${sheetFile(kind, id)}`
}

/** Where a hand-drawn sheet would be, like "/art/sprites/custom/armor/plate-armor.png". */
export const customSheetUrl = (kind: SheetFolder, id?: string): string => {
  return `${CUSTOM_URL}/${sheetFile(kind, id)}`
}

/**
 * The sheet to show: the custom one if it's among `customFiles` (site paths
 * like "/art/sprites/custom/body.png"), otherwise the placeholder.
 * `id` is left out for the troops' body (body.png); a hero's body has one, like "male-pale".
 */
export const spriteSheetUrl = (kind: SheetFolder, id: string | undefined, customFiles: ReadonlySet<string>): string => {
  const custom = customSheetUrl(kind, id)
  return customFiles.has(custom) ? custom : placeholderSheetUrl(kind, id)
}

/** The effect sheet to show, like "/art/sprites/effects/arrow.png": the custom one if it's among `customFiles`. */
export const effectSheetUrl = (id: string, customFiles: ReadonlySet<string>): string => {
  return spriteSheetUrl('effects', id, customFiles)
}
