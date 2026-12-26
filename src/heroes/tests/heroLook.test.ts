/**
 * Tests for heroes' looks (see ../heroLook.ts).
 */
import { describe, expect, it } from 'vitest'
import { DEFAULT_HERO_LOOK, isHeroLook, rollHeroLook, type HeroLook } from '../heroLook'
import { SeededDice } from '../../core/random'
import { HAIR_COLOR_IDS, HAIR_STYLE_IDS, HAIR_STYLES, HERO_GENDERS, SKIN_TONE_IDS } from '../../config/heroLooks'

/** The looks rolled from seeds 1 to `count`, one fresh dice each. */
function looksFromSeeds(count: number): HeroLook[] {
  return Array.from({ length: count }, (_, i) => rollHeroLook(new SeededDice(i + 1)))
}

describe('rollHeroLook', () => {
  it('rolls a valid look whose hair style suits the gender', () => {
    for (const look of looksFromSeeds(200)) {
      expect(isHeroLook(look)).toBe(true)
      expect(HAIR_STYLES[look.hair].gender).toBe(look.gender)
    }
  })

  it('rolls every gender, skin tone, hair style and hair color over many seeds', () => {
    const looks = looksFromSeeds(500)
    const seen = (part: keyof HeroLook) => new Set(looks.map((look) => look[part]))
    expect(seen('gender')).toEqual(new Set(HERO_GENDERS))
    expect(seen('skin')).toEqual(new Set(SKIN_TONE_IDS))
    expect(seen('hair')).toEqual(new Set(HAIR_STYLE_IDS))
    expect(seen('hairColor')).toEqual(new Set(HAIR_COLOR_IDS))
  })

  it('rolls the same look from the same seed', () => {
    expect(rollHeroLook(new SeededDice(42))).toEqual(rollHeroLook(new SeededDice(42)))
  })
})

describe('isHeroLook', () => {
  it('accepts the default look', () => {
    expect(isHeroLook(DEFAULT_HERO_LOOK)).toBe(true)
  })

  it('rejects a hair style for the other gender', () => {
    expect(isHeroLook({ gender: 'male', skin: 'tan', hair: 'ponytail', hairColor: 'red' })).toBe(false)
  })

  it('rejects unknown ids, missing parts and things that are not looks', () => {
    expect(isHeroLook({ gender: 'male', skin: 'green', hair: 'short', hairColor: 'red' })).toBe(false)
    expect(isHeroLook({ gender: 'male', skin: 'tan', hair: 'short', hairColor: 'plaid' })).toBe(false)
    expect(isHeroLook({ gender: 'other', skin: 'tan', hair: 'short', hairColor: 'red' })).toBe(false)
    expect(isHeroLook({ gender: 'male', skin: 'tan', hair: 'short' })).toBe(false)
    expect(isHeroLook({ gender: 'male', skin: 'tan', hair: 'toString', hairColor: 'red' })).toBe(false)
    expect(isHeroLook(null)).toBe(false)
    expect(isHeroLook('pretty')).toBe(false)
  })
})

describe('blue hair (n asked, Dec 26)', () => {
  it('is a hair color the character maker offers and the inn can roll', () => {
    expect(HAIR_COLOR_IDS).toContain('blue')
    const seen = new Set(Array.from({ length: 400 }, (_, seed) => rollHeroLook(new SeededDice(seed + 1)).hairColor))
    expect(seen.has('blue')).toBe(true)
  })
})
