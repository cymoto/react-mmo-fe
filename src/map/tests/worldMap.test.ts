import { describe, expect, it } from 'vitest'
import { MAP_LOG_LINES, VILLAGE_SPOTS } from '../../config/map'
import { SeededDice } from '../../core/random'
import { noTroops } from '../../config/troops'
import { newConvoy } from '../convoys/convoys'
import { emptyResources, emptySupplies } from '../resources'
import {
  addMapLog,
  counted,
  emptyTally,
  findConvoy,
  findVillage,
  newWorldMap,
  replaceConvoy,
  replaceVillage,
  villageNameOf,
  withTroopsHome,
  withoutConvoy,
  type WorldMap,
} from '../worldMap'

const newMap = () => newWorldMap(new SeededDice(1), 1000)

describe('a new world map', () => {
  it('has one named village per spot, with ids v1, v2...', () => {
    const map = newMap()
    expect(map.villages).toHaveLength(VILLAGE_SPOTS.length)
    expect(map.villages.map((village) => village.id)).toEqual(VILLAGE_SPOTS.map((_, index) => `v${index + 1}`))
    expect(map.villages.every((village) => village.name.length > 0)).toBe(true)
  })

  it('starts with no kingdom name, no convoys, no supplies, no news and nothing counted, its clock at the start time', () => {
    const map = newMap()
    expect(map).toMatchObject({ kingdomName: null, convoys: [], supplies: emptySupplies(), clock: 1000, nextConvoyNumber: 1, log: [], tally: emptyTally() })
  })
})

describe('map news', () => {
  it('adds lines at the end and keeps only the newest few', () => {
    let map = newMap()
    for (let line = 1; line <= MAP_LOG_LINES + 2; line++) map = addMapLog(map, `line ${line}`)
    expect(map.log).toHaveLength(MAP_LOG_LINES)
    expect(map.log[0]).toBe('line 3')
    expect(map.log[MAP_LOG_LINES - 1]).toBe(`line ${MAP_LOG_LINES + 2}`)
  })
})

describe('the map tally', () => {
  it('starts at 0 and counts one more of a thing at a time', () => {
    expect(emptyTally()).toEqual({ convoysArrived: 0, convoysRobbed: 0, raidsBeaten: 0, raidsLost: 0 })
    const map = counted(counted(newMap(), 'raidsLost'), 'raidsLost')
    expect(map.tally).toEqual({ ...emptyTally(), raidsLost: 2 })
  })
})

describe('finding and replacing villages', () => {
  it('finds a village by id, or nothing for an id that isn’t on the map', () => {
    const map = newMap()
    expect(findVillage(map, 'v2')).toBe(map.villages[1])
    expect(findVillage(map, 'v9')).toBeUndefined()
  })

  it('swaps one village for a changed copy, leaving the others alone', () => {
    const map = newMap()
    const renamed = { ...map.villages[2], name: 'Newtown' }
    const after = replaceVillage(map, renamed)
    expect(after.villages[2]).toBe(renamed)
    expect(after.villages.filter((_, index) => index !== 2)).toEqual(map.villages.filter((_, index) => index !== 2))
  })
})

// The small map helpers the world clock and fights use: naming a village in news,
// sending troops home, and finding, changing and removing convoys on the road.
/** A new map with two convoys on the road, "c1" from v1 and "c2" from v2. */
const mapWithTwoConvoys = (): WorldMap => {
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
  it("adds the troops to the ones already at home in the village, and leaves the map as it is for a village that isn't there", () => {
    const map = mapWithTwoConvoys()
    const once = withTroopsHome(map, 'v1', { ...noTroops(), guard: 2 })
    const twice = withTroopsHome(once, 'v1', { ...noTroops(), guard: 1, priest: 1 })
    expect(findVillage(twice, 'v1')!.troops).toEqual({ ...noTroops(), guard: 3, priest: 1 })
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
