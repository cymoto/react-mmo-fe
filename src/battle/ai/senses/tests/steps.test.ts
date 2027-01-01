import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import { stepCounter, stepsToNearestPlayer } from '../steps'
import { makePlayer, mapWithGaps } from '../../tests/testAi'

describe('stepCounter', () => {
  it('counts steps around the mountains', () => {
    const battle = makeTestBattle([], { map: mapWithGaps([5]) })
    // From (2,0) down to the gap at (3,5) and back up to (4,0): 6 + 6 steps.
    expect(stepCounter(battle, { x: 2, y: 0 })({ x: 4, y: 0 })).toBe(12)
  })

  it('gives Infinity for a tile that cannot be reached', () => {
    const battle = makeTestBattle([], { map: mapWithGaps([]) })
    expect(stepCounter(battle, { x: 0, y: 0 })({ x: 7, y: 0 })).toBe(Infinity)
  })
})

describe('stepsToNearestPlayer', () => {
  it('is the fewest steps to any living adventurer', () => {
    const battle = makeTestBattle([makePlayer('a1', 0, 0), makePlayer('a2', 7, 5), makePlayer('fallen', 4, 4, { hp: 0 })])
    expect(stepsToNearestPlayer(battle, { x: 5, y: 5 })).toBe(2)
  })

  it('is Infinity once every adventurer has fallen', () => {
    expect(stepsToNearestPlayer(makeTestBattle([makePlayer('a1', 0, 0, { hp: 0 })]), { x: 5, y: 5 })).toBe(Infinity)
  })
})
