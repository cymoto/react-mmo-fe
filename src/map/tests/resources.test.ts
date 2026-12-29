import { describe, expect, it } from 'vitest'
import {
  addResources,
  addSupplies,
  emptyResources,
  emptySupplies,
  excessOver,
  hasAnySupplies,
  isEmpty,
  RESOURCE_LABELS,
  SUPPLY_KINDS,
  suppliesGained,
  takeSupplies,
} from '../resources'

describe('resources', () => {
  it('starts with none of anything', () => {
    expect(emptyResources()).toEqual({ copper: 0, gunpowder: 0, arrows: 0, reverence: 0, crystals: 0, food: 0, medicine: 0 })
    expect(emptySupplies()).toEqual({ gunpowder: 0, arrows: 0, reverence: 0, crystals: 0, food: 0, medicine: 0 })
  })

  it('adds two piles together, of resources or of supplies', () => {
    const a = { ...emptyResources(), copper: 5, arrows: 2 }
    const b = { ...emptyResources(), copper: 1, crystals: 3 }
    expect(addResources(a, b)).toEqual({ ...emptyResources(), copper: 6, arrows: 2, crystals: 3 })
    const supplyA = { gunpowder: 1, arrows: 2, reverence: 3, crystals: 4, food: 1, medicine: 0 }
    const supplyB = { gunpowder: 10, arrows: 0, reverence: 5, crystals: 1, food: 2, medicine: 3 }
    expect(addSupplies(supplyA, supplyB)).toEqual({ gunpowder: 11, arrows: 2, reverence: 8, crystals: 5, food: 3, medicine: 3 })
  })

  it('works out the supplies gained between two moments, never below 0', () => {
    const before = { ...emptySupplies(), gunpowder: 5, arrows: 2, crystals: 9, food: 3 }
    const after = { ...emptySupplies(), gunpowder: 7, arrows: 2, reverence: 4, crystals: 1, food: 5 }
    expect(suppliesGained(before, after)).toEqual({ ...emptySupplies(), gunpowder: 2, reverence: 4, food: 2 })
  })

  it('says whether there are any supplies at all, and whether a pile is empty', () => {
    expect(hasAnySupplies(emptySupplies())).toBe(false)
    expect(hasAnySupplies({ ...emptySupplies(), crystals: 1 })).toBe(true)
    expect(isEmpty(emptyResources())).toBe(true)
    expect(isEmpty({ ...emptyResources(), copper: 0.5 })).toBe(false)
  })

  it('splits off the whole amount above the stockpile, keeping the stockpile and any part-made item', () => {
    const stored = { ...emptyResources(), copper: 250.6, arrows: 40.5, gunpowder: 3 }
    const stockpile = { ...emptyResources(), copper: 100, arrows: 50 }
    const { load, left } = excessOver(stored, stockpile)
    expect(load).toEqual({ ...emptyResources(), copper: 150, gunpowder: 3 })
    expect(left.copper).toBeCloseTo(100.6)
    expect(left.arrows).toBeCloseTo(40.5)
    expect(left.gunpowder).toBe(0)
  })

  it('takes the supplies (everything but copper) out of a pile', () => {
    const pile = { copper: 9, gunpowder: 1, arrows: 2, reverence: 3, crystals: 4, food: 5, medicine: 6 }
    expect(takeSupplies(pile)).toEqual({ taken: { gunpowder: 1, arrows: 2, reverence: 3, crystals: 4, food: 5, medicine: 6 }, left: { ...emptyResources(), copper: 9 } })
  })

  // n: farms make food and apothecaries make medicine. They ride the convoys to the
  // kingdom like arrows and gunpowder (a convoy's supplies go to the kingdom), though nothing uses them yet.
  it('counts food and medicine as supplies, so convoys bring them to the kingdom', () => {
    expect(SUPPLY_KINDS).toContain('food')
    expect(SUPPLY_KINDS).toContain('medicine')
    expect(RESOURCE_LABELS.food).toBe('Food')
    expect(RESOURCE_LABELS.medicine).toBe('Medicine')
  })
})
