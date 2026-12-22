import { describe, expect, it } from 'vitest'
import { CONVOY_MIN_TRIP_SECONDS, CONVOY_TRIP_SECONDS, STABLE_TRIP_KEEP } from '../../config/map'
import { createNewGame } from '../../core/gameState'
import { tripSeconds } from '../convoys'
import type { Village } from '../villages'

/** The first village of a new game, with this many stables. */
function villageWithStables(stable: number): Village {
  const village = createNewGame(0, 1).map.villages[0]
  return { ...village, buildings: { ...village.buildings, stable } }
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
