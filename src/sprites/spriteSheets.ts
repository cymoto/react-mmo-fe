/**
 * Sprite sheets: how they're laid out, and how to show one frame of one.
 * (Which picture file to use is in sheetUrls.ts.)
 *
 * A sprite sheet is one PNG holding every frame of a character's animations
 * in a grid: each row is one animation (idle, walk, ...) and each column one
 * frame of it. To play an animation you show the sheet through a small
 * "window" the size of one frame, and slide the sheet behind it frame by
 * frame. In CSS that slide is `background-position`.
 *
 * Everything here is pure: the caller says which custom files exist, so this
 * file never looks at the disk or the network and is easy to test.
 */
/**
 * The kinds of sheet. Body, armor and weapons are layers stacked in that order (troops
 * and bandits); an enemy sheet is whole. Heroes have their own look on top of that:
 * - 'body' with an id is a hero's bald body for their gender and skin, like "female-tan"
 *   (body/<id>.png; with no id it's the troops' body.png, see src/sprites/heroLookSheets.ts),
 * - 'hair' is a hero's hair, one sheet per style and color, like "bob-teal" (hair/<id>.png),
 * - 'heroArmor' is an armor drawn with no helmet or hood, so the face and hair show (hero-armor/<id>.png).
 * Every one of those is cut like a hero layer (the hero rows).
 * - 'unique' is a unique hero's whole sheet (like Noelani), unique/<id>.png: her body, outfit, hair and
 *   weapons all in one picture, cut like a hero layer too and facing right (see src/config/uniqueHeroes.ts).
 *   Her battle sheet (like unique/noelani-mounted.png, her on a horse) is a 'unique' sheet too, but
 *   cut at its own frame size into its own rows (layout.json's battleSheets).
 */
export type SheetKind = 'body' | 'armor' | 'weapons' | 'enemies' | 'hair' | 'heroArmor' | 'unique'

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
  /** The unique heroes' whole sheets (unique/<id>.png), like "noelani". Left out in older layouts. */
  unique?: string[]
  /**
   * The unique heroes' battle sheets (unique/<id>.png too), by id, like "noelani-mounted": each one's
   * frame size (bigger than a hero's, to fit a horse) and rows. Left out in older layouts.
   */
  battleSheets?: Record<string, BattleSheetCut>
}

/** How one battle sheet is cut: its square frame's size in pixels, and its rows top to bottom. */
export interface BattleSheetCut {
  frame: number
  rows: string[]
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

// ---------------------------------------------------------------------------
// Frame maths
// ---------------------------------------------------------------------------

/**
 * The rows a sheet of this kind has: enemies have their own short list, hero layers share the long one.
 * `id` is which enemy: a few have extra rows after the usual ones (the dragon's "breathe").
 */
export const rowsOf = (layout: SpriteLayout, kind: SheetKind, id?: string): string[] => {
  const battleSheet = battleSheetCut(layout, kind, id)
  if (battleSheet) return battleSheet.rows
  if (kind !== 'enemies') return layout.heroRows
  return [...layout.enemyRows, ...((id && layout.enemyExtraRows?.[id]) || [])]
}

/** A unique battle sheet's cut (its frame size and rows), or undefined for any other sheet. */
const battleSheetCut = (layout: SpriteLayout, kind: SheetKind, id?: string): BattleSheetCut | undefined => {
  return kind === 'unique' && id ? layout.battleSheets?.[id] : undefined
}

/** The side of one frame of this sheet, in pixels: a battle sheet's own (like 64), else the layout's (48). */
export const frameSizeOf = (layout: SpriteLayout, kind: SheetKind, id?: string): number => {
  return battleSheetCut(layout, kind, id)?.frame ?? layout.frame
}

/**
 * How many times bigger than a hero frame this sheet's frame is: 1 for every usual sheet, 4/3 for a
 * 64-pixel battle sheet. A renderer draws the frame that much bigger, so its pixels match everyone's.
 */
export const frameScaleOf = (layout: SpriteLayout, kind: SheetKind, id?: string): number => {
  return frameSizeOf(layout, kind, id) / layout.frame
}

/** Where a layer sits in its figure's box, as CSS percentages of the box. */
export interface LayerBox {
  left: string
  top: string
  width: string
  height: string
}

/**
 * Where to put a frame `scale` times bigger than the figure's box: stood on the same spot as a hero
 * (the bottom middle, where the feet are), so it spills out evenly to both sides and up. A scale of
 * 1 fills the box exactly.
 */
export const oversizeBox = (scale: number): LayerBox => {
  const size = scale * 100
  return { left: percent((100 - size) / 2), top: percent(100 - size), width: percent(size), height: percent(size) }
}

/** A CSS percentage, like "-25%" (rounded to 3 places so 4/3 doesn't print 16 digits). */
const percent = (value: number): string => {
  return `${Math.round(value * 1000) / 1000}%`
}

/** How big a whole sheet of this kind (and enemy `id`) is: one frame per column across, one frame per row down. */
export const sheetSize = (layout: SpriteLayout, kind: SheetKind, id?: string): SheetSize => {
  const frame = frameSizeOf(layout, kind, id)
  return { width: frame * layout.framesPerRow, height: frame * rowsOf(layout, kind, id).length }
}

/** Which row (counted from 0 at the top) an animation is on. */
const rowIndex = (layout: SpriteLayout, kind: SheetKind, row: string, id?: string): number => {
  const index = rowsOf(layout, kind, id).indexOf(row)
  if (index < 0) throw new Error(`A ${kind} sheet has no "${row}" row.`)
  return index
}

/**
 * The style that shows frame `frameNumber` of animation `row`, with every
 * pixel drawn `scale` times bigger. The frame number wraps around, so a
 * renderer can count up forever and the animation loops. `id` is the enemy,
 * for the few sheets with extra rows (see rowsOf), or the unique battle sheet (its own frame size).
 *
 * The background moves left and up (negative numbers) so the frame we want
 * lands in the top left corner of the window.
 */
export const frameStyle = (layout: SpriteLayout, kind: SheetKind, row: string, frameNumber: number, scale = 1, id?: string): FrameStyle => {
  const size = frameSizeOf(layout, kind, id) * scale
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

/**
 * Which column (counted from 0 on the left) frame `frameNumber` is in, wrapping round at the end of the row.
 * The frame number often comes from a clock, so it may be between two frames (rounded down),
 * below 0 (wrapped back from the end: -1 is the last frame) or NaN (the first frame).
 */
const columnOf = (layout: SpriteLayout, frameNumber: number): number => {
  if (!Number.isFinite(frameNumber)) return 0
  // JavaScript's % keeps the sign (-1 % 4 is -1), so adding the row length once more
  // and taking % again turns -1 into 3, the last column.
  const perRow = layout.framesPerRow
  return ((Math.floor(frameNumber) % perRow) + perRow) % perRow
}

/** Two CSS lengths in pixels, like "-96px -48px" (for background-position and background-size). */
const cssPair = (first: number, second: number): string => {
  return `${px(first)} ${px(second)}`
}

/** A CSS length in pixels, like "-96px". */
const px = (value: number): string => {
  return `${value}px`
}
