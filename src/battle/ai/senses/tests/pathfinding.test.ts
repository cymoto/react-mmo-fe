import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import { stepsToHit, stepsToHitFromHere } from '../pathfinding'
import { makeEnemy, makePlayer, testMap } from '../../tests/testAi'

const target = makePlayer('a1', 0, 0)

describe('stepsToHitFromHere', () => {
  it('gives the same steps as stepsToHit from where the unit stands (it just stops searching once it gets there)', () => {
    const walls = [0, 1, 2, 3, 4].map((y) => ({ x: 2, y }))
    const skeleton = makeEnemy('e1', 4, 0, ['brute'])
    const battle = makeTestBattle([target, skeleton], { map: testMap(walls) })
    expect(stepsToHitFromHere(battle, skeleton, target)).toBe(13)
    expect(stepsToHitFromHere(makeTestBattle([target, skeleton]), skeleton, target)).toBe(3)
  })

  it('is Infinity when there is no way', () => {
    const walls = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }]
    const skeleton = makeEnemy('e1', 4, 0, ['brute'])
    expect(stepsToHitFromHere(makeTestBattle([target, skeleton], { map: testMap(walls) }), skeleton, target)).toBe(Infinity)
  })
})

describe('stepsToHit', () => {
  it('counts the steps to the nearest tile from where the unit can hit the target', () => {
    const skeleton = makeEnemy('e1', 4, 0, ['brute'])
    expect(stepsToHit(makeTestBattle([target, skeleton]), skeleton, target)(skeleton.tile)).toBe(3)
  })

  it('is 0 when the unit can already hit the target from where it stands', () => {
    const archer = makeEnemy('e1', 3, 0, ['brute'], { attackRange: 3 })
    expect(stepsToHit(makeTestBattle([target, archer]), archer, target)(archer.tile)).toBe(0)
  })

  it('finds the way around walls', () => {
    // A wall down column 2 with a gap only at the bottom row.
    const walls = [0, 1, 2, 3, 4].map((y) => ({ x: 2, y }))
    const skeleton = makeEnemy('e1', 4, 0, ['brute'])
    const battle = makeTestBattle([target, skeleton], { map: testMap(walls) })
    expect(stepsToHit(battle, skeleton, target)(skeleton.tile)).toBe(13)
  })

  it('is Infinity when walls shut the target in', () => {
    const walls = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }]
    const skeleton = makeEnemy('e1', 4, 0, ['brute'])
    const battle = makeTestBattle([target, skeleton], { map: testMap(walls) })
    expect(stepsToHit(battle, skeleton, target)(skeleton.tile)).toBe(Infinity)
  })

  describe('in a one-tile corridor along the top row', () => {
    const walls = [1, 2, 3, 4, 5, 6, 7].map((x) => ({ x, y: 1 }))
    const map = testMap(walls)
    const skeleton = makeEnemy('e1', 7, 0, ['brute'])

    it('an adventurer standing in the corridor blocks the way', () => {
      const blocker = makePlayer('a2', 3, 0)
      const battle = makeTestBattle([target, blocker, skeleton], { map })
      expect(stepsToHit(battle, skeleton, target)(skeleton.tile)).toBe(Infinity)
    })

    it('an ally standing in the corridor can be walked past', () => {
      const ally = makeEnemy('e2', 3, 0, ['brute'])
      const battle = makeTestBattle([target, ally, skeleton], { map })
      expect(stepsToHit(battle, skeleton, target)(skeleton.tile)).toBe(6)
    })
  })
})
