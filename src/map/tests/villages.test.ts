import { describe, expect, it } from 'vitest'
import { buildingCost, newVillage, villageRates } from '../villages'

describe('villages', () => {
  it('a new village has no buildings, nothing stored and no stockpile set', () => {
    const village = newVillage('v1', 'Ashford')
    expect(village.name).toBe('Ashford')
    expect(Object.values(village.buildings).every((count) => count === 0)).toBe(true)
    expect(Object.values(village.stored).every((amount) => amount === 0)).toBe(true)
    expect(Object.values(village.stockpile).every((amount) => amount === 0)).toBe(true)
  })

  it('makes what its buildings make, each second', () => {
    const village = { ...newVillage('v1', 'Ashford'), buildings: { ...newVillage('v1', 'x').buildings, copperMine: 2, fletcher: 3 } }
    const rates = villageRates(village)
    expect(rates.copper).toBe(2)
    expect(rates.arrows).toBeCloseTo(0.3)
    expect(rates.gunpowder).toBe(0)
  })

  it('a garrison makes nothing', () => {
    const village = { ...newVillage('v1', 'Ashford'), buildings: { ...newVillage('v1', 'x').buildings, garrison: 4 } }
    expect(Object.values(villageRates(village)).every((rate) => rate === 0)).toBe(true)
  })

  it('each building costs 15% more than the last of its kind in the same village', () => {
    const village = newVillage('v1', 'Ashford')
    expect(buildingCost(village, 'copperMine')).toBe(10_000)
    const withTwo = { ...village, buildings: { ...village.buildings, copperMine: 2 } }
    expect(buildingCost(withTwo, 'copperMine')).toBe(13_225)
    expect(buildingCost(withTwo, 'fletcher')).toBe(10_000)
  })
})
