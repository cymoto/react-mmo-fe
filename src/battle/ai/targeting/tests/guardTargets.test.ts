import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import { allyInMostDanger, nearestPlayerTo } from '../guardTargets'
import { makeEnemy, makePlayer } from '../../tests/testAi'

describe('allyInMostDanger', () => {
  it('is the protected ally with an adventurer fewest steps away', () => {
    const guard = makeEnemy('g1', 4, 4, ['guardian'])
    const safe = makeEnemy('safe', 7, 5, ['vulnerable'])
    const inDanger = makeEnemy('danger', 2, 1, ['vulnerable'])
    const battle = makeTestBattle([makePlayer('a1', 0, 0), guard, safe, inDanger])
    expect(allyInMostDanger(battle, guard).id).toBe('danger')
  })
})

describe('nearestPlayerTo', () => {
  it('is the living adventurer fewest steps away, the first listed on a tie', () => {
    const wizard = makeEnemy('wizard', 4, 4, ['vulnerable'])
    const battle = makeTestBattle([makePlayer('far', 0, 0), makePlayer('tie1', 4, 2), makePlayer('tie2', 6, 4), makePlayer('fallen', 4, 5, { hp: 0 }), wizard])
    expect(nearestPlayerTo(battle, wizard).id).toBe('tie1')
  })
})
