/**
 * The sprite sheets the game should show, with hand-drawn ones winning over
 * the drawn placeholders. The rules are in src/sprites/sheetUrls.ts and spriteSheets.ts; this
 * file only finds out which custom sheets exist.
 *
 * import.meta.glob is a Vite feature: at build time it lists the files that
 * match a pattern. We only want the list of names (the keys), not to load
 * the pictures, so the values are never used. That list is fixed when the
 * site is built, so a PNG dropped into public/art/sprites/custom/ shows up
 * after the next rebuild (`npm run dev` picks it up on reload; the live site
 * after a push, which redeploys it).
 */
import layoutFile from '../../../public/art/sprites/layout.json'
import { effectSheetUrl as pickEffectSheet, spriteSheetUrl as pickSheet } from '../../sprites/sheetUrls'
import { frameStyle, type EffectSheet, type FrameStyle, type SheetKind, type SpriteLayout } from '../../sprites/spriteSheets'

/** Every custom sheet as a site path, like "/art/sprites/custom/armor/plate-armor.png". */
const CUSTOM_SHEETS: ReadonlySet<string> = new Set(
  Object.keys(import.meta.glob('../../../public/art/sprites/custom/**/*.png', { query: '?url' })).map((path) => path.replace('../../../public', '')),
)

/** How the sheets are cut into frames (written by scripts/draw-sprite-sheets.mjs). */
export const SPRITE_LAYOUT: SpriteLayout & typeof layoutFile = layoutFile

/** The sheet to show for a body, armor, weapon or enemy: the custom one if there is one, else the placeholder. Leave `id` out for the body. */
export const spriteSheetUrl = (kind: SheetKind, id?: string): string => {
  return pickSheet(kind, id, CUSTOM_SHEETS)
}

/** The style that shows one frame of a sheet (see frameStyle in src/sprites/spriteSheets.ts). `id` is the enemy, for sheets with extra rows. */
export const spriteFrameStyle = (kind: SheetKind, row: string, frameNumber: number, scale = 1, id?: string): FrameStyle => {
  return frameStyle(SPRITE_LAYOUT, kind, row, frameNumber, scale, id)
}

/** The sheet to show for an effect (an arrow, a Heal glow): the custom one if there is one, else the drawn one. */
export const effectSheetUrl = (id: string): string => {
  return pickEffectSheet(id, CUSTOM_SHEETS)
}

/** An effect sheet's frame size and frame count, from layout.json (a single 16 x 16 frame if it isn't listed). */
export const effectSheet = (id: string): EffectSheet => {
  return SPRITE_LAYOUT.effects.find((effect) => effect.id === id) ?? { id, size: 16, frames: 1 }
}
