/**
 * The sheet ids for a hero's look (src/config/heroLooks.ts).
 *
 * A hero is drawn from their own sheets, stacked like paper cut-outs:
 * - a bald body for their gender and skin tone: kind 'body', id "<gender>-<skin>" (body/male-pale.png),
 * - their armor with no helmet or hood: kind 'heroArmor', the armor's id (hero-armor/plate-armor.png),
 * - their hair on top: kind 'hair', id "<style>-<color>" (hair/bob-teal.png),
 * - and the weapon in their hand, the same sheet troops use (weapons/<id>.png).
 * The sheets are drawn by scripts/draw-sprite-sheets.mjs (scripts/sprites/body.mjs and hair.mjs).
 */
import { HAIR_COLOR_IDS, HAIR_STYLE_IDS, HERO_GENDERS, SKIN_TONE_IDS, type HairColor, type HairStyle, type HeroGender, type SkinTone } from '../config/heroLooks'

/** The id of a hero's body sheet, like "female-tan" (kind 'body', body/female-tan.png). */
export const heroBodySheetId = (gender: HeroGender, skin: SkinTone): string => {
  return `${gender}-${skin}`
}

/** The id of a hair sheet, like "bob-teal" (kind 'hair', hair/bob-teal.png). */
export const hairSheetId = (style: HairStyle, color: HairColor): string => {
  return `${style}-${color}`
}

/** Every hero body sheet id: one per gender and skin tone. */
export const allHeroBodySheetIds = (): string[] => {
  return HERO_GENDERS.flatMap((gender) => SKIN_TONE_IDS.map((skin) => heroBodySheetId(gender, skin)))
}

/** Every hair sheet id: one per style and color (any style can be any color). */
export const allHairSheetIds = (): string[] => {
  return HAIR_STYLE_IDS.flatMap((style) => HAIR_COLOR_IDS.map((color) => hairSheetId(style, color)))
}
