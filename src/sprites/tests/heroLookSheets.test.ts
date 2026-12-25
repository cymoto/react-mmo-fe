import { describe, expect, it } from 'vitest'
import { HAIR_COLOR_IDS, HAIR_STYLE_IDS, SKIN_TONE_IDS } from '../../config/heroLooks'
import { allHairSheetIds, allHeroBodySheetIds, hairSheetId, heroBodySheetId } from '../heroLookSheets'

describe('heroBodySheetId', () => {
  it('is the gender and the skin tone', () => {
    expect(heroBodySheetId('male', 'pale')).toBe('male-pale')
    expect(heroBodySheetId('female', 'brown')).toBe('female-brown')
  })
})

describe('hairSheetId', () => {
  it('is the style and the color', () => {
    expect(hairSheetId('bob', 'teal')).toBe('bob-teal')
    expect(hairSheetId('middle-part', 'blonde')).toBe('middle-part-blonde')
  })
})

describe('every hero look sheet', () => {
  it('has one body per gender and skin tone', () => {
    expect(allHeroBodySheetIds()).toHaveLength(2 * SKIN_TONE_IDS.length)
    expect(allHeroBodySheetIds()).toContain('female-tan')
  })

  it('has one hair sheet per style and color, none twice', () => {
    const ids = allHairSheetIds()
    expect(ids).toHaveLength(HAIR_STYLE_IDS.length * HAIR_COLOR_IDS.length)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
