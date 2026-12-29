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
  // Who gets hit is whoToHitFrom's choice (see targeting/tests/whoToHit.test.ts);
  // here we only check the plan keeps the mode and tile it was given.
  const skeleton = makeEnemy('e1', 7, 0, ['brute'])
  const strong = makePlayer('strong', 2, 1, { hp: 20 })
  const weak = makePlayer('weak', 3, 2, { hp: 5 })
  const battle = makeTestBattle([strong, weak, skeleton])

  it('walks to the tile and hits whoever whoToHitFrom picks from there (the weakest in reach), keeping the mode', () => {
    // From (3,1) both heroes are in reach; with no favorite, the weaker one is hit.
    const tile = { x: 3, y: 1 }
    expect(walkThenHit(battle, skeleton, 'fleeing', tile, undefined)).toEqual({ mode: 'fleeing', moveTo: tile, targetId: 'weak' })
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
