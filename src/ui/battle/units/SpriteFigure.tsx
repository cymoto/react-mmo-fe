/**
 * A unit drawn from its sprite sheets, playing one animation row.
 *
 * Each layer (body, armor, weapon, or a whole enemy) is a square div whose
 * background is that layer's sheet. The sheet is drawn 4 frames wide and as
 * many rows tall as it has, so the div shows exactly one frame. CSS then
 * slides the sheet sideways in 4 jumps (steps) to play the row's frames,
 * and the layers stacked on top of each other move together.
 *
 * - `row` is the animation, like "idle", "walk", "swing" or "attack".
 * - `once` plays it one time over `durationMs` and stays on the last frame
 *   (an attack on a fight card); otherwise it loops (idle, walk).
 * - A sheet with bigger frames than a hero's (a unique hero's battle sheet, like Noelani's 64 x 64
 *   frames on her horse) is drawn that much bigger than the figure's box (a third bigger for 64
 *   against 48), stood on the same spot (the bottom middle), so its pixels are the same size as
 *   everyone else's and it spills out over the tiles round it. `fit` squeezes it into the box
 *   instead (the Info pages, where it would cover its neighbours).
 * Custom sheets win over the placeholders (see src/ui/art/sprites.ts).
 *
 * Tiered gear (like a Sapphire plate armor) needs nothing special here: each tier
 * has its own sheet, with only its metal tips, edges and trim in the tier's color.
 */
import type { CSSProperties } from 'react'
import type { SpriteLayer } from '../../../sprites/unitSprites'
import { frameScaleOf, oversizeBox, rowsOf } from '../../../sprites/spriteSheets'
import { SPRITE_LAYOUT, spriteSheetUrl } from '../../art/sprites'

/** How long one loop of an idle or walk row takes, in milliseconds (4 frames). */
const LOOP_MS = 800

export const SpriteFigure = (props: { layers: SpriteLayer[]; row: string; once?: boolean; durationMs?: number; fit?: boolean }) => {
  const { layers, row, once = false, durationMs = LOOP_MS, fit = false } = props
  return (
    // The key names every layer, so when any layer changes (a new skin tone, other armor) the whole
    // figure is built again and every layer's animation starts together. Without it React would
    // rebuild only the changed layer, which then plays out of step with the rest (the head bobbing
    // while the hair stood still, n saw on the Hero looks page).
    <div key={figureKey(layers)} className="gear-figure sprite-figure" aria-hidden="true">
      {layers.map((layer) => (
        <div key={layerKey(layer)} className="sprite-layer" style={{ ...layerStyle(layer, row, once, durationMs), ...layerPlace(layer, fit) }} />
      ))}
    </div>
  )
}

/** One name for a whole stack of layers, like "body-male-tan|hair-bob-teal": it changes when any layer does. */
export const figureKey = (layers: readonly SpriteLayer[]): string => {
  return layers.map(layerKey).join('|')
}

/** One layer's name, like "heroArmor-plate-armor" or "heroArmor-plate-armor@sapphire". */
const layerKey = (layer: SpriteLayer): string => {
  return `${layer.kind}-${layer.id ?? ''}`
}

/** The sheet, cut to the row, and the animation's length and repeats. */
const layerStyle = (layer: SpriteLayer, row: string, once: boolean, durationMs: number): CSSProperties => {
  const { size, positionY } = sheetCut(layer, row)
  return {
    backgroundImage: `url('${spriteSheetUrl(layer.kind, layer.id)}')`,
    backgroundSize: size,
    backgroundPositionY: positionY,
    ...animationStyle(once, durationMs),
  }
}

/**
 * Where the layer sits in the figure: filling it (the CSS default, inset 0), or, for a sheet with
 * bigger frames, that much bigger and stood on the same bottom-middle spot (see oversizeBox).
 * Only right and bottom are cleared here (not the inset shorthand), as React warns when a style
 * mixes a shorthand with its own parts.
 */
const layerPlace = (layer: SpriteLayer, fit: boolean): CSSProperties => {
  const scale = frameScaleOf(SPRITE_LAYOUT, layer.kind, layer.id)
  if (fit || scale === 1) return {}
  return { right: 'auto', bottom: 'auto', ...oversizeBox(scale) }
}

/** How big the sheet is drawn (4 frames wide, one row tall per row) and how far down the row is. */
const sheetCut = (layer: SpriteLayer, row: string): { size: string; positionY: string } => {
  // An enemy's rows can include extras for its special move (the dragon's "breathe", see rowsOf).
  const rows = rowsOf(SPRITE_LAYOUT, layer.kind, layer.id)
  // A row the sheet doesn't have (like an enemy asked to "walk") falls back to its first row (idle).
  const rowIndex = Math.max(0, rows.indexOf(row))
  return { size: `${SPRITE_LAYOUT.framesPerRow * 100}% ${rows.length * 100}%`, positionY: rowPositionY(rowIndex, rows.length) }
}

/** How long one play of the row takes, and whether it plays once or loops. */
const animationStyle = (once: boolean, durationMs: number): CSSProperties => {
  return { animationDuration: `${durationMs}ms`, animationIterationCount: once ? 1 : 'infinite' }
}

/**
 * The CSS background-position-y that shows one row of a sheet with `rowCount` rows. As a
 * percentage, 0% lines up the top row and 100% the bottom one, so the rows in between are
 * spread evenly. A sheet with one row is always at 0%.
 */
export const rowPositionY = (rowIndex: number, rowCount: number): string => {
  return rowCount > 1 ? `${(rowIndex / (rowCount - 1)) * 100}%` : '0%'
}

/** True when a sheet exists for this enemy kind (every kind has one; this guards against a new kind with no sheet yet). */
export const hasEnemySheet = (kind: string): boolean => {
  return (SPRITE_LAYOUT.enemies as string[]).includes(kind)
}
