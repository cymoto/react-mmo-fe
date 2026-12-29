import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import type { GameState } from '../../core/gameState'
import { noTroops } from '../../config/troops'
import { SECONDS_PER_DAY, TROOP_UPKEEP_PER_DAY } from '../../config/garrison'
import { gameWithFirstVillage, neverRaided, testVillage } from '../../map/tests/testMap'
import { gameWithDefense } from '../../map/tests/testFights'
import { payUpkeep, upkeepPerDay } from '../upkeep'
import { toMoney, type MoneyLike } from '../money'

const DAY_MS = SECONDS_PER_DAY * 1000
/** How long it takes one troop to run up half a copper of upkeep. */
const HALF_A_COPPER_SECONDS = SECONDS_PER_DAY / TROOP_UPKEEP_PER_DAY / 2

/** A game with this much copper whose first village has these guards at home and nothing that makes anything. */
const gameWithGuards = (guards: number, copper: MoneyLike = 1_000): GameState => {
  return { ...gameWithFirstVillage(neverRaided(testVillage({}, { troops: { ...noTroops(), guard: guards } }))), copper: toMoney(copper) }
}

describe('troop upkeep', () => {
  it('costs TROOP_UPKEEP_PER_DAY (5) copper a day for every troop', () => {
    expect(upkeepPerDay(gameWithGuards(3))).toBe(3 * TROOP_UPKEEP_PER_DAY)
    expect(payUpkeep(gameWithGuards(3), SECONDS_PER_DAY).copper).toBe(toMoney(1_000 - 3 * TROOP_UPKEEP_PER_DAY))
  })

  it('charges whole copper only, and keeps the part of a copper still owed for next time', () => {
    const half = payUpkeep(gameWithGuards(1), HALF_A_COPPER_SECONDS)
    expect(half.copper).toBe(1_000n)
    expect(half.upkeepOwed).toBeCloseTo(0.5)
    const whole = payUpkeep(half, HALF_A_COPPER_SECONDS)
    expect(whole.copper).toBe(999n)
    expect(whole.upkeepOwed).toBeCloseTo(0)
  })

  it('counts troops holding a village’s walls in a fight too', () => {
    // gameWithDefense has 3 troops in its fight and none at home.
    expect(upkeepPerDay(gameWithDefense())).toBe(3 * TROOP_UPKEEP_PER_DAY)
  })

  it('never takes copper below 0; what can’t be paid is let go', () => {
    const broke = payUpkeep(gameWithGuards(5, 2), SECONDS_PER_DAY)
    expect(broke.copper).toBe(0n)
    expect(broke.upkeepOwed).toBeLessThan(1)
  })

  it('gives back the very same state with no troops', () => {
    const game = gameWithGuards(0)
    expect(payUpkeep(game, SECONDS_PER_DAY)).toBe(game)
  })

  it('a tick charges it for the time that passed, after paying income', () => {
    const after = applyAction(gameWithGuards(3, 0), { type: 'tick', now: DAY_MS, player: LOCAL_PLAYER })
    expect(after.copper).toBe(toMoney(SECONDS_PER_DAY - 3 * TROOP_UPKEEP_PER_DAY))
  })

  it('time away charges it only for the time that counts (8 hours at most)', () => {
    const after = applyAction(gameWithGuards(3, 0), { type: 'resume', now: 3 * DAY_MS, player: LOCAL_PLAYER })
    // 8 hours of income, and 3 troops for a third of a day: 1 troop-day of upkeep.
    expect(after.copper).toBe(toMoney(8 * 60 * 60 - TROOP_UPKEEP_PER_DAY))
  })
})
