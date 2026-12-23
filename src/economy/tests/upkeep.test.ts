import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import type { GameState } from '../../core/gameState'
import { noTroops } from '../../config/troops'
import { SECONDS_PER_DAY } from '../../config/garrison'
import { gameWithFirstVillage, neverRaided, testVillage } from '../../map/tests/testMap'
import { gameWithDefense } from '../../map/tests/testFights'
import { payUpkeep, upkeepPerDay } from '../upkeep'

const DAY_MS = SECONDS_PER_DAY * 1000

/** A game with this much copper whose first village has these guards at home and nothing that makes anything. */
function gameWithGuards(guards: number, copper = 1_000): GameState {
  return { ...gameWithFirstVillage(neverRaided(testVillage({}, { troops: { ...noTroops(), guard: guards } }))), copper }
}

describe('troop upkeep', () => {
  it('costs 1 copper a day for every troop', () => {
    expect(upkeepPerDay(gameWithGuards(3))).toBe(3)
    expect(payUpkeep(gameWithGuards(3), SECONDS_PER_DAY).copper).toBe(997)
  })

  it('charges whole copper only, and keeps the part of a copper still owed for next time', () => {
    const half = payUpkeep(gameWithGuards(1), SECONDS_PER_DAY / 2)
    expect(half.copper).toBe(1_000)
    expect(half.upkeepOwed).toBeCloseTo(0.5)
    const whole = payUpkeep(half, SECONDS_PER_DAY / 2)
    expect(whole.copper).toBe(999)
    expect(whole.upkeepOwed).toBeCloseTo(0)
  })

  it('counts troops holding a village’s walls in a fight too', () => {
    // gameWithDefense has 3 troops in its fight and none at home.
    expect(upkeepPerDay(gameWithDefense())).toBe(3)
  })

  it('never takes copper below 0; what can’t be paid is let go', () => {
    const broke = payUpkeep(gameWithGuards(5, 2), SECONDS_PER_DAY)
    expect(broke.copper).toBe(0)
    expect(broke.upkeepOwed).toBeLessThan(1)
  })

  it('gives back the very same state with no troops', () => {
    const game = gameWithGuards(0)
    expect(payUpkeep(game, SECONDS_PER_DAY)).toBe(game)
  })

  it('a tick charges it for the time that passed, after paying income', () => {
    const after = applyAction(gameWithGuards(3, 0), { type: 'tick', now: DAY_MS, player: LOCAL_PLAYER })
    expect(after.copper).toBe(SECONDS_PER_DAY - 3)
  })

  it('time away charges it only for the time that counts (8 hours at most)', () => {
    const after = applyAction(gameWithGuards(3, 0), { type: 'resume', now: 3 * DAY_MS, player: LOCAL_PLAYER })
    // 8 hours of income, and 3 troops for a third of a day: 1 copper.
    expect(after.copper).toBe(8 * 60 * 60 - 1)
  })
})
