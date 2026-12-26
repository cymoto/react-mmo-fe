/**
 * The rules behind the Barracks amulet picker (gear/amuletPicker.ts): which tiers it
 * lists, what each tier's button offers and why it might be greyed out, and the
 * points spreader's + and − buttons.
 */
import { describe, expect, it } from 'vitest'
import { toMoney } from '../../economy/money'
import { firstAdventurer, gameWithAdventurer } from '../../heroes/tests/testGame'
import { amuletPrice } from '../amulets'
import { AMULET_KINDS, addPoint, amuletOffer, pointsLeft, removePoint, startingAmuletKind, tiersOfKind } from '../amuletPicker'

describe('amulet kinds', () => {
  it('splits the tiers into the four metals and the fifteen gems', () => {
    expect(AMULET_KINDS.map((kind) => kind.id)).toEqual(['coin', 'gem'])
    expect(tiersOfKind('coin')).toEqual(['copper', 'bronze', 'silver', 'gold'])
    expect(tiersOfKind('gem')).toHaveLength(15)
    expect(tiersOfKind('gem')[0]).toBe('onyx')
  })

  it('opens on the kind of the amulet worn, or the metals with none', () => {
    expect(startingAmuletKind(firstAdventurer(gameWithAdventurer()))).toBe('coin')
    const wearing = gameWithAdventurer({ gear: { weapon: null, armor: null, amulet: { tier: 'ruby', points: { faith: 16 } } } })
    expect(startingAmuletKind(firstAdventurer(wearing))).toBe('gem')
  })
})

describe('amuletOffer', () => {
  it('offers Buy and equip with the price when none is spare, greyed out when the player can’t pay', () => {
    const poor = gameWithAdventurer()
    expect(amuletOffer(poor, firstAdventurer(poor), 'gold')).toEqual({ tier: 'gold', choice: 'buyAndEquip', price: amuletPrice('gold'), spare: 0, reason: 'Not enough money' })
    const rich = gameWithAdventurer({}, { copper: amuletPrice('gold') })
    expect(amuletOffer(rich, firstAdventurer(rich), 'gold').reason).toBeNull()
  })

  it('offers Equip when one of that tier is spare in the stash', () => {
    const game = gameWithAdventurer({}, { copper: toMoney(0), amuletStash: ['silver', 'silver'] })
    expect(amuletOffer(game, firstAdventurer(game), 'silver')).toMatchObject({ choice: 'equip', spare: 2, reason: null })
  })

  it('says they wear it already when it’s their amulet’s tier', () => {
    const game = gameWithAdventurer({ gear: { weapon: null, armor: null, amulet: { tier: 'silver', points: { faith: 3 } } } })
    expect(amuletOffer(game, firstAdventurer(game), 'silver')).toMatchObject({ choice: 'wearing', reason: null })
  })
})

describe('the points spreader', () => {
  it('counts the points left to place', () => {
    expect(pointsLeft('silver', {})).toBe(3)
    expect(pointsLeft('silver', { strength: 2 })).toBe(1)
  })

  it('adds a point to a stat while there are points left, and no more after', () => {
    const one = addPoint('bronze', {}, 'strength')
    const two = addPoint('bronze', one, 'faith')
    expect(two).toEqual({ strength: 1, faith: 1 })
    expect(addPoint('bronze', two, 'strength')).toEqual(two)
  })

  it('takes a point away from a stat that has one, and never goes below 0', () => {
    expect(removePoint({ strength: 2 }, 'strength')).toEqual({ strength: 1 })
    expect(removePoint({ strength: 1 }, 'strength')).toEqual({})
    expect(removePoint({}, 'strength')).toEqual({})
  })
})
