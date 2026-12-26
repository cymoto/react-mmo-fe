/**
 * Tinting a picture in a gear tier's color (see src/gear/gearTiers.ts), with no new picture files.
 *
 * Two things are stacked on top of each other:
 * 1. the picture itself, turned grey and a little brighter by a CSS `filter`, and
 * 2. a box filled with the tier's color, cut to the picture's own shape by a CSS
 *    `mask-image` (a mask shows the box only where the picture has pixels), and
 *    blended with `mix-blend-mode: multiply` (each color pixel is multiplied with
 *    the grey pixel under it).
 * So the picture keeps its light and dark shading, but every pixel is the tier's
 * color: a Sapphire plate armor is a blue plate armor. Copper gear has no tint and
 * is drawn exactly as before. The CSS classes are in src/ui/shared/sprites.css (search "tint").
 */
import type { CSSProperties } from 'react'
import { GEAR_TINT_BRIGHTNESS } from '../../config/gearTiers'

/** The filter that turns the picture under a tint grey (and brightens it, so the color isn't too dark). */
export const TINT_FILTER = `grayscale(1) brightness(${GEAR_TINT_BRIGHTNESS})`

/**
 * The style of the color box over a picture: the tier's color, cut to the shape of
 * `url` (the same picture or sprite sheet). `-webkit-` copies are for Safari.
 */
export function tintMaskStyle(url: string, tint: string): CSSProperties {
  const mask = `url('${url}')`
  return { backgroundColor: tint, maskImage: mask, WebkitMaskImage: mask }
}
