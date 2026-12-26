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
 * Custom sheets win over the placeholders (see src/ui/art/sprites.ts).
 *
 * A layer with a tint (tiered gear, like a Sapphire plate armor) is drawn grey,
 * with a second div right above it filled with the tint color and cut to the
 * layer's own pixels by a mask of the same sheet (see src/ui/art/tint.ts). The
 * mask slides through the frames in step with the sheet, so the color follows
 * the animation. Layers above (the hair over the armor) aren't tinted.
 */
import { Fragment, type CSSProperties } from 'react'
import type { SpriteLayer } from '../../../sprites/unitSprites'
import { rowsOf } from '../../../sprites/spriteSheets'
import { SPRITE_LAYOUT, spriteSheetUrl } from '../../art/sprites'
import { TINT_FILTER, tintMaskStyle } from '../../art/tint'

/** How long one loop of an idle or walk row takes, in milliseconds (4 frames). */
const LOOP_MS = 800

export function SpriteFigure({ layers, row, once = false, durationMs = LOOP_MS }: { layers: SpriteLayer[]; row: string; once?: boolean; durationMs?: number }) {
  return (
    // The key names every layer, so when any layer changes (a new skin tone, other armor) the whole
    // figure is built again and every layer's animation starts together. Without it React would
    // rebuild only the changed layer, which then plays out of step with the rest (the head bobbing
    // while the hair stood still, n saw on the Hero looks page).
    <div key={figureKey(layers)} className="gear-figure sprite-figure" aria-hidden="true">
      {layers.map((layer) => (
        // A Fragment groups the layer and its tint (if any) without adding an element to the page.
        <Fragment key={layerKey(layer)}>
          <div className="sprite-layer" style={layerStyle(layer, row, once, durationMs)} />
          {layer.tint && <div className="sprite-layer sprite-tint" style={tintStyle(layer, layer.tint, row, once, durationMs)} />}
        </Fragment>
      ))}
    </div>
  )
}

/** One name for a whole stack of layers, like "body-male-tan|hair-bob-teal": it changes when any layer does. */
export function figureKey(layers: readonly SpriteLayer[]): string {
  return layers.map(layerKey).join('|')
}

/** One layer's name, like "heroArmor-plate-armor" or "heroArmor-plate-armor-#1d48b8" when it's tinted. */
function layerKey(layer: SpriteLayer): string {
  return [layer.kind, layer.id ?? '', layer.tint].filter((part) => part !== undefined).join('-')
}

/** The sheet, cut to the row, and the animation's length and repeats. A tinted layer is drawn grey (its tint goes on top). */
function layerStyle(layer: SpriteLayer, row: string, once: boolean, durationMs: number): CSSProperties {
  const { size, positionY } = sheetCut(layer, row)
  return {
    backgroundImage: `url('${spriteSheetUrl(layer.kind, layer.id)}')`,
    backgroundSize: size,
    backgroundPositionY: positionY,
    ...(layer.tint ? { filter: TINT_FILTER } : {}),
    ...animationStyle(once, durationMs),
  }
}

/**
 * The tint over a layer: the tint color, masked by the same sheet cut the same way. Its
 * animation (sprite-mask-frames in shared/sprites.css) slides the mask like sprite-frames slides the
 * sheet; the row's height is passed in as the CSS variable --row-y for it to use.
 */
function tintStyle(layer: SpriteLayer, tint: string, row: string, once: boolean, durationMs: number): CSSProperties {
  const { size, positionY } = sheetCut(layer, row)
  return {
    ...tintMaskStyle(spriteSheetUrl(layer.kind, layer.id), tint),
    maskSize: size,
    WebkitMaskSize: size,
    maskPosition: `0% ${positionY}`,
    WebkitMaskPosition: `0% ${positionY}`,
    ['--row-y' as string]: positionY,
    ...animationStyle(once, durationMs),
  }
}

/** How big the sheet is drawn (4 frames wide, one row tall per row) and how far down the row is. */
function sheetCut(layer: SpriteLayer, row: string): { size: string; positionY: string } {
  // An enemy's rows can include extras for its special move (the dragon's "breathe", see rowsOf).
  const rows = rowsOf(SPRITE_LAYOUT, layer.kind, layer.id)
  // A row the sheet doesn't have (like an enemy asked to "walk") falls back to its first row (idle).
  const rowIndex = Math.max(0, rows.indexOf(row))
  return { size: `${SPRITE_LAYOUT.framesPerRow * 100}% ${rows.length * 100}%`, positionY: rowPositionY(rowIndex, rows.length) }
}

/** How long one play of the row takes, and whether it plays once or loops. */
function animationStyle(once: boolean, durationMs: number): CSSProperties {
  return { animationDuration: `${durationMs}ms`, animationIterationCount: once ? 1 : 'infinite' }
}

/**
 * The CSS background-position-y that shows one row of a sheet with `rowCount` rows. As a
 * percentage, 0% lines up the top row and 100% the bottom one, so the rows in between are
 * spread evenly. A sheet with one row is always at 0%.
 */
export function rowPositionY(rowIndex: number, rowCount: number): string {
  return rowCount > 1 ? `${(rowIndex / (rowCount - 1)) * 100}%` : '0%'
}

/** True when a sheet exists for this enemy kind (every kind has one; this guards against a new kind with no sheet yet). */
export function hasEnemySheet(kind: string): boolean {
  return (SPRITE_LAYOUT.enemies as string[]).includes(kind)
}
