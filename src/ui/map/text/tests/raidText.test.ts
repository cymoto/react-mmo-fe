import { describe, expect, it } from 'vitest'
import { testVillage } from '../../../../map/tests/testMap'
import { defenseText, garrisonRaidText, unguardedRaidText } from '../raidText'

const unguarded = testVillage()
const garrisoned = testVillage({ garrison: 1 }, { garrisonLevel: 1 })

describe('the raid lines on a village’s panels', () => {
  it('gives an unguarded village’s raid chances and what a raid takes', () => {
    expect(unguardedRaidText(unguarded)).toBe(
      'Raid chance: 10% each time its convoy leaves, 10% for each convoy. With no troops, a raid takes everything stored here and a robbed convoy loses its load. A garrison can hire troops to stop them.',
    )
  })

  it('gives a garrisoned village’s (lower) raid chances', () => {
    expect(garrisonRaidText(garrisoned)).toBe('Raid chance: 8% on the village each time its convoy leaves, 8% for each convoy.')
  })

  it('says how often the troops at home beat off a raid', () => {
    expect(defenseText(garrisoned)).toBe('The troops at home beat off a raid by themselves 0% of the time. Otherwise you fight it from your Mail.')
  })
})
