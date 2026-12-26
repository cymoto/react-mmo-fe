/**
 * Amulets (gear/amulets.ts): the tiers, how many stat points each gives, their prices,
 * checking a spread of points, and the stats a hero gets from the amulet they wear.
 */
import { describe, expect, it } from 'vitest'
import { AMULET_COPPER_PRICE } from '../../config/amulets'
import { MONEY_TIERS } from '../../config/money'
import { moneyOf } from '../../economy/money'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import {
  AMULET_TIERS,
  amuletName,
  amuletPoints,
  amuletPrice,
  amuletStatBonus,
  describeAmuletPoints,
  isAmuletTier,
  isValidSpread,
  statsWithAmulet,
  wornAmulet,
} from '../amulets'

describe('amulet tiers', () => {
  it('has 19 tiers, copper to red diamond, in the money tiers’ order', () => {
    expect(AMULET_TIERS).toEqual(MONEY_TIERS.map((tier) => tier.id))
    expect(AMULET_TIERS).toHaveLength(19)
  })

  it('knows a real tier from made-up text', () => {
    expect(isAmuletTier('sapphire')).toBe(true)
    expect(isAmuletTier('plastic')).toBe(false)
  })

  it('gives 1 point for copper and 1 more for each tier up, so red diamond gives 19', () => {
    expect(amuletPoints('copper')).toBe(1)
    expect(amuletPoints('bronze')).toBe(2)
    expect(amuletPoints('gold')).toBe(4)
    expect(amuletPoints('redDiamond')).toBe(19)
  })

  it('prices each amulet in its own metal or gem: the same count of each tier’s unit', () => {
    expect(amuletPrice('copper')).toBe(BigInt(AMULET_COPPER_PRICE))
    expect(amuletPrice('gold')).toBe(moneyOf(AMULET_COPPER_PRICE, 'gold'))
    expect(amuletPrice('redDiamond')).toBe(moneyOf(AMULET_COPPER_PRICE, 'redDiamond'))
  })

  it('names each amulet after its tier', () => {
    expect(amuletName('gold')).toBe('Gold amulet')
    expect(amuletName('redDiamond')).toBe('Red diamond amulet')
  })
})

describe('isValidSpread', () => {
  it('takes whole points on real stats that add up to exactly the tier’s points', () => {
    expect(isValidSpread('gold', { strength: 4 })).toBe(true)
    expect(isValidSpread('gold', { strength: 1, faith: 2, agility: 1 })).toBe(true)
    expect(isValidSpread('gold', { strength: 4, faith: 0 })).toBe(true)
  })

  it('turns away too few or too many points', () => {
    expect(isValidSpread('gold', { strength: 3 })).toBe(false)
    expect(isValidSpread('gold', { strength: 5 })).toBe(false)
    expect(isValidSpread('gold', {})).toBe(false)
  })

  it('turns away parts of a point, points below 0, made-up stats and things that are not a spread', () => {
    expect(isValidSpread('bronze', { strength: 1.5, faith: 0.5 })).toBe(false)
    expect(isValidSpread('bronze', { strength: 3, faith: -1 })).toBe(false)
    expect(isValidSpread('bronze', { luck: 2 })).toBe(false)
    expect(isValidSpread('bronze', null)).toBe(false)
    expect(isValidSpread('bronze', 2)).toBe(false)
    expect(isValidSpread('bronze', [2])).toBe(false)
  })
})

describe('the stats an amulet adds', () => {
  const stats = { strength: 3, intelligence: 1, agility: 2, wisdom: 1, faith: 1, toughness: 2 }

  it('adds nothing when no amulet is worn (or the slot is missing, as on troops)', () => {
    expect(statsWithAmulet(makeTestAdventurer({ stats }))).toEqual(stats)
    expect(amuletStatBonus(makeTestAdventurer({ stats, gear: { weapon: null, armor: null, amulet: null } }))).toEqual({})
    expect(wornAmulet(makeTestAdventurer())).toBeNull()
  })

  it('adds the worn amulet’s points to the hero’s own stats', () => {
    const hero = makeTestAdventurer({ stats, gear: { weapon: null, armor: null, amulet: { tier: 'silver', points: { strength: 2, toughness: 1 } } } })
    expect(statsWithAmulet(hero)).toEqual({ ...stats, strength: 5, toughness: 3 })
    expect(hero.stats).toEqual(stats)
  })
})

describe('describeAmuletPoints', () => {
  it('lists where the points went, in the stats’ order', () => {
    expect(describeAmuletPoints({ faith: 1, strength: 2 })).toBe('+2 STR, +1 FAI')
  })

  it('says so when no points are placed', () => {
    expect(describeAmuletPoints({})).toBe('no points yet')
  })
})
