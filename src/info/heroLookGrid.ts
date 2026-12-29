/**
 * The Hero looks page's grid (Info tab): for one gender and one skin tone, every hair
 * style (one row each) in every hair color (one column each). It reads the lists from
 * src/config/heroLooks.ts, so a new style or color shows up here by itself.
 */
import { HAIR_COLOR_IDS, HAIR_COLORS, HAIR_STYLES, hairStylesFor, type HairColor, type HairStyle, type HeroGender, type SkinTone } from '../config/heroLooks'
import type { HeroLook } from '../heroes/heroLook'

/** One square of the grid: a hair color and the whole look it makes. */
export interface HeroLookCell {
  color: HairColor
  /** The color's name, like "Teal". */
  name: string
  look: HeroLook
}

/** One row of the grid: a hair style in every color. */
export interface HeroLookRow {
  style: HairStyle
  /** The style's name, like "Ponytail". */
  name: string
  cells: HeroLookCell[]
}

/** Every hair style for this gender, each in every color, all with this skin tone. */
export const heroLookGrid = (gender: HeroGender, skin: SkinTone): HeroLookRow[] => {
  return hairStylesFor(gender).map((style) => ({
    style,
    name: HAIR_STYLES[style].name,
    cells: HAIR_COLOR_IDS.map((color) => lookCell(gender, skin, style, color)),
  }))
}

/** One square: the look made of these four picks. */
const lookCell = (gender: HeroGender, skin: SkinTone, style: HairStyle, color: HairColor): HeroLookCell => {
  return { color, name: HAIR_COLORS[color].name, look: { gender, skin, hair: style, hairColor: color } }
}
