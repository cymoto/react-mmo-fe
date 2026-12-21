import { describe, expect, it } from 'vitest'
import { createNewGame } from './gameState'
import { gearBonus, gearPrice, GEAR, GEAR_IDS, meetsNeeds, physicalDefense } from './gear'
import { makeTestAdventurer } from './testAdventurer'

describe('the gear list', () => {
  it('has weapons and armor, and every item has a price above 0', () => {
    const slots = new Set(GEAR_IDS.map((id) => GEAR[id].slot))
    expect(slots).toEqual(new Set(['weapon', 'armor']))
    for (const id of GEAR_IDS) {
      expect(GEAR[id].price).toBeGreaterThan(0)
    }
  })
})

describe('meetsNeeds', () => {
  it('is true when every needed stat is high enough', () => {
    const strong = makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, strength: 3 } })
    expect(meetsNeeds(strong, 'short-sword')).toBe(true)
  })

  it('is false when a needed stat is too low', () => {
    expect(meetsNeeds(makeTestAdventurer(), 'short-sword')).toBe(false)
  })

  it('is true for items that need nothing', () => {
    expect(meetsNeeds(makeTestAdventurer(), 'wooden-club')).toBe(true)
  })
})

describe('gearPrice', () => {
  it('is the listed price with no Charisma', () => {
    expect(gearPrice(createNewGame(0), 'short-sword')).toBe(GEAR['short-sword'].price)
  })

  it('takes the best Charisma discount off', () => {
    const charmer = makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, charisma: 10 } })
    const game = { ...createNewGame(0), adventurers: [charmer] }
    expect(gearPrice(game, 'short-sword')).toBe(Math.round(GEAR['short-sword'].price * 0.9))
  })
})

describe('gearBonus', () => {
  it('adds up one kind of bonus from the weapon and the armor', () => {
    const adventurer = makeTestAdventurer({ gear: { weapon: 'oak-staff', armor: 'mage-robe' } })
    expect(gearBonus(adventurer, 'spellPower')).toBe(
      (GEAR['oak-staff'].bonus.spellPower ?? 0) + (GEAR['mage-robe'].bonus.spellPower ?? 0),
    )
  })

  it('is 0 with nothing equipped', () => {
    expect(gearBonus(makeTestAdventurer(), 'attack')).toBe(0)
  })
})

describe('physicalDefense', () => {
  it('is Toughness plus the armor bonus from gear', () => {
    const adventurer = makeTestAdventurer({
      stats: { ...makeTestAdventurer().stats, toughness: 4 },
      gear: { weapon: null, armor: 'padded-vest' },
    })
    expect(physicalDefense(adventurer)).toBe(4 + (GEAR['padded-vest'].bonus.armor ?? 0))
  })
})
