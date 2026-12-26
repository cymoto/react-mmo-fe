import { describe, expect, it } from 'vitest'
import { describeStatNeeds, isStatName, maxDivinity, maxHp, maxMp, meetsStatNeeds, STAT_NAMES, statTotal, withStatBonus, type Stats } from '../stats'

/** Stats where every stat is the same number, to keep tests short. */
function allStats(value: number): Stats {
  return {
    strength: value,
    intelligence: value,
    agility: value,
    wisdom: value,
    faith: value,
    toughness: value,
  }
}

describe('stat names', () => {
  it('has the six stats (Charisma is out for now)', () => {
    expect(STAT_NAMES).toEqual(['strength', 'intelligence', 'agility', 'wisdom', 'faith', 'toughness'])
  })
})

describe('statTotal', () => {
  it('adds up every stat', () => {
    expect(statTotal(allStats(3))).toBe(18)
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

describe('isStatName', () => {
  it('is true for each of the six stats', () => {
    for (const name of STAT_NAMES) expect(isStatName(name)).toBe(true)
  })

  it('is false for anything else, Charisma included', () => {
    expect(isStatName('luck')).toBe(false)
    expect(isStatName('charisma')).toBe(false)
    expect(isStatName('')).toBe(false)
  })
})

describe('meetsStatNeeds', () => {
  it('is true when every needed stat is at least as high as asked', () => {
    expect(meetsStatNeeds({ ...allStats(1), strength: 3 }, { strength: 3 })).toBe(true)
    expect(meetsStatNeeds({ ...allStats(1), strength: 4 }, { strength: 3 })).toBe(true)
  })

  it('is false when any needed stat is too low', () => {
    expect(meetsStatNeeds({ ...allStats(1), strength: 3 }, { strength: 3, toughness: 2 })).toBe(false)
  })

  it('is true when nothing is needed', () => {
    expect(meetsStatNeeds(allStats(0), {})).toBe(true)
  })
})

describe('describeStatNeeds', () => {
  it('names each needed stat and its lowest value, in the order written', () => {
    expect(describeStatNeeds({ intelligence: 3, agility: 2 })).toBe('Intelligence 3, Agility 2')
  })

  it('is empty when nothing is needed', () => {
    expect(describeStatNeeds({})).toBe('')
  })
})

describe('withStatBonus', () => {
  it('adds each stat’s bonus, leaving the stats with none as they are', () => {
    expect(withStatBonus(allStats(5), { strength: 2, faith: -1 })).toEqual({ ...allStats(5), strength: 7, faith: 4 })
  })

  it('never takes a stat below 0', () => {
    expect(withStatBonus(allStats(1), { agility: -4 }).agility).toBe(0)
  })
})
