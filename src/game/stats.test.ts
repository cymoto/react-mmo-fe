import { describe, expect, it } from 'vitest'
import { maxDivinity, maxHp, maxMp, STAT_NAMES, statTotal, type Stats } from './stats'

/** Stats where every stat is the same number, to keep tests short. */
function allStats(value: number): Stats {
  return {
    strength: value,
    intelligence: value,
    agility: value,
    wisdom: value,
    faith: value,
    charisma: value,
    toughness: value,
  }
}

describe('stat names', () => {
  it('has the seven stats', () => {
    expect(STAT_NAMES).toEqual(['strength', 'intelligence', 'agility', 'wisdom', 'faith', 'charisma', 'toughness'])
  })
})

describe('statTotal', () => {
  it('adds up every stat', () => {
    expect(statTotal(allStats(3))).toBe(21)
  })
})

describe('maxHp', () => {
  it('is 10, plus 3 per Toughness, plus 1 per Strength, plus 5 per level', () => {
    const stats = { ...allStats(1), toughness: 4, strength: 2 }
    expect(maxHp(stats, 1)).toBe(10 + 12 + 2 + 5)
  })

  it('goes up with level', () => {
    expect(maxHp(allStats(1), 3)).toBe(maxHp(allStats(1), 1) + 10)
  })
})

describe('maxMp', () => {
  it('is 2 per Intelligence plus 1 per Wisdom', () => {
    const stats = { ...allStats(1), intelligence: 5, wisdom: 3 }
    expect(maxMp(stats)).toBe(13)
  })
})

describe('maxDivinity', () => {
  it('is 2 per Faith', () => {
    expect(maxDivinity({ ...allStats(1), faith: 6 })).toBe(12)
  })
})
