import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import { holdFire, stayPut, walkThenHit } from '../plan'
import { makeEnemy, makePlayer } from '../../tests/testAi'

describe('stayPut', () => {
  it('stands on its own tile and hits nobody', () => {
    const skeleton = makeEnemy('e1', 4, 4, ['brute'])
    expect(stayPut(skeleton, 'waiting')).toEqual({ mode: 'waiting', moveTo: { x: 4, y: 4 }, targetId: null })
  })
})

describe('walkThenHit', () => {
  const skeleton = makeEnemy('e1', 7, 0, ['brute'])
  const strong = makePlayer('strong', 2, 1, { hp: 20 })
  const weak = makePlayer('weak', 3, 2, { hp: 5 })
  const far = makePlayer('far', 0, 5, { hp: 1 })
  const battle = makeTestBattle([strong, weak, far, skeleton])
  // From (3,1) the skeleton can hit both `strong` (left of it) and `weak` (below it).
  const tile = { x: 3, y: 1 }

  it('hits the favorite target when it is in reach from the tile', () => {
    expect(walkThenHit(battle, skeleton, 'attacking', tile, strong).targetId).toBe('strong')
  })

  it('otherwise hits the weakest adventurer in reach', () => {
    expect(walkThenHit(battle, skeleton, 'attacking', tile, far).targetId).toBe('weak')
    expect(walkThenHit(battle, skeleton, 'fleeing', tile, undefined).targetId).toBe('weak')
  })

  it('hits nobody when no one is in reach, and keeps the mode and tile it was given', () => {
    expect(walkThenHit(battle, skeleton, 'guarding', { x: 6, y: 4 }, strong)).toEqual({ mode: 'guarding', moveTo: { x: 6, y: 4 }, targetId: null })
  })
})

describe('holdFire', () => {
  it('keeps the walk but drops the hit', () => {
    const plan = { mode: 'shooting' as const, moveTo: { x: 1, y: 1 }, targetId: 'a1' }
    expect(holdFire(plan)).toEqual({ mode: 'shooting', moveTo: { x: 1, y: 1 }, targetId: null })
  })
})
