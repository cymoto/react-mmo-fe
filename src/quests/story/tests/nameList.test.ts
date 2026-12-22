import { describe, expect, it } from 'vitest'
import { nameList } from '../nameList'

describe('nameList', () => {
  it('joins names the way a sentence does', () => {
    expect(nameList(['Mira'])).toBe('Mira')
    expect(nameList(['Mira', 'Bram'])).toBe('Mira and Bram')
    expect(nameList(['Mira', 'Bram', 'Tess'])).toBe('Mira, Bram and Tess')
  })

  it('gives an empty string for no names', () => {
    expect(nameList([])).toBe('')
  })
})
