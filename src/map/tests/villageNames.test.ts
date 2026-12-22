import { describe, expect, it } from 'vitest'
import { VILLAGE_NAME_ENDS, VILLAGE_NAME_STARTS } from '../../config/map'
import { SeededDice } from '../../core/random'
import { rollVillageNames } from '../villageNames'

describe('rollVillageNames', () => {
  it('gives as many different names as asked for', () => {
    const names = rollVillageNames(new SeededDice(5), 5)
    expect(names).toHaveLength(5)
    expect(new Set(names).size).toBe(5)
  })

  it('makes each name from one start and one end in the config', () => {
    for (const name of rollVillageNames(new SeededDice(2), 5)) {
      const start = VILLAGE_NAME_STARTS.find((part) => name.startsWith(part) && VILLAGE_NAME_ENDS.includes(name.slice(part.length)))
      expect(start).toBeDefined()
    }
  })

  it('gives the same names for the same seed', () => {
    expect(rollVillageNames(new SeededDice(9), 5)).toEqual(rollVillageNames(new SeededDice(9), 5))
  })
})
