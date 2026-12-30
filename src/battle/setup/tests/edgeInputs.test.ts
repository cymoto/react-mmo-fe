/**
 * Edge inputs for setting up a quest battle: an empty party, quest events
 * that add a fractional or NaN number of enemies (saved quest data can hold
 * anything), and the lowest and highest terrain rolls.
 *
 * Why: `Array(count)` throws for a count that isn't a whole number 0 or more.
 * (Enough starting tiles for the biggest party is checked in setup.test.ts.)
 */
import { describe, expect, it } from 'vitest'
import { enemyLineup } from '../enemyLineup'
import { generateTerrain, sidesConnect } from '../terrain'
import { fixedDice } from '../../tests/testDice'

describe('enemyLineup with edge inputs', () => {
  it('brings one minion for a party of 0', () => {
    expect(enemyLineup([], 0, {})).toHaveLength(1)
  })

  it('adds a whole number of enemies (rounded down) for a fractional count, instead of breaking', () => {
    const plain = enemyLineup([], 2, {})
    expect(enemyLineup([], 2, { skeleton: 1.5 })).toHaveLength(plain.length + 1)
  })

  it('ignores a NaN or endless count', () => {
    const plain = enemyLineup([], 2, {})
    expect(enemyLineup([], 2, { skeleton: Number.NaN })).toEqual(plain)
    expect(enemyLineup([], 2, { skeleton: Infinity })).toEqual(plain)
    expect(enemyLineup([], 2, { skeleton: -Infinity })).toEqual(plain)
  })
})

describe('generateTerrain with the lowest and highest rolls', () => {
  it('makes a map whose sides still connect, every feature tile on the map, for a roll of 0 and a roll just under 1', () => {
    for (const roll of [0, 0.999999]) {
      const map = generateTerrain(fixedDice(roll))
      expect(sidesConnect(map)).toBe(true)
      const inside = (tile: { x: number; y: number }) => tile.x >= 0 && tile.y >= 0 && tile.x < map.cols && tile.y < map.rows
      expect([...map.walls, ...map.lakes, ...map.forests].every(inside)).toBe(true)
    }
  })
})
