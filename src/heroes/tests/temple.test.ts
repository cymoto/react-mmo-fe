import { describe, expect, it } from 'vitest'
import { applyAction } from '../../core/applyAction'
import { attributePointPrice, FIRST_ATTRIBUTE_POINT_PRICE, pointsAdded, respecPrice, RESPEC_PRICE_PER_LEVEL } from '../temple'
import { makeTestAdventurer } from './testAdventurer'
import { firstAdventurer, gameWithAdventurer, testAction } from './testGame'
import { subtractMoney } from '../../economy/money'

/** The test adventurer's stats: 1 in every stat. */
const baseStats = makeTestAdventurer().stats

describe('attributePointPrice', () => {
  it('starts at the first price and goes up 50% each time', () => {
    expect(attributePointPrice(makeTestAdventurer())).toBe(FIRST_ATTRIBUTE_POINT_PRICE)
    expect(attributePointPrice(makeTestAdventurer({ blessingsBought: 1 }))).toBe(FIRST_ATTRIBUTE_POINT_PRICE * 1.5)
    expect(attributePointPrice(makeTestAdventurer({ blessingsBought: 2 }))).toBe(FIRST_ATTRIBUTE_POINT_PRICE * 2.25)
  })
})

describe('pointsAdded', () => {
  it('is 0 for an adventurer still on their starting stats', () => {
    expect(pointsAdded(makeTestAdventurer())).toBe(0)
  })

  it('counts every point added on top of the starting stats', () => {
    const raised = makeTestAdventurer({ stats: { ...baseStats, strength: 3, faith: 2 }, startingStats: baseStats })
    expect(pointsAdded(raised)).toBe(3)
  })

  it('is never below 0, even when stats fell below where they started', () => {
    const fallen = makeTestAdventurer({ stats: { ...baseStats, faith: 0 }, startingStats: baseStats })
    expect(pointsAdded(fallen)).toBe(0)
  })
})

describe('buyAttributePoint', () => {
  it('takes the price and gives one attribute point', () => {
    const after = applyAction(gameWithAdventurer({}, { copper: 10_000n }), testAction('buyAttributePoint'))
    expect(after.copper).toBe(subtractMoney(10_000, FIRST_ATTRIBUTE_POINT_PRICE))
    expect(firstAdventurer(after).attributePoints).toBe(1)
    expect(firstAdventurer(after).blessingsBought).toBe(1)
  })

  it('makes the next point cost more', () => {
    const after = applyAction(gameWithAdventurer({}, { copper: 10_000n }), testAction('buyAttributePoint'))
    expect(attributePointPrice(firstAdventurer(after))).toBeGreaterThan(FIRST_ATTRIBUTE_POINT_PRICE)
  })

  it('does nothing if the player cannot pay', () => {
    const game = gameWithAdventurer({}, { copper: 10n })
    expect(applyAction(game, testAction('buyAttributePoint'))).toEqual(game)
  })

  it('does nothing for an adventurer who is not on the roster', () => {
    const game = gameWithAdventurer({}, { copper: 10_000n })
    expect(applyAction(game, testAction('buyAttributePoint', { adventurer: 'nobody' }))).toEqual(game)
  })
})

describe('spendAttributePoint', () => {
  it('raises the stat by 1 and uses up the point', () => {
    const after = applyAction(gameWithAdventurer({ attributePoints: 2 }), testAction('spendAttributePoint', { stat: 'wisdom' }))
    expect(firstAdventurer(after).stats.wisdom).toBe(2)
    expect(firstAdventurer(after).attributePoints).toBe(1)
  })

  it('leaves the other stats alone', () => {
    const after = applyAction(gameWithAdventurer({ attributePoints: 1 }), testAction('spendAttributePoint', { stat: 'wisdom' }))
    expect(firstAdventurer(after).stats).toEqual({ ...baseStats, wisdom: 2 })
  })

  it('does nothing without a point to spend', () => {
    const game = gameWithAdventurer()
    expect(applyAction(game, testAction('spendAttributePoint', { stat: 'wisdom' }))).toEqual(game)
  })

  it('does nothing for a stat that does not exist', () => {
    const game = gameWithAdventurer({ attributePoints: 1 })
    expect(applyAction(game, testAction('spendAttributePoint', { stat: 'luck' }))).toEqual(game)
  })
})

describe('chooseDeity', () => {
  const faithful = { ...baseStats, faith: 5 }

  it('lets an adventurer with no deity pick one and keep their Faith', () => {
    const after = applyAction(gameWithAdventurer({ stats: faithful }), testAction('chooseDeity', { deity: 'sun' }))
    expect(firstAdventurer(after).deity).toBe('sun')
    expect(firstAdventurer(after).stats.faith).toBe(5)
  })

  it('drops Faith to 0 when switching to another deity, for good', () => {
    const game = gameWithAdventurer({ stats: faithful, startingStats: faithful, deity: 'sun' })
    const after = applyAction(game, testAction('chooseDeity', { deity: 'moon' }))
    expect(firstAdventurer(after).deity).toBe('moon')
    expect(firstAdventurer(after).stats.faith).toBe(0)
    // A respec can't bring the old Faith back.
    expect(firstAdventurer(after).startingStats.faith).toBe(0)
  })

  it('does nothing when picking the deity they already have', () => {
    const game = gameWithAdventurer({ stats: faithful, deity: 'sun' })
    expect(applyAction(game, testAction('chooseDeity', { deity: 'sun' }))).toEqual(game)
  })

  it('does nothing for a deity that does not exist', () => {
    const game = gameWithAdventurer()
    expect(applyAction(game, testAction('chooseDeity', { deity: 'nobody' }))).toEqual(game)
  })

  it('takes off gear that needs Faith the adventurer no longer has', () => {
    const stats = { ...faithful, strength: 2 }
    const game = gameWithAdventurer({ stats, startingStats: stats, deity: 'sun', gear: { weapon: 'holy-mace', armor: null } })
    const after = applyAction(game, testAction('chooseDeity', { deity: 'moon' }))
    expect(firstAdventurer(after).gear.weapon).toBeNull()
    expect(after.stash).toEqual(['holy-mace'])
  })
})

describe('respec', () => {
  const raised = { ...baseStats, strength: 4, wisdom: 3 } // 5 points added on top of the starting stats

  it('costs a set price per level', () => {
    expect(respecPrice(makeTestAdventurer({ level: 3 }))).toBe(3 * RESPEC_PRICE_PER_LEVEL)
  })

  it('puts stats back to where they started and gives back the points', () => {
    const game = gameWithAdventurer({ stats: raised, startingStats: baseStats, attributePoints: 1 }, { copper: 10_000n })
    const after = applyAction(game, testAction('respec'))
    expect(firstAdventurer(after).stats).toEqual(baseStats)
    expect(firstAdventurer(after).attributePoints).toBe(6)
    expect(after.copper).toBe(subtractMoney(10_000, RESPEC_PRICE_PER_LEVEL))
  })

  it('does nothing when no points were added yet', () => {
    const game = gameWithAdventurer({}, { copper: 10_000n })
    expect(applyAction(game, testAction('respec'))).toEqual(game)
  })

  it('does nothing if the player cannot pay', () => {
    const game = gameWithAdventurer({ stats: raised, startingStats: baseStats }, { copper: 10n })
    expect(applyAction(game, testAction('respec'))).toEqual(game)
  })

  it('takes off gear the adventurer can no longer use', () => {
    const game = gameWithAdventurer({ stats: raised, startingStats: baseStats, gear: { weapon: 'short-sword', armor: null } }, { copper: 10_000n })
    const after = applyAction(game, testAction('respec'))
    expect(firstAdventurer(after).gear.weapon).toBeNull()
    expect(after.stash).toEqual(['short-sword'])
  })
})
