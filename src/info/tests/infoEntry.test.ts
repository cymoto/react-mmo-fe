import { describe, expect, it } from 'vitest'
import { capitalize, priceFact, spellNames } from '../infoEntry'

describe('shared encyclopedia wording', () => {
  it('writes a price in coins', () => {
    expect(priceFact(10_000)).toBe('Price: 1 silver')
    expect(priceFact(0)).toBe('Price: 0 copper')
  })

  it('lists spells by name, with commas between', () => {
    expect(spellNames(['heal', 'barrier'])).toBe('Heal, Barrier')
    expect(spellNames([])).toBe('')
  })

  it('makes only the first letter a capital', () => {
    expect(capitalize('adds 3 attack')).toBe('Adds 3 attack')
    expect(capitalize('')).toBe('')
  })
})
