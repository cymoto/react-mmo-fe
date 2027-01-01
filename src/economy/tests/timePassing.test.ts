import { describe, expect, it } from 'vitest'
import { MILLISECONDS_PER_HOUR } from '../../core/timeUnits'
import { LOCAL_PLAYER } from '../../core/actions'
import { createNewGame, type GameState } from '../../core/gameState'
import { withEveryTownOpen } from '../../map/tests/testMap'
import { MAX_AWAY_SECONDS } from '../../config/map'
import { payAwayEarnings, payIncome } from '../timePassing'

const START = 1_766_282_400_000 // a fixed moment, in milliseconds
const HOUR = MILLISECONDS_PER_HOUR

const tickAt = (now: number) => ({ type: 'tick', now, player: LOCAL_PLAYER }) as const
const resumeAt = (now: number) => ({ type: 'resume', now, player: LOCAL_PLAYER }) as const

/** A new game whose first village has this many copper mines, so convoys bring copper in (every town open, so it isn't locked). */
const gameWithMines = (mines: number): GameState => {
  const game = withEveryTownOpen(createNewGame(START, 5))
  const [first, ...others] = game.map.villages
  const villages = [{ ...first, buildings: { ...first.buildings, copperMine: mines } }, ...others]
  return { ...game, map: { ...game.map, villages } }
}

describe('payIncome', () => {
  it('pays 1 copper per whole second and moves the clock only by the seconds paid', () => {
    const after = payIncome({ ...createNewGame(START), copper: 0n }, tickAt(START + 2_750))
    expect(after.copper).toBe(2n)
    expect(after.lastTickAt).toBe(START + 2_000)
  })

  // (A clock that went backwards is checked through the tick action in src/core/tests/applyAction.test.ts.)
  it('leaves the world map alone (the tick moves it on separately)', () => {
    const game = createNewGame(START)
    expect(payIncome(game, tickAt(START + HOUR)).map).toBe(game.map)
  })
})

describe('payAwayEarnings', () => {
  it('moves the world map on to now, and counts convoy copper in the report', () => {
    const game = gameWithMines(5)
    const after = payAwayEarnings(game, resumeAt(START + 3 * HOUR))
    expect(after.map.clock).toBe(START + 3 * HOUR)
    expect(after.awayEarnings!.copper).toBe(after.copper - game.copper)
    // More than the kingdom's own 1 copper a second, because the mines' convoys arrived too.
    expect(after.awayEarnings!.copper).toBeGreaterThan(3 * 60 * 60)
    expect(after.awayEarnings!.convoys).toBe(after.map.tally.convoysArrived - game.map.tally.convoysArrived)
  })

  it('only works out the last 8 hours on the map after a longer time away', () => {
    const game = gameWithMines(5)
    const now = START + 20 * HOUR
    const fromEightHoursAgo = { ...game, map: { ...game.map, clock: now - MAX_AWAY_SECONDS * 1000 } }
    expect(payAwayEarnings(game, resumeAt(now)).map).toEqual(payAwayEarnings(fromEightHoursAgo, resumeAt(now)).map)
  })

  it('reports nothing when nothing happened', () => {
    expect(payAwayEarnings(createNewGame(START), resumeAt(START + 400)).awayEarnings).toBeNull()
  })
})
