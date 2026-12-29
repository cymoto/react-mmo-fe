import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { pickWeighted } from '../weightedPick'

describe('pickWeighted', () => {
  it('never picks an item with weight 0', () => {
    const dice = new SeededDice(1)
    for (let i = 0; i < 50; i++) {
      expect(pickWeighted(['never', 'always'], (item) => (item === 'never' ? 0 : 1), dice)).toBe('always')
    }
  })

  it('gives undefined when every weight is 0 or the list is empty', () => {
    expect(pickWeighted(['a', 'b'], () => 0, new SeededDice(1))).toBeUndefined()
    expect(pickWeighted([], () => 1, new SeededDice(1))).toBeUndefined()
  })

  // A weight missing from the quest data reads as undefined, and undefined times a number is NaN.
  it('counts a weight that is not a number (NaN) as 0, so the other items still come up fairly', () => {
    const dice = new SeededDice(3)
    const weightOf = (item: string) => (item === 'broken' ? Number.NaN : 1)
    const picked = new Set<string | undefined>()
    for (let i = 0; i < 100; i++) picked.add(pickWeighted(['a', 'b', 'broken'], weightOf, dice))
    expect([...picked].sort()).toEqual(['a', 'b'])
  })

  it('picks a heavier item more often', () => {
    const dice = new SeededDice(7)
    let heavy = 0
    for (let i = 0; i < 1000; i++) {
      if (pickWeighted(['light', 'heavy'], (item) => (item === 'heavy' ? 3 : 1), dice) === 'heavy') heavy++
    }
    // About 750 of 1000. A wide range so the test only checks "clearly more often".
    expect(heavy).toBeGreaterThan(650)
    expect(heavy).toBeLessThan(850)
  })

  it('picks the same item for the same seed', () => {
    const pick = () => pickWeighted(['a', 'b', 'c', 'd'], () => 1, new SeededDice(42))
    expect(pick()).toBe(pick())
  })
})
