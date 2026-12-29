import { describe, expect, it } from 'vitest'
import { nameList } from '../nameList'

describe('nameList', () => {
  // Names are joined the way a sentence does, and no names give an empty string.
  it.each([
    [[], ''],
    [['Mira'], 'Mira'],
    [['Mira', 'Bram'], 'Mira and Bram'],
    [['Mira', 'Bram', 'Tess'], 'Mira, Bram and Tess'],
  ])('joins %j as "%s"', (names, sentence) => {
    expect(nameList(names)).toBe(sentence)
  })
})
