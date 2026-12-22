import { describe, expect, it } from 'vitest'
import { emptyResources } from '../resources'
import { defenseChance, roadRaidChance, villageRaidChance } from '../raids'
import { withMood } from '../villageMoods'
import { testVillage } from './testMap'

/** A village with this many garrisons and nothing else. */
const withGarrisons = (garrison: number) => testVillage({ garrison })

/** A village with this many arrows stored. */
const storing = (arrows: number) => testVillage({}, { stored: { ...emptyResources(), arrows } })

describe('raid chances', () => {
  it('a village with no garrison has a 10% chance of a raid each convoy time, and its road 10% per convoy', () => {
    expect(villageRaidChance(testVillage())).toBeCloseTo(0.1)
    expect(roadRaidChance(testVillage())).toBeCloseTo(0.1)
  })

  it('each garrison cuts both chances by a fifth', () => {
    expect(villageRaidChance(withGarrisons(1))).toBeCloseTo(0.08)
    expect(roadRaidChance(withGarrisons(2))).toBeCloseTo(0.064)
  })

  it('a grateful village is raided half as often, and so is its road', () => {
    const grateful = withMood(testVillage(), 'grateful', 0)
    expect(villageRaidChance(grateful)).toBeCloseTo(0.05)
    expect(roadRaidChance(grateful)).toBeCloseTo(0.05)
  })

  it('a bandit camp makes the road riskier but not the village itself', () => {
    const camped = testVillage({}, { banditCamp: true })
    expect(villageRaidChance(camped)).toBeCloseTo(villageRaidChance(testVillage()))
    expect(roadRaidChance(camped)).toBeGreaterThan(roadRaidChance(testVillage()))
  })
})

describe('beating off a raid', () => {
  it('works 20% of the time, plus 1% per 100 items stored, up to 80%', () => {
    expect(defenseChance(testVillage())).toBeCloseTo(0.2)
    expect(defenseChance(storing(500))).toBeCloseTo(0.25)
    expect(defenseChance(storing(100_000))).toBeCloseTo(0.8)
  })

  it('only counts whole hundreds of items', () => {
    expect(defenseChance(storing(199))).toBeCloseTo(0.21)
  })

  it('counts every 100 copper stored as one item', () => {
    const rich = testVillage({}, { stored: { ...emptyResources(), copper: 10_000 } })
    expect(defenseChance(rich)).toBeCloseTo(0.21)
  })
})
