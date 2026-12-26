import { describe, expect, it } from 'vitest'
import {
  GEAR_TIER_IDS,
  splitTier,
  tierColorOf,
  tieredGearId,
  tierLabel,
  tierRank,
  tiersOf,
  tintOf,
  withTier,
} from '../gearTiers'
import { MONEY_TIERS } from '../../config/money'
import { GEAR_TIER_COLORS } from '../../config/gearTiers'
import type { GearInfo } from '../gear'
import { tierValue } from '../../economy/money'

/** A made-up sword, so the tests don't change when the config's numbers do. */
const SWORD: GearInfo = { name: 'Short sword', slot: 'weapon', price: 10_000, needs: { strength: 3 }, bonus: { attack: 3 } }

describe('the tiers', () => {
  it('are the 19 money tiers, copper first, in the same order', () => {
    expect(GEAR_TIER_IDS).toEqual(MONEY_TIERS.map((tier) => tier.id))
    expect(GEAR_TIER_IDS).toHaveLength(19)
  })

  it('rank copper 0, gold 3 and red diamond 18', () => {
    expect(tierRank('copper')).toBe(0)
    expect(tierRank('gold')).toBe(3)
    expect(tierRank('redDiamond')).toBe(18)
  })

  it('have a name to show, with a capital first letter', () => {
    expect(tierLabel('sapphire')).toBe('Sapphire')
    expect(tierLabel('redDiamond')).toBe('Red diamond')
  })

  it('each have their own color', () => {
    expect(tierColorOf('gold')).toBe(GEAR_TIER_COLORS.gold)
    expect(new Set(GEAR_TIER_IDS.map(tierColorOf)).size).toBe(19)
  })
})

describe('tiered item ids', () => {
  it('keep the plain id for copper, so old saves keep working', () => {
    expect(tieredGearId('plate-armor', 'copper')).toBe('plate-armor')
  })

  it('add the tier after an @ for every other tier', () => {
    expect(tieredGearId('plate-armor', 'sapphire')).toBe('plate-armor@sapphire')
  })

  it('split back into the item and its tier', () => {
    expect(splitTier('plate-armor@sapphire')).toEqual({ base: 'plate-armor', tier: 'sapphire' })
    expect(splitTier('plate-armor')).toEqual({ base: 'plate-armor', tier: 'copper' })
  })

  it('give null for a tier that does not exist', () => {
    expect(splitTier('plate-armor@cheese')).toBeNull()
  })
})

describe('tiersOf', () => {
  it('gives every weapon and armor all 19 tiers', () => {
    expect(tiersOf('short-sword')).toEqual(GEAR_TIER_IDS)
    expect(tiersOf('plate-armor')).toEqual(GEAR_TIER_IDS)
  })

  it('gives clubs only copper (n: "every weapon except clubs")', () => {
    expect(tiersOf('wooden-club')).toEqual(['copper'])
  })
})

describe('withTier', () => {
  it('leaves copper exactly as it is', () => {
    expect(withTier(SWORD, 'copper')).toBe(SWORD)
  })

  it('names the item after its tier', () => {
    expect(withTier(SWORD, 'sapphire').name).toBe('Sapphire short sword')
    expect(withTier(SWORD, 'redDiamond').name).toBe('Red diamond short sword')
  })

  it('raises every bonus by 1 per tier above copper', () => {
    expect(withTier(SWORD, 'bronze').bonus).toEqual({ attack: 4 })
    expect(withTier(SWORD, 'gold').bonus).toEqual({ attack: 6 })
    const mace: GearInfo = { ...SWORD, bonus: { attack: 2, miraclePower: 2 } }
    expect(withTier(mace, 'silver').bonus).toEqual({ attack: 4, miraclePower: 4 })
  })

  it('raises every needed stat by 1 per tier above copper', () => {
    expect(withTier(SWORD, 'gold').needs).toEqual({ strength: 6 })
  })

  it('keeps an item that needs nothing needing nothing', () => {
    expect(withTier({ ...SWORD, needs: {} }, 'ruby').needs).toEqual({})
  })

  it('prices it as the copper price counted in the tier own money', () => {
    expect(withTier(SWORD, 'bronze').price).toBe(10_000n * 100n)
    expect(withTier(SWORD, 'sapphire').price).toBe(10_000n * tierValue('sapphire'))
  })

  it('keeps everything else, like the range and rules', () => {
    const bow: GearInfo = { ...SWORD, range: 2, ammo: { kind: 'arrows', perAttack: 1 } }
    expect(withTier(bow, 'opal')).toMatchObject({ slot: 'weapon', range: 2, ammo: { kind: 'arrows', perAttack: 1 } })
  })
})

describe('tintOf', () => {
  it('is null for copper gear (it looks as it always has)', () => {
    expect(tintOf('plate-armor')).toBeNull()
  })

  it('is the tier color for tiered gear', () => {
    expect(tintOf('plate-armor@emerald')).toBe(GEAR_TIER_COLORS.emerald)
  })

  it('is null for anything that is not tiered gear, like a bandit outfit', () => {
    expect(tintOf('bandit-scout-wrap')).toBeNull()
    expect(tintOf(null)).toBeNull()
  })
})
