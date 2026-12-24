// Tests for the small map helpers the world clock and fights use:
// naming a village in news, sending troops home, and finding, changing and
// removing convoys on the road.
import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../core/random'
import { noTroops } from '../../config/troops'
import { newConvoy } from '../convoys/convoys'
import { emptyResources } from '../resources'
import { findConvoy, findVillage, newWorldMap, replaceConvoy, villageNameOf, withTroopsHome, withoutConvoy, type WorldMap } from '../worldMap'

/** A new map with two convoys on the road, "c1" from v1 and "c2" from v2. */
function mapWithTwoConvoys(): WorldMap {
  const map = newWorldMap(new SeededDice(1), 0)
  const [first, second] = map.villages
  return { ...map, convoys: [newConvoy('c1', first, emptyResources(), 0), newConvoy('c2', second, emptyResources(), 0)] }
}

describe('villageNameOf', () => {
  it("gives the village's name, or \"a village\" for an id that isn't on the map", () => {
    const map = mapWithTwoConvoys()
    expect(villageNameOf(map, 'v1')).toBe(map.villages[0].name)
    expect(villageNameOf(map, 'nowhere')).toBe('a village')
  })
})

describe('withTroopsHome', () => {
  it('adds the troops to the ones already at home in the village', () => {
    const map = mapWithTwoConvoys()
    const once = withTroopsHome(map, 'v1', { ...noTroops(), guard: 2 })
    const twice = withTroopsHome(once, 'v1', { ...noTroops(), guard: 1, priest: 1 })
    expect(findVillage(twice, 'v1')!.troops).toEqual({ ...noTroops(), guard: 3, priest: 1 })
  })

  it("leaves the map as it is for a village that isn't there", () => {
    const map = mapWithTwoConvoys()
    expect(withTroopsHome(map, 'nowhere', { ...noTroops(), guard: 2 })).toBe(map)
  })
})

describe('convoys on the map', () => {
  it('finds a convoy by id, or undefined if it is not on the road', () => {
    const map = mapWithTwoConvoys()
    expect(findConvoy(map, 'c2')?.village).toBe('v2')
    expect(findConvoy(map, 'c9')).toBeUndefined()
  })

  it('swaps one convoy for a changed copy and keeps the order', () => {
    const map = mapWithTwoConvoys()
    const changed = { ...map.convoys[0], frozenAt: 5 }
    const after = replaceConvoy(map, changed)
    expect(after.convoys.map((convoy) => convoy.id)).toEqual(['c1', 'c2'])
    expect(after.convoys[0]).toBe(changed)
    expect(after.convoys[1]).toBe(map.convoys[1])
  })

  it('takes one convoy off the road and leaves the rest', () => {
    const map = mapWithTwoConvoys()
    expect(withoutConvoy(map, 'c1').convoys.map((convoy) => convoy.id)).toEqual(['c2'])
    expect(withoutConvoy(map, 'c9').convoys).toEqual(map.convoys)
  })
})
