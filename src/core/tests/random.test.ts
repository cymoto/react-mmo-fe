import { describe, expect, it } from 'vitest'
import { SeededDice } from '../random'

describe('SeededDice', () => {
  it('gives the same rolls for the same seed', () => {
    const first = new SeededDice(42)
    const second = new SeededDice(42)
    const rollsA = [first.rollBetween(1, 6), first.rollBetween(1, 6), first.rollBetween(1, 6)]
    const rollsB = [second.rollBetween(1, 6), second.rollBetween(1, 6), second.rollBetween(1, 6)]
    expect(rollsA).toEqual(rollsB)
  })

  it('gives different rolls for a different seed', () => {
    const a = new SeededDice(1)
    const b = new SeededDice(2)
    const fromA = Array.from({ length: 10 }, () => a.rollBetween(1, 1000))
    const fromB = Array.from({ length: 10 }, () => b.rollBetween(1, 1000))
    expect(fromA).not.toEqual(fromB)
  })

  it('rolls whole numbers inside the range, both ends included', () => {
    const dice = new SeededDice(7)
    const rolls = Array.from({ length: 500 }, () => dice.rollBetween(1, 6))
    expect(rolls.every((roll) => Number.isInteger(roll) && roll >= 1 && roll <= 6)).toBe(true)
    expect(new Set(rolls)).toEqual(new Set([1, 2, 3, 4, 5, 6]))
  })

  it('hands back its new seed so the next roll can carry on from it', () => {
    const dice = new SeededDice(42)
    dice.rollBetween(1, 6)
    const carriedOn = new SeededDice(dice.seed)
    const fresh = new SeededDice(42)
    fresh.rollBetween(1, 6)
    expect(carriedOn.rollBetween(1, 100)).toBe(fresh.rollBetween(1, 100))
  })

  it('picks one item from a list', () => {
    const dice = new SeededDice(3)
    const picked = dice.pickFrom(['a', 'b', 'c'])
    expect(['a', 'b', 'c']).toContain(picked)
  })
})

// Lists picked from can be short: these check the ends never read outside the list.
describe('picking from short lists', () => {
  it('always picks the only item of a one-item list', () => {
    const dice = new SeededDice(7)
    for (let roll = 0; roll < 50; roll++) expect(dice.pickFrom(['only'])).toBe('only')
  })

  it('gives undefined (not a crash) for an empty list, so callers must check first', () => {
    expect(new SeededDice(7).pickFrom([])).toBeUndefined()
  })

  it('rolls exactly that number when min and max are the same', () => {
    const dice = new SeededDice(7)
    for (let roll = 0; roll < 50; roll++) expect(dice.rollBetween(3, 3)).toBe(3)
  })

  it('always picks inside the list, over many rolls', () => {
    const dice = new SeededDice(11)
    const items = ['a', 'b', 'c']
    for (let roll = 0; roll < 1000; roll++) expect(items).toContain(dice.pickFrom(items))
  })
})
