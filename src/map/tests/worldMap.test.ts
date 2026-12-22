import { describe, expect, it } from 'vitest'
import { MAP_LOG_LINES, VILLAGE_SPOTS } from '../../config/map'
import { SeededDice } from '../../core/random'
import { emptySupplies } from '../resources'
import { addMapLog, counted, emptyTally, findVillage, newWorldMap, replaceVillage } from '../worldMap'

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
