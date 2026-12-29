import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import { chooseTarget } from '../targeting'
import { makeEnemy, makePlayer } from '../../tests/testAi'

describe('the crowd_hunter tag on an enemy without the flame breath', () => {
  it('goes for the hero standing in the biggest group, even past a nearer lone hero', () => {
    const lone = makePlayer('lone', 5, 0)
    const crowd = [makePlayer('a1', 1, 4), makePlayer('a2', 2, 4), makePlayer('a3', 1, 5)]
    const brute = makeEnemy('e1', 7, 0, ['crowd_hunter'])
    const battle = makeTestBattle([lone, ...crowd, brute])
    expect(crowd.map((hero) => hero.id)).toContain(chooseTarget(battle, brute)?.id)
    // A plain brute goes for the nearest instead.
    const plain = makeEnemy('e1', 7, 0, ['brute'])
    expect(chooseTarget(makeTestBattle([lone, ...crowd, plain]), plain)?.id).toBe('lone')
  })

  it('picks the nearest of the group on a tie in group size', () => {
    const crowd = [makePlayer('far', 0, 5), makePlayer('near', 1, 4)]
    const brute = makeEnemy('e1', 7, 0, ['crowd_hunter'])
    expect(chooseTarget(makeTestBattle([...crowd, brute]), brute)?.id).toBe('near')
  })
})
