import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import { endOf, safestTile, walkableTiles } from '../walkOptions'
import { makeEnemy, makePlayer } from '../../tests/testAi'

describe('walkableTiles', () => {
  it('includes the tile the unit stands on, and every tile within its move range', () => {
    const skeleton = makeEnemy('e1', 4, 3, ['brute'])
    const tiles = walkableTiles(makeTestBattle([skeleton]), skeleton, 1)
    expect(tiles).toHaveLength(5)
    expect(tiles).toContainEqual({ x: 4, y: 3 })
  })

  it('leaves out tiles where someone else stands', () => {
    const skeleton = makeEnemy('e1', 4, 3, ['brute'])
    const battle = makeTestBattle([skeleton, makeEnemy('e2', 5, 3, ['brute'])])
    expect(walkableTiles(battle, skeleton, 1)).not.toContainEqual({ x: 5, y: 3 })
  })
})

describe('endOf', () => {
  it('is the last tile of a walk', () => {
    expect(endOf([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }])).toEqual({ x: 1, y: 1 })
  })
})

describe('safestTile', () => {
  const battle = makeTestBattle([makePlayer('a1', 0, 0)])

  it('is the tile furthest from every adventurer', () => {
    expect(safestTile(battle, [{ x: 1, y: 1 }, { x: 5, y: 5 }, { x: 3, y: 3 }])).toEqual({ x: 5, y: 5 })
  })

  it('takes the first one listed on a tie', () => {
    expect(safestTile(battle, [{ x: 2, y: 3 }, { x: 3, y: 2 }])).toEqual({ x: 2, y: 3 })
  })
})
