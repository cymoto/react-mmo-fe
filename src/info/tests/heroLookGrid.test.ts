import { describe, expect, it } from 'vitest'
import { HAIR_COLOR_IDS, hairStylesFor } from '../../config/heroLooks'
import { heroLookGrid } from '../heroLookGrid'

describe('heroLookGrid', () => {
  it('has one row per hair style for that gender, in the config order', () => {
    expect(heroLookGrid('male', 'pale').map((row) => row.style)).toEqual(hairStylesFor('male'))
    expect(heroLookGrid('female', 'pale').map((row) => row.style)).toEqual(hairStylesFor('female'))
  })

  it('has one cell per hair color in every row: 24 looks for men, 40 for women (8 colors)', () => {
    for (const row of heroLookGrid('female', 'tan')) expect(row.cells.map((cell) => cell.color)).toEqual(HAIR_COLOR_IDS)
    expect(heroLookGrid('male', 'tan').flatMap((row) => row.cells)).toHaveLength(24)
    expect(heroLookGrid('female', 'tan').flatMap((row) => row.cells)).toHaveLength(40)
  })

  it('every cell is the look for its gender, skin, row style and column color', () => {
    const row = heroLookGrid('female', 'brown')[1]
    expect(row.cells[0].look).toEqual({ gender: 'female', skin: 'brown', hair: row.style, hairColor: row.cells[0].color })
  })

  it('names each style and color for the labels', () => {
    const row = heroLookGrid('male', 'pale')[0]
    expect(row.name).toBe('Short')
    expect(row.cells[0].name).toBe('Pink')
  })
})
