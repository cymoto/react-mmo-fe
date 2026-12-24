import { describe, expect, it } from 'vitest'
import { eachRecord, eachUnit, eachVillage, hasVillageList, isRecord, numberOr, upgradeBattle, withBattle, withBattleMap } from '../saveData'

/** A change for the helpers to run: marks the object it was given. */
const mark = (item: Record<string, unknown>) => ({ ...item, marked: true })

describe('isRecord', () => {
  it('is true for plain objects and lists, and false for null, numbers and text', () => {
    expect(isRecord({ version: 1 })).toBe(true)
    expect(isRecord([])).toBe(true)
    expect(isRecord(null)).toBe(false)
    expect(isRecord(3)).toBe(false)
    expect(isRecord('save')).toBe(false)
  })
})

describe('eachRecord', () => {
  it('changes each plain object in a list and leaves the other items alone', () => {
    expect(eachRecord([{ id: 1 }, null, 'x', { id: 2 }], mark)).toEqual([{ id: 1, marked: true }, null, 'x', { id: 2, marked: true }])
  })

  it('passes anything that is not a list through untouched', () => {
    expect(eachRecord(undefined, mark)).toBeUndefined()
    expect(eachRecord({ id: 1 }, mark)).toEqual({ id: 1 })
  })
})

describe('withBattle and upgradeBattle', () => {
  it('change the battle of the quest under way', () => {
    expect(withBattle({ id: 'q1', battle: { turn: 1 } }, mark)).toEqual({ id: 'q1', battle: { turn: 1, marked: true } })
  })

  it('leave a quest with no battle, or no quest, as it was', () => {
    const atEvent = { id: 'q1', battle: null }
    expect(withBattle(atEvent, mark)).toBe(atEvent)
    expect(withBattle(null, mark)).toBeNull()
  })

  it('upgradeBattle also sets the new version, battle or not', () => {
    expect(upgradeBattle({ version: 3, activeQuest: null }, 4, mark)).toEqual({ version: 4, activeQuest: null })
    expect(upgradeBattle({ version: 3, activeQuest: { battle: {} } }, 4, mark)).toEqual({ version: 4, activeQuest: { battle: { marked: true } } })
  })
})

describe('eachUnit and withBattleMap', () => {
  it('change each unit, or the grid map, of a battle', () => {
    expect(eachUnit({ units: [{ id: 'a1' }, 7] }, mark)).toEqual({ units: [{ id: 'a1', marked: true }, 7] })
    expect(withBattleMap({ map: { cols: 8 } }, mark)).toEqual({ map: { cols: 8, marked: true } })
  })

  it('leave a battle with no list of units, or no map, as it was', () => {
    const battle = { units: 'broken', map: null }
    expect(eachUnit(battle, mark)).toBe(battle)
    expect(withBattleMap(battle, mark)).toBe(battle)
  })
})

describe('eachVillage', () => {
  it('changes each village of the world map', () => {
    expect(eachVillage({ villages: [{ id: 'v1' }] }, mark)).toEqual({ villages: [{ id: 'v1', marked: true }] })
    expect(hasVillageList({ villages: [] })).toBe(true)
  })

  it('leaves a map with no list of villages as it was', () => {
    const map = { villages: 'none' }
    expect(eachVillage(map, mark)).toBe(map)
    expect(hasVillageList(map)).toBe(false)
    expect(hasVillageList(null)).toBe(false)
  })
})

describe('numberOr', () => {
  it('gives the number, or the fallback for anything else', () => {
    expect(numberOr(5, 0)).toBe(5)
    expect(numberOr('5', 0)).toBe(0)
    expect(numberOr(undefined, 9)).toBe(9)
  })
})
