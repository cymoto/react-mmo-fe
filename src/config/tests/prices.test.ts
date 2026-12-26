/**
 * Prices are 5x their base numbers (n: "make everything 5x as much so that way
 * theres more idling to be done"), while income stays the same
 * ("keep mines at generating only 1 copper").
 *
 * Each check below names the base number from the config file and expects the
 * game to charge exactly PRICE_SCALE (5) times it.
 */
import { describe, expect, it } from 'vitest'
import { PRICE_SCALE, priced } from '../economy'
import { TROOP_UPKEEP_PER_DAY } from '../garrison'
import { BASE_COPPER_PER_SECOND } from '../map'
import { buildingCost, villageRates } from '../../map/villages'
import { levelPrice, troopPrice } from '../../map/garrison/garrison'
import { testVillage } from '../../map/tests/testMap'
import { gearPrice } from '../../gear/gearCatalog'
import { spellPrice } from '../../heroes/spellbook'
import { recruitPrice } from '../../heroes/inn'
import { attributePointPrice, respecPrice } from '../../heroes/temple'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'

describe('PRICE_SCALE', () => {
  it('is 5, and priced() multiplies a base price by it', () => {
    expect(PRICE_SCALE).toBe(5)
    expect(priced(100)).toBe(500)
  })
})

describe('every price is 5x its base number', () => {
  it('buildings: the first fletcher is 5 x 10,000 (copper mines are the one exception, see below)', () => {
    expect(buildingCost(testVillage(), 'fletcher')).toBe(5 * 10_000)
  })

  it('the first copper mine in a village costs 1 silver, not 5x (n asked for cheaper mines)', () => {
    expect(buildingCost(testVillage(), 'copperMine')).toBe(10_000)
  })

  it('gear: the wooden club is 5 x 500', () => {
    expect(gearPrice('wooden-club')).toBe(BigInt(5 * 500))
  })

  it('spells and miracles: Firebolt is 5 x 3,000, Heal is 5 x 3,000', () => {
    expect(spellPrice('firebolt')).toBe(5 * 3_000)
    expect(spellPrice('heal')).toBe(5 * 3_000)
  })

  it('recruits: 5 x 50 copper per stat point (6 points here)', () => {
    expect(recruitPrice(makeTestAdventurer())).toBe(5 * 50 * 6)
  })

  it('the temple: a first attribute point is 5 x 2,000, a respec 5 x 1,000 per level', () => {
    expect(attributePointPrice(makeTestAdventurer())).toBe(5 * 2_000)
    expect(respecPrice(makeTestAdventurer({ level: 3 }))).toBe(5 * 1_000 * 3)
  })

  it('troops: a rifleman is 5 x 3,000, and upkeep is 5 x 1 copper a day', () => {
    expect(troopPrice('rifleman')).toBe(5 * 3_000)
    expect(TROOP_UPKEEP_PER_DAY).toBe(5 * 1)
  })

  it('garrison levels: level 1 to 2 is 5 x 20,000', () => {
    expect(levelPrice(testVillage({ garrison: 1 }, { garrisonLevel: 1 }))).toBe(5 * 20_000)
  })
})

describe('income stays the same', () => {
  it('the kingdom makes 1 copper a second and each copper mine 1 copper a second', () => {
    expect(BASE_COPPER_PER_SECOND).toBe(1)
    expect(villageRates(testVillage({ copperMine: 3 })).copper).toBe(3)
  })
})
