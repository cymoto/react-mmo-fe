import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../core/random'
import { rollVillageNames } from '../villageNames'

describe('rollVillageNames', () => {
  it('gives as many different names as asked for', () => {
    const names = rollVillageNames(new SeededDice(5), 5)
    expect(names).toHaveLength(5)
    expect(new Set(names).size).toBe(5)
  })

  it('gives the same names for the same seed', () => {
    expect(rollVillageNames(new SeededDice(9), 5)).toEqual(rollVillageNames(new SeededDice(9), 5))
  })
})
