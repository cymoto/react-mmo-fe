import { describe, expect, it } from 'vitest'
import { CONVOY_MIN_TRIP_SECONDS, CONVOY_TRIP_SECONDS, STABLE_TRIP_KEEP } from '../../config/map'
import { createNewGame } from '../../core/gameState'
import { convoyProgress, newConvoy, tripSeconds, type Convoy } from '../convoys'
import { emptyResources } from '../resources'
import { firstVillageOfNewGame, withBuildings } from './testMap'
import type { Village } from '../villages'

/** The first village of a new game, with this many stables. */
function villageWithStables(stable: number): Village {
  return withBuildings(firstVillageOfNewGame(), { stable })
}

/** A convoy on the road from time 1000 to time 2000. */
function convoyFrom1000To2000(): Convoy {
  return { id: 'c1', village: 'v1', load: emptyResources(), leftAt: 1000, arrivesAt: 2000 }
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
    expect(convoy).toEqual({ id: 'c7', village: village.id, load, leftAt: 5000, arrivesAt: 5000 + tripSeconds(village) * 1000 })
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
