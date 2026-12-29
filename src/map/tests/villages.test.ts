import { describe, expect, it } from 'vitest'
import { DEFAULT_ESCORT } from '../../config/garrison'
import { TROOP_KINDS } from '../../config/troops'
import { buildingCost, newVillage, produce, villageRates, withNothingStored, withOneMore } from '../villages'
import { emptyResources } from '../resources'
import { testVillage, withBuildings } from './testMap'

describe('a new village', () => {
  // (So none of the hospitals and community centers either.)
  it('has no buildings, nothing stored, no stockpile set, no mood and no bandit camp', () => {
    const village = newVillage('v1', 'Ashford')
    expect(village.id).toBe('v1')
    expect(village.name).toBe('Ashford')
    expect(Object.values(village.buildings).every((count) => count === 0)).toBe(true)
    expect(Object.values(village.stored).every((amount) => amount === 0)).toBe(true)
    expect(Object.values(village.stockpile).every((amount) => amount === 0)).toBe(true)
    expect(village.mood).toBeNull()
    expect(village.banditCamp).toBe(false)
  })

  it('sends 1 of each troop with every convoy by default (n asked); a convoy takes what is at home, up to this', () => {
    expect(newVillage('v1', 'Ashford').escort).toEqual(DEFAULT_ESCORT)
    for (const kind of TROOP_KINDS) expect(DEFAULT_ESCORT[kind]).toBe(1)
  })
})

describe('villageRates', () => {
  it('makes what its buildings make, each second', () => {
    const rates = villageRates(testVillage({ copperMine: 2, fletcher: 3 }))
    expect(rates.copper).toBe(2)
    expect(rates.arrows).toBeCloseTo(0.3)
    expect(rates.gunpowder).toBe(0)
  })

  it('a garrison, a stable, a hospital or a community center makes nothing', () => {
    const village = testVillage({ garrison: 4, stable: 2, hospital: 3, communityCenter: 5 })
    expect(Object.values(villageRates(village)).every((rate) => rate === 0)).toBe(true)
  })
})

describe('buildingCost', () => {
  // The price only rises with buildings in its own village: buying in one never raises another.
  it('each building costs 15% more than the last of its kind in the same village', () => {
    const village = testVillage()
    expect(buildingCost(village, 'copperMine')).toBe(10_000)
    const withTwo = withBuildings(village, { copperMine: 2 })
    expect(buildingCost(withTwo, 'copperMine')).toBe(13_225)
    expect(buildingCost(withTwo, 'fletcher')).toBe(50_000)
  })

  it('garrisons and stables double in price with each one already in the village', () => {
    const village = testVillage()
    expect(buildingCost(village, 'garrison')).toBe(100_000)
    expect(buildingCost(withBuildings(village, { garrison: 1 }), 'garrison')).toBe(200_000)
    expect(buildingCost(withBuildings(village, { garrison: 3 }), 'garrison')).toBe(800_000)
    expect(buildingCost(withBuildings(village, { stable: 2 }), 'stable')).toBe(300_000)
  })
})

describe('hospitals and community centers', () => {
  it('each starts at 3 gold and costs 15% more for each one already in the village', () => {
    const village = testVillage()
    // 1 gold is 100 silver = 10,000 bronze = 1,000,000 copper.
    expect(buildingCost(village, 'hospital')).toBe(3_000_000)
    expect(buildingCost(village, 'communityCenter')).toBe(3_000_000)
    expect(buildingCost(withBuildings(village, { hospital: 1 }), 'hospital')).toBe(3_450_000)
    expect(buildingCost(withBuildings(village, { communityCenter: 2 }), 'communityCenter')).toBe(3_967_500)
  })
})

// n: a farm makes food and an apothecary makes medicine. Nothing uses them yet.
describe('farms and apothecaries', () => {
  it('a farm makes 0.1 food a second and an apothecary 0.05 medicine a second', () => {
    const rates = villageRates(testVillage({ farm: 2, apothecary: 3 }))
    expect(rates.food).toBeCloseTo(0.2)
    expect(rates.medicine).toBeCloseTo(0.15)
  })

  it('the first farm is 5 silver and the first apothecary 7.5 silver, each 15% more for each one already there', () => {
    const village = testVillage()
    // 1 silver is 10,000 copper.
    expect(buildingCost(village, 'farm')).toBe(50_000)
    expect(buildingCost(village, 'apothecary')).toBe(75_000)
    expect(buildingCost(withBuildings(village, { farm: 1 }), 'farm')).toBe(57_500)
    expect(buildingCost(withBuildings(village, { apothecary: 1 }), 'apothecary')).toBe(86_250)
  })

  it('food and medicine build up in the village store like arrows', () => {
    const after = produce(testVillage({ farm: 1, apothecary: 1 }), 100)
    expect(after.stored.food).toBeCloseTo(10)
    expect(after.stored.medicine).toBeCloseTo(5)
  })
})

describe('withOneMore', () => {
  it('is the village with one more of that building, to see what building it would change', () => {
    const village = testVillage({ garrison: 1 })
    expect(withOneMore(village, 'garrison').buildings.garrison).toBe(2)
    expect(withOneMore(village, 'garrison').buildings.stable).toBe(village.buildings.stable)
    expect(village.buildings.garrison).toBe(1)
  })
})

describe('produce', () => {
  it('adds what the village makes over that many seconds to what it has stored', () => {
    const after = produce(testVillage({ copperMine: 2, fletcher: 1 }), 30)
    expect(after.stored.copper).toBe(60)
    expect(after.stored.arrows).toBeCloseTo(3)
  })

  it('gives back the same village when no time passed', () => {
    const village = testVillage({ copperMine: 1 })
    expect(produce(village, 0)).toBe(village)
    expect(produce(village, -5)).toBe(village)
  })
})

describe('withNothingStored', () => {
  it('empties what the village has stored and keeps everything else', () => {
    const village = testVillage({ copperMine: 2 }, { stored: { ...emptyResources(), copper: 40, arrows: 3 } })
    expect(withNothingStored(village)).toEqual({ ...village, stored: emptyResources() })
  })
})
