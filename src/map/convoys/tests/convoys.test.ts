import { describe, expect, it } from 'vitest'
import { CONVOY_MIN_TRIP_SECONDS, CONVOY_TRIP_SECONDS, STABLE_TRIP_KEEP } from '../../../config/map'
import { createNewGame } from '../../../core/gameState'
import { convoyProgress, frozen, isFrozen, newConvoy, passedRoadCheck, tripSeconds, unfrozen, type Convoy } from '../convoys'
import { emptyResources } from '../../resources'
import { noTroops } from '../../../config/troops'
import { firstVillageOfNewGame, withBuildings } from '../../tests/testMap'
import type { Village } from '../../villages'

/** The first village of a new game, with this many stables. */
const villageWithStables = (stable: number): Village => {
  return withBuildings(firstVillageOfNewGame(), { stable })
}

/** A convoy on the road from time 1000 to time 2000. */
const convoyFrom1000To2000 = (): Convoy => {
  return { id: 'c1', village: 'v1', load: emptyResources(), leftAt: 1000, arrivesAt: 2000, troops: noTroops(), roadCheckAt: null, frozenAt: null }
}

describe('tripSeconds', () => {
  it('every convoy takes the same time on the road, whatever the road’s length', () => {
    const villages = createNewGame(0, 1).map.villages
    expect(villages.map(tripSeconds)).toEqual(villages.map(() => CONVOY_TRIP_SECONDS))
  })

  it('each stable in the village makes its convoys faster', () => {
    expect(tripSeconds(villageWithStables(1))).toBe(Math.round(CONVOY_TRIP_SECONDS * STABLE_TRIP_KEEP))
    expect(tripSeconds(villageWithStables(2))).toBe(Math.round(CONVOY_TRIP_SECONDS * STABLE_TRIP_KEEP ** 2))
  })

  it('never goes below the fastest trip', () => {
    expect(tripSeconds(villageWithStables(100))).toBe(CONVOY_MIN_TRIP_SECONDS)
  })
})

describe('newConvoy', () => {
  it('leaves from the village with its load, and arrives after the village’s trip time', () => {
    const village = villageWithStables(1)
    const load = { ...emptyResources(), copper: 50 }
    const convoy = newConvoy('c7', village, load, 5000)
    expect(convoy).toMatchObject({ id: 'c7', village: village.id, load, leftAt: 5000, arrivesAt: 5000 + tripSeconds(village) * 1000 })
  })
})

describe('convoyProgress', () => {
  it('goes from 0 when the convoy leaves to 1 when it arrives', () => {
    expect(convoyProgress(convoyFrom1000To2000(), 1000)).toBe(0)
    expect(convoyProgress(convoyFrom1000To2000(), 1250)).toBe(0.25)
    expect(convoyProgress(convoyFrom1000To2000(), 2000)).toBe(1)
  })

  it('stays between 0 and 1 before it leaves and after it arrives', () => {
    expect(convoyProgress(convoyFrom1000To2000(), 0)).toBe(0)
    expect(convoyProgress(convoyFrom1000To2000(), 9000)).toBe(1)
  })
})

describe('convoyProgress at odd times', () => {
  // Screens draw the cart at this point along the road, so it must always be from 0 to 1.
  it('is 0, not NaN, when the time is NaN', () => {
    expect(convoyProgress(convoyFrom1000To2000(), Number.NaN)).toBe(0)
  })

  it('is 1 (arrived), not NaN, for a trip that takes no time at all', () => {
    const instant = { ...convoyFrom1000To2000(), arrivesAt: 1000 }
    expect(convoyProgress(instant, 1000)).toBe(1)
    expect(convoyProgress(instant, 999)).toBe(1)
  })

  it('is 0 a hair before it leaves', () => {
    expect(convoyProgress(convoyFrom1000To2000(), 999.9)).toBe(0)
  })
})

describe('convoys with troops', () => {
  const village = firstVillageOfNewGame()
  const escort = { rifleman: 1, guard: 2, mortarman: 0, priest: 0, pirate: 0 }

  it('a convoy with no troops is checked for raiders when it arrives, and is never frozen', () => {
    const convoy = newConvoy('c1', village, emptyResources(), 0)
    expect(convoy.troops).toEqual({ rifleman: 0, guard: 0, mortarman: 0, priest: 0, pirate: 0 })
    expect(convoy.roadCheckAt).toBeNull()
    expect(isFrozen(convoy)).toBe(false)
  })

  it('a convoy with troops is checked halfway along its road', () => {
    const convoy = newConvoy('c1', village, emptyResources(), 0, escort)
    expect(convoy.troops).toEqual(escort)
    expect(convoy.roadCheckAt).toBe(convoy.arrivesAt / 2)
  })

  it('a frozen convoy stays where it stopped', () => {
    const stopped = frozen(convoyFrom1000To2000(), 1500)
    expect(isFrozen(stopped)).toBe(true)
    expect(stopped.roadCheckAt).toBeNull()
    expect(convoyProgress(stopped, 1900)).toBeCloseTo(0.5)
  })

  it('moving again, it arrives later by the time it stood still, and carries on from where it stopped', () => {
    const moving = unfrozen(frozen(convoyFrom1000To2000(), 1500), 4500)
    expect(isFrozen(moving)).toBe(false)
    expect(moving.arrivesAt).toBe(5000)
    expect(convoyProgress(moving, 4500)).toBeCloseTo(0.5)
  })
})

describe('passedRoadCheck', () => {
  it('clears the halfway check, so raiders leave the convoy alone for the rest of its trip', () => {
    const escorted = { ...convoyFrom1000To2000(), troops: { ...noTroops(), guard: 1 }, roadCheckAt: 1500 }
    expect(passedRoadCheck(escorted)).toEqual({ ...escorted, roadCheckAt: null })
  })
})
