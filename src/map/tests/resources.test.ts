import { describe, expect, it } from 'vitest'
import {
  addResources,
  addSupplies,
  emptyResources,
  emptySupplies,
  excessOver,
  hasAnySupplies,
  isEmpty,
  storedItems,
  suppliesGained,
  takeSupplies,
} from '../resources'

describe('resources', () => {
  it('starts with none of anything', () => {
    expect(emptyResources()).toEqual({ copper: 0, gunpowder: 0, arrows: 0, reverence: 0, crystals: 0 })
    expect(emptySupplies()).toEqual({ gunpowder: 0, arrows: 0, reverence: 0, crystals: 0 })
  })

  it('adds two piles together', () => {
    const a = { ...emptyResources(), copper: 5, arrows: 2 }
    const b = { ...emptyResources(), copper: 1, crystals: 3 }
    expect(addResources(a, b)).toEqual({ copper: 6, gunpowder: 0, arrows: 2, reverence: 0, crystals: 3 })
  })

  it('adds two piles of supplies together', () => {
    const a = { gunpowder: 1, arrows: 2, reverence: 3, crystals: 4 }
    const b = { gunpowder: 10, arrows: 0, reverence: 5, crystals: 1 }
    expect(addSupplies(a, b)).toEqual({ gunpowder: 11, arrows: 2, reverence: 8, crystals: 5 })
  })

  it('works out the supplies gained between two moments, never below 0', () => {
    const before = { gunpowder: 5, arrows: 2, reverence: 0, crystals: 9 }
    const after = { gunpowder: 7, arrows: 2, reverence: 4, crystals: 1 }
    expect(suppliesGained(before, after)).toEqual({ gunpowder: 2, arrows: 0, reverence: 4, crystals: 0 })
  })

  it('says whether there are any supplies at all', () => {
    expect(hasAnySupplies(emptySupplies())).toBe(false)
    expect(hasAnySupplies({ ...emptySupplies(), crystals: 1 })).toBe(true)
  })

  it('says whether a pile is empty', () => {
    expect(isEmpty(emptyResources())).toBe(true)
    expect(isEmpty({ ...emptyResources(), copper: 0.5 })).toBe(false)
  })

  it('splits off the whole amount above the stockpile, keeping the stockpile and any part-made item', () => {
    const stored = { ...emptyResources(), copper: 250.6, arrows: 40.5, gunpowder: 3 }
    const stockpile = { ...emptyResources(), copper: 100, arrows: 50 }
    const { load, left } = excessOver(stored, stockpile)
    expect(load).toEqual({ copper: 150, gunpowder: 3, arrows: 0, reverence: 0, crystals: 0 })
    expect(left.copper).toBeCloseTo(100.6)
    expect(left.arrows).toBeCloseTo(40.5)
    expect(left.gunpowder).toBe(0)
  })

  it('counts stored items, with every 100 copper counting as one', () => {
    expect(storedItems({ ...emptyResources(), copper: 1_000, arrows: 30, crystals: 5 })).toBe(45)
  })

  it('can count copper in other amounts per item', () => {
    expect(storedItems({ ...emptyResources(), copper: 1_000 }, 10)).toBe(100)
  })

  it('takes the supplies (everything but copper) out of a pile', () => {
    const pile = { copper: 9, gunpowder: 1, arrows: 2, reverence: 3, crystals: 4 }
    expect(takeSupplies(pile)).toEqual({ taken: { gunpowder: 1, arrows: 2, reverence: 3, crystals: 4 }, left: { ...emptyResources(), copper: 9 } })
  })
})
