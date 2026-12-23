import { describe, expect, it } from 'vitest'
import { noTroops } from '../../config/troops'
import { canBuyTroop, canUpgradeGarrison, garrisonLevel, hasGarrison, levelPrice, troopCap, troopPrice, troopsAt, troopsOwned } from '../garrison'
import { gameWithFirstVillage, testVillage } from './testMap'
import type { Convoy } from '../convoys'
import { emptyResources } from '../resources'

/** A village with a garrison at this level and these troops at home. */
const guarded = (level = 1, troops = noTroops()) => testVillage({ garrison: 1 }, { garrisonLevel: level, troops })

/** A convoy from v1 carrying these troops. */
function convoyWith(troops: Convoy['troops']): Convoy {
  return { id: 'c1', village: 'v1', load: emptyResources(), leftAt: 0, arrivesAt: 1000, troops, roadCheckAt: null, frozenAt: null }
}

describe('a village’s garrison', () => {
  it('a village with no garrison is level 0 and has no room for troops', () => {
    expect(hasGarrison(testVillage())).toBe(false)
    expect(garrisonLevel(testVillage())).toBe(0)
    expect(troopCap(testVillage())).toBe(0)
  })

  it('a built garrison is at least level 1', () => {
    expect(garrisonLevel(testVillage({ garrison: 1 }))).toBe(1)
    expect(garrisonLevel(guarded(3))).toBe(3)
  })

  it('holds 8 troops at level 1 and 4 more for each level after', () => {
    expect(troopCap(guarded(1))).toBe(8)
    expect(troopCap(guarded(3))).toBe(16)
  })

  it('has a price for each troop', () => {
    expect(troopPrice('guard')).toBe(2_500)
    expect(troopPrice('mortarman')).toBe(5_000)
  })

  it('doubles the price of each level, and has none past the top level or without a garrison', () => {
    expect(levelPrice(guarded(1))).toBe(20_000)
    expect(levelPrice(guarded(2))).toBe(40_000)
    expect(levelPrice(guarded(10))).toBeNull()
    expect(levelPrice(testVillage())).toBeNull()
  })
})

describe('troops a village has', () => {
  it('troopsAt is the troops at home', () => {
    const troops = { ...noTroops(), guard: 2 }
    expect(troopsAt(guarded(1, troops))).toEqual(troops)
  })

  it('troopsOwned counts the troops at home and out with its convoys', () => {
    const game = gameWithFirstVillage(guarded(1, { ...noTroops(), guard: 2 }))
    const withConvoy = { ...game, map: { ...game.map, convoys: [convoyWith({ ...noTroops(), guard: 1, priest: 1 })] } }
    expect(troopsOwned(withConvoy, 'v1')).toEqual({ ...noTroops(), guard: 3, priest: 1 })
    expect(troopsOwned(withConvoy, 'v2')).toEqual(noTroops())
  })
})

describe('canBuyTroop', () => {
  it('needs a garrison, room and copper', () => {
    const rich = (village = guarded()) => ({ ...gameWithFirstVillage(village), copper: 10_000 })
    expect(canBuyTroop(rich(), 'v1', 'guard')).toBeNull()
    expect(canBuyTroop(rich(testVillage()), 'v1', 'guard')).toBe('Build a garrison first')
    expect(canBuyTroop({ ...rich(), copper: 100 }, 'v1', 'guard')).toBe('Not enough copper')
    expect(canBuyTroop(rich(guarded(1, { ...noTroops(), rifleman: 8 })), 'v1', 'guard')).toBe('The garrison is full')
    expect(canBuyTroop(rich(), 'v9', 'guard')).toBe('No such village')
  })
})

describe('canUpgradeGarrison', () => {
  it('needs a garrison below the top level and the copper', () => {
    const game = (village = guarded(), copper = 50_000) => ({ ...gameWithFirstVillage(village), copper })
    expect(canUpgradeGarrison(game(), 'v1')).toBeNull()
    expect(canUpgradeGarrison(game(testVillage()), 'v1')).toBe('Build a garrison first')
    expect(canUpgradeGarrison(game(guarded(10)), 'v1')).toBe('The garrison is at its top level')
    expect(canUpgradeGarrison(game(guarded(), 100), 'v1')).toBe('Not enough copper')
  })
})
