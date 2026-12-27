/**
 * Sprite sheets: which picture to use, and how to show one frame of it.
 *
 * A sprite sheet is one PNG holding every frame of a character's animations
 * in a grid: each row is one animation (idle, walk, ...) and each column one
 * frame of it. To play an animation you show the sheet through a small
 * "window" the size of one frame, and slide the sheet behind it frame by
 * frame. In CSS that slide is `background-position`.
 *
 * The placeholder sheets are drawn by scripts/draw-sprite-sheets.mjs into
 * public/art/sprites/. A hand-drawn sheet dropped at the same path under
 * public/art/sprites/custom/ wins over its placeholder (see the README there).
 *
 * Everything here is pure: the caller says which custom files exist, so this
 * file never looks at the disk or the network and is easy to test.
 */
import { splitTier } from '../gear/gearTiers'

/**
 * The kinds of sheet. Body, armor and weapons are layers stacked in that order (troops
 * and bandits); an enemy sheet is whole. Heroes have their own look on top of that:
 * - 'body' with an id is a hero's bald body for their gender and skin, like "female-tan"
 *   (body/<id>.png; with no id it's the troops' body.png, see src/sprites/heroLookSheets.ts),
 * - 'hair' is a hero's hair, one sheet per style and color, like "bob-teal" (hair/<id>.png),
 * - 'heroArmor' is an armor drawn with no helmet or hood, so the face and hair show (hero-armor/<id>.png).
 * Every one of those is cut like a hero layer (the hero rows).
 */
export type SheetKind = 'body' | 'armor' | 'weapons' | 'enemies' | 'hair' | 'heroArmor'

/** The part of public/art/sprites/layout.json that says how the sheets are cut into frames. */
export interface SpriteLayout {
  /** The width and height of one frame, in pixels. */
  frame: number
  /** How many frames sit side by side in every row. */
  framesPerRow: number
  /** The rows of a hero layer sheet (body, armor, weapons), top to bottom. */
  heroRows: string[]
  /** The rows of an enemy sheet, top to bottom. */
  enemyRows: string[]
  /**
   * The few enemy sheets with more rows after those, for a special move: each one's extra rows,
   * like { dragon: ['breathe'] }. Left out (older layouts) or missing for an enemy means none.
   */
  enemyExtraRows?: Record<string, string[]>
  /** The heroes' bald body sheets (body/<id>.png), like "male-pale". Left out in older layouts. */
  bodies?: string[]
  /** The heroes' hair sheets (hair/<id>.png), like "bob-teal". Left out in older layouts. */
  hair?: string[]
  /** The armor sheets drawn for heroes with no head cover (hero-armor/<id>.png). Left out in older layouts. */
  heroArmor?: string[]
  /**
   * Where a hero's head's centre is, as [x, y] in pixels, in every frame of every hero row
   * (like heads.idle[0] = [24, 13]). The portraits are cut around it. Left out in older layouts.
   * (Each spot is a plain list of numbers, as JSON has no pairs: x first, then y.)
   */
  heads?: Record<string, number[][]>
  /**
   * Gear tiers: the tiers above Copper (like "sapphire"), and the weapons and hero armor drawn
   * in every one of them, each in a tiers/ folder beside its Copper sheet (weapons/tiers/dagger@sapphire.png).
   * Left out in older layouts.
   */
  tiers?: string[]
  tieredWeapons?: string[]
  tieredHeroArmor?: string[]
}

/**
 * One effect sheet, as layout.json lists it: a single row of `frames` frames,
 * each `size` x `size` pixels (an arrow flying, a Heal glowing; see src/config/effects.ts).
 */
export interface EffectSheet {
  id: string
  size: number
  frames: number
}

/** Width and height of a whole sheet, in pixels. */
export interface SheetSize {
  width: number
  height: number
}

/** What a renderer puts in a `style` to show one frame (sizes in pixels, the CSS strings ready to use). */
export interface FrameStyle {
  width: number
  height: number
  backgroundPosition: string
  backgroundSize: string
}

/** Files in public/ are served from the site's root, so public/art/sprites is /art/sprites. */
const SPRITES_URL = '/art/sprites'
const CUSTOM_URL = `${SPRITES_URL}/custom`

// ---------------------------------------------------------------------------
// Which picture
// ---------------------------------------------------------------------------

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
}

/**
 * A sheet's file name inside the sprites folder: "body.png" for the body with no id,
 * or "<folder>/<id>.png" for the rest (a hero's body is "body/<id>.png", hero armor "hero-armor/<id>.png").
 * Tiered gear above Copper ("short-sword@sapphire") sits in a tiers/ folder beside its Copper
 * sheet: "weapons/tiers/short-sword@sapphire.png".
 */
function sheetFile(kind: SheetFolder, id?: string): string {
  if (kind === 'body' && !id) return 'body.png'
  if (!id) throw new Error(`A ${kind} sheet needs an id (like "plate-armor").`)
  return `${FOLDER_NAMES[kind]}/${tierFolderOf(id)}${id}.png`
}

/** "tiers/" for gear in a tier above Copper ("short-sword@sapphire"), "" for anything else (see src/gear/gearTiers.ts). */
function tierFolderOf(id: string): string {
  const tier = splitTier(id)?.tier
  return tier && tier !== 'copper' ? 'tiers/' : ''
}

/** Where the drawn placeholder sheet is, like "/art/sprites/armor/plate-armor.png". */
export function placeholderSheetUrl(kind: SheetFolder, id?: string): string {
  return `${SPRITES_URL}/${sheetFile(kind, id)}`
}

/** Where a hand-drawn sheet would be, like "/art/sprites/custom/armor/plate-armor.png". */
export function customSheetUrl(kind: SheetFolder, id?: string): string {
  return `${CUSTOM_URL}/${sheetFile(kind, id)}`
}

/**
 * The sheet to show: the custom one if it's among `customFiles` (site paths
 * like "/art/sprites/custom/body.png"), otherwise the placeholder.
 * `id` is left out for the troops' body (body.png); a hero's body has one, like "male-pale".
 */
export function spriteSheetUrl(kind: SheetFolder, id: string | undefined, customFiles: ReadonlySet<string>): string {
  const custom = customSheetUrl(kind, id)
  return customFiles.has(custom) ? custom : placeholderSheetUrl(kind, id)
}

/** The effect sheet to show, like "/art/sprites/effects/arrow.png": the custom one if it's among `customFiles`. */
export function effectSheetUrl(id: string, customFiles: ReadonlySet<string>): string {
  return spriteSheetUrl('effects', id, customFiles)
}

// ---------------------------------------------------------------------------
// Frame maths
// ---------------------------------------------------------------------------

/**
 * The rows a sheet of this kind has: enemies have their own short list, hero layers share the long one.
 * `id` is which enemy: a few have extra rows after the usual ones (the dragon's "breathe").
 */
export function rowsOf(layout: SpriteLayout, kind: SheetKind, id?: string): string[] {
  if (kind !== 'enemies') return layout.heroRows
  return [...layout.enemyRows, ...((id && layout.enemyExtraRows?.[id]) || [])]
}

/** How big a whole sheet of this kind (and enemy `id`) is: one frame per column across, one frame per row down. */
export function sheetSize(layout: SpriteLayout, kind: SheetKind, id?: string): SheetSize {
  return { width: layout.frame * layout.framesPerRow, height: layout.frame * rowsOf(layout, kind, id).length }
}

/** Which row (counted from 0 at the top) an animation is on. */
function rowIndex(layout: SpriteLayout, kind: SheetKind, row: string, id?: string): number {
  const index = rowsOf(layout, kind, id).indexOf(row)
  if (index < 0) throw new Error(`A ${kind} sheet has no "${row}" row.`)
  return index
}

/**
 * The style that shows frame `frameNumber` of animation `row`, with every
 * pixel drawn `scale` times bigger. The frame number wraps around, so a
 * renderer can count up forever and the animation loops. `id` is the enemy,
 * for the few sheets with extra rows (see rowsOf).
 *
 * The background moves left and up (negative numbers) so the frame we want
 * lands in the top left corner of the window.
 */
export function frameStyle(layout: SpriteLayout, kind: SheetKind, row: string, frameNumber: number, scale = 1, id?: string): FrameStyle {
  const size = layout.frame * scale
  const column = columnOf(layout, frameNumber)
  const x = -column * size
  const y = -rowIndex(layout, kind, row, id) * size
  const sheet = sheetSize(layout, kind, id)
  return {
    width: size,
    height: size,
    backgroundPosition: cssPair(x, y),
    backgroundSize: cssPair(sheet.width * scale, sheet.height * scale),
  }
}

/** Which column (counted from 0 on the left) frame `frameNumber` is in, wrapping round at the end of the row. */
function columnOf(layout: SpriteLayout, frameNumber: number): number {
  return frameNumber % layout.framesPerRow
}

/** Two CSS lengths in pixels, like "-96px -48px" (for background-position and background-size). */
function cssPair(first: number, second: number): string {
  return `${px(first)} ${px(second)}`
}

/** A CSS length in pixels, like "-96px". */
function px(value: number): string {
  return `${value}px`
}
