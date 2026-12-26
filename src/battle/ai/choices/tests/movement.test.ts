import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import { distance } from '../../../grid'
import { endOf, safestTile, tileToAttack, tileToFlee, tileToHold, tileToKite, walkableTiles } from '../movement'
import { makeEnemy, makePlayer, mapWithGaps, testMap } from '../../tests/testAi'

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

describe('tileToAttack', () => {
  it('stops on the tile next to the target when it can reach it', () => {
    const hero = makePlayer('a1', 0, 0)
    const skeleton = makeEnemy('e1', 3, 0, ['brute'])
    expect(tileToAttack(makeTestBattle([hero, skeleton]), skeleton, hero, 3)).toEqual({ x: 1, y: 0 })
  })

  it('stays put when it can already hit the target (the shortest walk wins a tie)', () => {
    const hero = makePlayer('a1', 0, 0)
    const skeleton = makeEnemy('e1', 1, 0, ['brute'])
    expect(tileToAttack(makeTestBattle([hero, skeleton]), skeleton, hero, 3)).toEqual({ x: 1, y: 0 })
  })

  it('edges toward a target it has no path to, counting steps around the walls only', () => {
    // A one-tile corridor along the top row, with a second adventurer standing in it.
    // The skeleton can't get past them to the hero, so it walks as close as the walls allow.
    const corridor = testMap([1, 2, 3, 4, 5, 6, 7].map((x) => ({ x, y: 1 })))
    const hero = makePlayer('a1', 0, 0)
    const blocker = makePlayer('a2', 3, 0)
    const skeleton = makeEnemy('e1', 7, 0, ['brute'])
    expect(tileToAttack(makeTestBattle([hero, blocker, skeleton], { map: corridor }), skeleton, hero, 3)).toEqual({ x: 4, y: 0 })
  })
})

describe('tileToKite', () => {
  it('of the tiles it can still shoot from, takes the one furthest from the adventurers', () => {
    const hero = makePlayer('a1', 2, 0)
    const archer = makeEnemy('e1', 3, 0, ['skirmisher'], { attackRange: 3 })
    const tile = tileToKite(makeTestBattle([hero, archer]), archer, hero, 3)
    expect(distance(tile, hero.tile)).toBe(3)
  })

  it('walks closer like a charger when no tile this turn gives a shot', () => {
    const hero = makePlayer('a1', 0, 0)
    const archer = makeEnemy('e1', 7, 5, ['skirmisher'], { attackRange: 2 })
    const battle = makeTestBattle([hero, archer])
    expect(tileToKite(battle, archer, hero, 3)).toEqual(tileToAttack(battle, archer, hero, 3))
  })
})

describe('tileToFlee', () => {
  it('runs to the reachable tile furthest from the adventurers', () => {
    const hero = makePlayer('a1', 0, 0)
    const coward = makeEnemy('e1', 4, 3, ['coward'])
    expect(tileToFlee(makeTestBattle([hero, coward]), coward, 3)).toEqual({ x: 7, y: 3 })
  })
})

describe('tileToHold', () => {
  const gap = { x: 3, y: 2 }

  it('walks onto the gap when it can reach it this turn', () => {
    const guard = makeEnemy('g1', 5, 2, ['guardian'])
    expect(tileToHold(makeTestBattle([guard], { map: mapWithGaps([2]) }), guard, gap, 3)).toEqual(gap)
  })

  it('stays put once it stands in the gap', () => {
    const guard = makeEnemy('g1', 3, 2, ['guardian'])
    expect(tileToHold(makeTestBattle([guard], { map: mapWithGaps([2]) }), guard, gap, 3)).toEqual(gap)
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
