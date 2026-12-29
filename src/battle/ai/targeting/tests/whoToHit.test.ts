import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import { whoToHitFrom } from '../whoToHit'
import { makeEnemy, makePlayer } from '../../tests/testAi'

describe('whoToHitFrom', () => {
  const skeleton = makeEnemy('e1', 7, 0, ['brute'])
  const strong = makePlayer('strong', 2, 1, { hp: 20 })
  const weak = makePlayer('weak', 3, 2, { hp: 5 })
  const far = makePlayer('far', 0, 5, { hp: 1 })
  const battle = makeTestBattle([strong, weak, far, skeleton])
  // From (3,1) the skeleton can hit both `strong` (left of it) and `weak` (below it).
  const tile = { x: 3, y: 1 }

  it('is the favorite target when it is in reach from the tile', () => {
    expect(whoToHitFrom(battle, skeleton, tile, strong)?.id).toBe('strong')
  })

  it('is otherwise the weakest adventurer in reach', () => {
    expect(whoToHitFrom(battle, skeleton, tile, far)?.id).toBe('weak')
    expect(whoToHitFrom(battle, skeleton, tile, undefined)?.id).toBe('weak')
  })

  it('is nobody when no one is in reach', () => {
    expect(whoToHitFrom(battle, skeleton, { x: 6, y: 4 }, strong)).toBeUndefined()
  })
})
