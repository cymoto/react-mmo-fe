import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER, type Action } from '../../../core/actions'
import { applyAction } from '../../../core/applyAction'
import type { GameState } from '../../../core/gameState'
import { noTroops } from '../../../config/troops'
import { gameWithFirstVillage, testVillage } from '../../tests/testMap'
import { toMoney, type MoneyLike } from '../../../economy/money'

/** A game whose first village (v1) has a garrison at this level and these troops at home, with this much copper. */
const gameWithGarrison = (copper: MoneyLike = 500_000, level = 1, troops = noTroops()): GameState => {
  return { ...gameWithFirstVillage(testVillage({ garrison: 1 }, { garrisonLevel: level, troops })), copper: toMoney(copper) }
}

const buyTroop = (troop: string, village = 'v1'): Action => ({ type: 'buyTroop', village, troop: troop as never, player: LOCAL_PLAYER })
const upgrade = (village = 'v1'): Action => ({ type: 'upgradeGarrison', village, player: LOCAL_PLAYER })
const setEscort = (troop: string, count: unknown, village = 'v1'): Action =>
  ({ type: 'setEscort', village, troop: troop as never, count: count as number, player: LOCAL_PLAYER })

describe('buying a garrison', () => {
  const buyGarrison: Action = { type: 'buyBuilding', village: 'v1', building: 'garrison', player: LOCAL_PLAYER }

  it('builds it at level 1', () => {
    const after = applyAction({ ...gameWithFirstVillage(testVillage()), copper: 100_000n }, buyGarrison)
    expect(after.map.villages[0].buildings.garrison).toBe(1)
    expect(after.map.villages[0].garrisonLevel).toBe(1)
    expect(after.copper).toBe(0n)
  })

  it('refuses a second garrison in the same village', () => {
    const game = gameWithGarrison(1_000_000)
    expect(applyAction(game, buyGarrison)).toBe(game)
  })
})

describe('hiring troops', () => {
  it('takes the price and puts the troop at home', () => {
    const after = applyAction(gameWithGarrison(50_000), buyTroop('guard'))
    expect(after.map.villages[0].troops.guard).toBe(1)
    expect(after.copper).toBe(37_500n)
  })

  it('refuses with no garrison, no copper, no room, or a made-up troop or village', () => {
    const noGarrison = { ...gameWithFirstVillage(testVillage()), copper: 500_000n }
    expect(applyAction(noGarrison, buyTroop('guard'))).toBe(noGarrison)
    const poor = gameWithGarrison(100)
    expect(applyAction(poor, buyTroop('guard'))).toBe(poor)
    const full = gameWithGarrison(500_000, 1, { ...noTroops(), priest: 8 })
    expect(applyAction(full, buyTroop('guard'))).toBe(full)
    const game = gameWithGarrison()
    expect(applyAction(game, buyTroop('dragon'))).toBe(game)
    expect(applyAction(game, buyTroop('guard', 'v9'))).toBe(game)
  })
})

describe('upgrading a garrison', () => {
  it('takes the price and raises the level, making room for 4 more troops', () => {
    const after = applyAction(gameWithGarrison(250_000), upgrade())
    expect(after.map.villages[0].garrisonLevel).toBe(2)
    expect(after.copper).toBe(150_000n)
  })

  it('refuses with no garrison, not enough copper, or at the top level', () => {
    const noGarrison = { ...gameWithFirstVillage(testVillage()), copper: 500_000n }
    expect(applyAction(noGarrison, upgrade())).toBe(noGarrison)
    const poor = gameWithGarrison(19_999)
    expect(applyAction(poor, upgrade())).toBe(poor)
    const top = gameWithGarrison(1e9, 10)
    expect(applyAction(top, upgrade())).toBe(top)
  })
})

describe('setting the escort', () => {
  it('sets how many of a troop go with each convoy, as a whole number from 0 to the cap', () => {
    const game = gameWithGarrison()
    expect(applyAction(game, setEscort('guard', 3)).map.villages[0].escort.guard).toBe(3)
    expect(applyAction(game, setEscort('guard', 2.9)).map.villages[0].escort.guard).toBe(2)
    expect(applyAction(game, setEscort('guard', 50)).map.villages[0].escort.guard).toBe(8)
    expect(applyAction(game, setEscort('guard', -4)).map.villages[0].escort.guard).toBe(0)
    expect(applyAction(game, setEscort('guard', 'lots')).map.villages[0].escort.guard).toBe(0)
  })

  it('refuses with no garrison, or a made-up troop or village', () => {
    const noGarrison = gameWithFirstVillage(testVillage())
    expect(applyAction(noGarrison, setEscort('guard', 1))).toBe(noGarrison)
    const game = gameWithGarrison()
    expect(applyAction(game, setEscort('dragon', 1))).toBe(game)
    expect(applyAction(game, setEscort('guard', 1, 'v9'))).toBe(game)
  })
})
