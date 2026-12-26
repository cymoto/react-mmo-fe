import { describe, expect, it } from 'vitest'
import { createNewGame, type GameState } from '../../core/gameState'
import type { Adventurer } from '../../heroes/adventurers'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { GEAR_IDS, gearPrice, type GearId } from '../gear'
import { gearKind, gearOfKind, kindsForSlot, slotOffer, startingKind, startingTier } from '../slotPicker'
import { subtractMoney, toMoney, type MoneyLike } from '../../economy/money'

const strong = makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, strength: 5 } })
const weak = makeTestAdventurer({ id: 'a2', name: 'Pip' })

/** A game with this adventurer, the given stash and plenty of copper unless a test says otherwise. */
function gameWith(adventurer: Adventurer, stash: GearId[] = [], copper: MoneyLike = 1_000_000): GameState {
  return { ...createNewGame(0), adventurers: [adventurer], stash, copper: toMoney(copper) }
}

describe('kindsForSlot', () => {
  it('offers melee and ranged for the weapon slot, like the armory', () => {
    expect(kindsForSlot('weapon').map((kind) => kind.id)).toEqual(['melee', 'ranged'])
  })

  it('offers light, medium, heavy and cloth for the armor slot', () => {
    expect(kindsForSlot('armor').map((kind) => kind.id)).toEqual(['light', 'medium', 'heavy', 'cloth'])
  })
})

describe('gearKind', () => {
  it('sorts weapons the way the armory does', () => {
    expect(gearKind('short-sword')).toBe('melee')
    expect(gearKind('oak-staff')).toBe('melee')
    expect(gearKind('hunting-bow')).toBe('ranged')
  })

  it('sorts armor by its weight, and robes and suits as cloth', () => {
    expect(gearKind('leather-armor')).toBe('light')
    expect(gearKind('chain-mail')).toBe('medium')
    expect(gearKind('plate-armor')).toBe('heavy')
    expect(gearKind('cleric-robes')).toBe('cloth')
    expect(gearKind('padded-vest')).toBe('cloth')
  })
})

describe('gearOfKind', () => {
  it('lists the items of one kind in the armory order', () => {
    expect(gearOfKind('heavy')).toEqual(['plate-armor'])
    expect(gearOfKind('ranged')[0]).toBe('hunting-bow')
  })

  it('puts every armory item under exactly one kind, and nothing else', () => {
    const kinds = [...kindsForSlot('weapon'), ...kindsForSlot('armor')]
    const all = kinds.flatMap((kind) => gearOfKind(kind.id))
    expect([...all].sort()).toEqual([...GEAR_IDS].sort())
  })
})

describe('gearOfKind in a tier', () => {
  it('lists that tier of each item, and leaves out clubs above copper', () => {
    expect(gearOfKind('heavy', 'sapphire')).toEqual(['plate-armor@sapphire'])
    expect(gearOfKind('melee', 'copper')).toContain('wooden-club')
    expect(gearOfKind('melee', 'gold')).not.toContain('wooden-club@gold')
    expect(gearOfKind('melee', 'gold')).toContain('dagger@gold')
  })
})

describe('startingTier', () => {
  it('opens on the tier of what they wear in that slot, or copper', () => {
    const knight = { ...strong, gear: { weapon: null, armor: 'plate-armor@ruby' as const } }
    expect(startingTier(knight, 'armor')).toBe('ruby')
    expect(startingTier(knight, 'weapon')).toBe('copper')
  })
})

describe('startingKind', () => {
  it('opens on the kind of what they wear in that slot', () => {
    const archer = { ...strong, gear: { weapon: 'hunting-bow' as const, armor: 'chain-mail' as const } }
    expect(startingKind(archer, 'weapon')).toBe('ranged')
    expect(startingKind(archer, 'armor')).toBe('medium')
  })

  it('opens on the first kind when the slot is empty', () => {
    expect(startingKind(strong, 'weapon')).toBe('melee')
    expect(startingKind(strong, 'armor')).toBe('light')
  })
})

describe('slotOffer', () => {
  it('says they are wearing it when it is in their slot', () => {
    const wearing = { ...strong, gear: { weapon: 'short-sword' as const, armor: null } }
    expect(slotOffer(gameWith(wearing), wearing, 'short-sword')).toMatchObject({ choice: 'wearing', reason: null })
  })

  it('offers Equip when a free one is in the stash', () => {
    expect(slotOffer(gameWith(strong, ['short-sword']), strong, 'short-sword')).toMatchObject({ choice: 'equip', spare: 1, reason: null })
  })

  it('offers Buy and equip, with the price, when none is free', () => {
    expect(slotOffer(gameWith(strong), strong, 'short-sword')).toMatchObject({
      choice: 'buyAndEquip',
      price: gearPrice('short-sword'),
      spare: 0,
      reason: null,
    })
  })

  it('counts a copy someone else wears as not free', () => {
    const other = { ...weak, gear: { weapon: 'short-sword' as const, armor: null } }
    const game = { ...gameWith(strong), adventurers: [strong, other] }
    expect(slotOffer(game, strong, 'short-sword').choice).toBe('buyAndEquip')
  })

  it('gives the reason when their stats are too low, whether owned or not', () => {
    expect(slotOffer(gameWith(weak, ['short-sword']), weak, 'short-sword')).toMatchObject({ choice: 'equip', reason: 'Stats too low' })
    expect(slotOffer(gameWith(weak), weak, 'short-sword')).toMatchObject({ choice: 'buyAndEquip', reason: 'Stats too low' })
  })

  it('gives the reason when buying costs more copper than you have', () => {
    const offer = slotOffer(gameWith(strong, [], subtractMoney(gearPrice('short-sword'), 1)), strong, 'short-sword')
    expect(offer).toMatchObject({ choice: 'buyAndEquip', reason: 'Not enough copper' })
  })

  it('prices a tiered item at its tier\'s price, and checks its higher needs', () => {
    expect(slotOffer(gameWith(strong), strong, 'short-sword@bronze')).toMatchObject({ price: gearPrice('short-sword@bronze'), reason: null })
    expect(slotOffer(gameWith(strong), strong, 'short-sword@gold').reason).toBe('Stats too low')
  })

  it('needs no copper to equip a free one', () => {
    expect(slotOffer(gameWith(strong, ['short-sword'], 0), strong, 'short-sword').reason).toBeNull()
  })
})
