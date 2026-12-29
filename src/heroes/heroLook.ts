/**
 * A hero's look: whether they're a man or a woman (each has one face), their
 * skin tone, their hair style and their hair color.
 *
 * Only heroes from the inn have a look; garrison troops, bandits and enemies
 * keep their own pictures. The inn rolls a look once, when it makes a recruit,
 * and nothing ever rolls it again. The choices themselves (and their colors)
 * live in src/config/heroLooks.ts; this file only picks from them and checks them.
 */
import type { SeededDice } from '../core/random'
import {
  HAIR_COLOR_IDS,
  HAIR_STYLE_IDS,
  HAIR_STYLES,
  HERO_GENDERS,
  SKIN_TONE_IDS,
  hairStylesFor,
  type HairColor,
  type HairStyle,
  type HeroGender,
  type SkinTone,
} from '../config/heroLooks'

/** How one hero looks. Plain data, so it saves straight into the game state. */
export interface HeroLook {
  gender: HeroGender
  skin: SkinTone
  /** Always one of the styles for their gender (see hairStylesFor). */
  hair: HairStyle
  hairColor: HairColor
}

/**
 * A fixed look for places that don't roll one, like tests.
 * Real heroes get a rolled look from the inn.
 */
export const DEFAULT_HERO_LOOK: HeroLook = { gender: 'male', skin: 'tan', hair: 'short', hairColor: 'brown' }

/**
 * Rolls a random look, every choice equally likely. The order is fixed
 * (gender, skin, hair style, hair color), because seeded dice give the same
 * numbers in the same order: swapping two rolls would change every hero.
 * The hair style is picked from the styles for the gender just rolled.
 */
export const rollHeroLook = (dice: SeededDice): HeroLook => {
  const gender = dice.pickFrom(HERO_GENDERS)
  const skin = dice.pickFrom(SKIN_TONE_IDS)
  const hair = dice.pickFrom(hairStylesFor(gender))
  const hairColor = dice.pickFrom(HAIR_COLOR_IDS)
  return { gender, skin, hair, hairColor }
}

/**
 * True when some data (say, from a save) is a whole, valid look: known ids
 * for every part, and a hair style that belongs to the gender.
 * ("value is HeroLook" tells TypeScript it can treat the value as a look after this says true.)
 */
export const isHeroLook = (value: unknown): value is HeroLook => {
  if (typeof value !== 'object' || value === null) return false
  const look = value as Record<string, unknown>
  return (
    isOneOf(look.gender, HERO_GENDERS) &&
    isOneOf(look.skin, SKIN_TONE_IDS) &&
    isOneOf(look.hair, HAIR_STYLE_IDS) &&
    HAIR_STYLES[look.hair].gender === look.gender &&
    isOneOf(look.hairColor, HAIR_COLOR_IDS)
  )
}

/** True when the value is one of the ids in the list. */
const isOneOf = <T extends string>(value: unknown, ids: readonly T[]): value is T => {
  return typeof value === 'string' && (ids as readonly string[]).includes(value)
}
