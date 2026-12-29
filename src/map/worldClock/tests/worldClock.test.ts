import { describe, expect, it } from 'vitest'
import { CONVOY_EVERY_MS } from '../../../config/map'
import { type GameState } from '../../../core/gameState'
import { emptyResources } from '../../resources'
import { tripSeconds } from '../../convoys/convoys'
import { advanceWorld } from '../worldClock'
import { firstVillageOfNewGame, gameWithFirstVillage, seedsUntil } from '../../tests/testMap'
import type { Village } from '../../villages'
import { noTroops } from '../../../config/troops'
import { addMoney } from '../../../economy/money'

/** The game with these changes made to its first village. */
const withFirstVillage = (game: GameState, changes: Partial<Village>): GameState => {
  const [first, ...others] = game.map.villages
  return { ...game, map: { ...game.map, villages: [{ ...first, ...changes }, ...others] } }
}

/** The time between convoys (30 minutes). */
const GAP = CONVOY_EVERY_MS

/**
 * A new game at time 0 whose first village has these buildings, and a
 * garrison at this level (so high by default that it's never raided; 0 for no garrison).
 */
const gameWith = (buildings: Partial<Village['buildings']>, stockpile: Partial<Village['stockpile']> = {}, garrisonLevel = 200): GameState => {
  const first = firstVillageOfNewGame()
  const village: Village = {
    ...first,
    buildings: { ...first.buildings, garrison: garrisonLevel > 0 ? 1 : 0, ...buildings },
    stockpile: { ...first.stockpile, ...stockpile },
    garrisonLevel,
  }
  return gameWithFirstVillage(village)
}

/** The game advanced to the first convoy time, for each seed until `happened` is true of it. Finds rare dice rolls, like raids. */
const firstConvoyTimeWhere = (game: GameState, happened: (after: GameState) => boolean): GameState => {
  return seedsUntil((seed) => {
    const after = advanceWorld({ ...game, seed }, GAP)
    return happened(after) ? after : null
  })
}

describe('advanceWorld', () => {
  it('a convoy is 1.5 hours on the road with no stables, so a road has three on it at once', () => {
    const after = advanceWorld(gameWith({ copperMine: 1 }), 4 * GAP + 1000)
    const onRoad = after.map.convoys.filter((convoy) => convoy.village === 'v1')
    expect(tripSeconds(after.map.villages[0])).toBe(90 * 60)
    expect(onRoad).toHaveLength(3)
  })

  it('villages make what their buildings make as time passes', () => {
    const after = advanceWorld(gameWith({ copperMine: 2 }), 10_000)
    expect(after.map.villages[0].stored.copper).toBeCloseTo(20)
    expect(after.map.clock).toBe(10_000)
  })

  it('every 30 minutes, each village sends a convoy with everything above its stockpile', () => {
    const after = advanceWorld(gameWith({ copperMine: 1 }, { copper: 600 }), GAP + 1000)
    const convoy = after.map.convoys[0]
    expect(convoy.village).toBe('v1')
    expect(convoy.load.copper).toBe(1_200)
    expect(convoy.leftAt).toBe(GAP)
    expect(convoy.arrivesAt).toBe(GAP + tripSeconds(after.map.villages[0]) * 1000)
    expect(after.map.villages[0].stored.copper).toBeCloseTo(601)
  })

  it('sends nothing from a village with nothing above its stockpile', () => {
    const after = advanceWorld(gameWith({}), GAP + 1)
    expect(after.map.convoys).toEqual([])
  })

  it('adds a convoy’s load to the kingdom only when it arrives', () => {
    const game = gameWith({ copperMine: 1, fletcher: 1 })
    const arrival = GAP + tripSeconds(game.map.villages[0]) * 1000
    const onTheWay = advanceWorld(game, arrival - 1)
    expect(onTheWay.copper).toBe(game.copper)
    expect(onTheWay.map.supplies.arrows).toBe(0)

    const arrived = advanceWorld(onTheWay, arrival)
    expect(arrived.copper).toBe(addMoney(game.copper, 1_800))
    expect(arrived.map.supplies.arrows).toBe(180)
    // Only the first convoy has arrived; the ones that left after it are still on the road.
    expect(arrived.map.convoys.filter((convoy) => convoy.leftAt === GAP)).toEqual([])
    // The map keeps a count of what happened, for the away report.
    expect(arrived.map.tally.convoysArrived).toBe(game.map.tally.convoysArrived + 1)
  })

  it('works out several convoy times at once, the same as one step at a time', () => {
    const game = gameWith({ copperMine: 1, temple: 1 })
    const allAtOnce = advanceWorld(game, 3 * GAP + 1000)
    let stepped = game
    for (let t = 60_000; t <= 3 * GAP; t += 60_000) stepped = advanceWorld(stepped, t)
    stepped = advanceWorld(stepped, 3 * GAP + 1000)
    expect(stepped.copper).toBe(allAtOnce.copper)
    expect(stepped.map.supplies).toEqual(allAtOnce.map.supplies)
  })

  it('a lost village raid takes everything the village has stored', () => {
    const game = gameWith({ copperMine: 1 }, { copper: 1_000_000 }, 0)
    const raided = firstConvoyTimeWhere(game, (after) => after.map.log.some((line) => line.includes('took everything')))
    expect(raided.map.villages[0].stored).toEqual(emptyResources())
    expect(raided.map.tally.raidsLost).toBe(1)
  })

  it('a village whose troops beat off a raid keeps what it has stored', () => {
    const guarded = gameWith({ copperMine: 1 }, { copper: 1_000_000 }, 1)
    const game = withFirstVillage(guarded, { troops: { ...noTroops(), mortarman: 8 } })
    const name = game.map.villages[0].name
    const defended = firstConvoyTimeWhere(game, (after) => after.map.log.includes(`${name}'s troops beat off a raid.`))
    expect(defended.map.villages[0].stored.copper).toBeCloseTo(GAP / 1000)
    expect(defended.map.tally.raidsBeaten).toBeGreaterThan(0)
  })

  it('a village with nothing stored is never raided', () => {
    const game = gameWith({}, {}, 0)
    for (let seed = 0; seed < 200; seed++) {
      const after = advanceWorld({ ...game, seed }, 4 * GAP)
      expect(after.map.tally.raidsBeaten + after.map.tally.raidsLost).toBe(0)
    }
  })

  it('a lost road raid loses the convoy', () => {
    const robbed = seedsUntil((seed) => {
      const game = { ...gameWith({ copperMine: 1 }, {}, 0), seed }
      const after = advanceWorld(game, GAP + tripSeconds(game.map.villages[0]) * 1000)
      return after.map.log.some((line) => line.includes('robbed')) ? after : null
    })
    expect(robbed.map.convoys.filter((convoy) => convoy.village === 'v1' && convoy.leftAt === GAP)).toEqual([])
    expect(robbed.copper).toBe(0n)
    expect(robbed.map.tally.convoysRobbed).toBeGreaterThan(0)
  })

  it('does nothing when the clock goes backwards', () => {
    const game = advanceWorld(gameWith({ copperMine: 1 }), 5_000)
    expect(advanceWorld(game, 1_000)).toBe(game)
  })
})
