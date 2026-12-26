import { describe, expect, it } from 'vitest'
import { structureUnit } from '../../../board/structures'
import { makeTestBattle } from '../../../tests/testBattle'
import {
  everyTile,
  isRanged,
  livingAllies,
  livingCarts,
  livingCartsAndPlayers,
  livingDoors,
  livingPlayers,
  protectedAllies,
  stepCounter,
  stepsToNearestPlayer,
} from '../battleView'
import { makeEnemy, makePlayer, mapWithGaps, testMap } from '../../tests/testAi'

const ids = (units: { id: string }[]) => units.map((unit) => unit.id)

describe('livingPlayers and livingAllies', () => {
  const battle = makeTestBattle([
    makePlayer('a1', 0, 0),
    makePlayer('fallen', 1, 0, { hp: 0 }),
    makeEnemy('e1', 5, 0, ['brute']),
    makeEnemy('e2', 6, 0, ['brute']),
    makeEnemy('e3', 7, 0, ['brute'], { hp: 0 }),
  ])

  it('lists the adventurers still standing', () => {
    expect(ids(livingPlayers(battle))).toEqual(['a1'])
  })

  it("lists a unit's living allies, leaving out itself", () => {
    expect(ids(livingAllies(battle, battle.units[2]))).toEqual(['e2'])
  })
})

describe('isRanged', () => {
  it('is true for anyone who can hit from 2 or more tiles away', () => {
    expect(isRanged(makeEnemy('e1', 0, 0, [], { attackRange: 1 }))).toBe(false)
    expect(isRanged(makeEnemy('e1', 0, 0, [], { attackRange: 2 }))).toBe(true)
  })
})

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

describe('protectedAllies', () => {
  const guard = makeEnemy('g1', 4, 4, ['guardian'])
  const battle = makeTestBattle([
    guard,
    makeEnemy('wizard', 5, 5, ['vulnerable']),
    makeEnemy('archer', 6, 5, ['brute'], { attackRange: 3 }),
    makeEnemy('ranged-guard', 7, 5, ['guardian'], { attackRange: 3 }),
    makeEnemy('brute', 7, 4, ['brute']),
  ])

  it('is the vulnerable allies and the ranged ones, but not ranged guardians or plain melee fighters', () => {
    expect(ids(protectedAllies(battle, guard))).toEqual(['wizard', 'archer'])
  })
})

describe('everyTile', () => {
  it('lists every tile row by row, left to right', () => {
    const tiles = everyTile({ ...testMap(), cols: 2, rows: 2 })
    expect(tiles).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }])
  })
})

describe('livingCarts, livingDoors and livingCartsAndPlayers', () => {
  const battle = makeTestBattle([
    makePlayer('t1', 0, 0),
    structureUnit('door', 'door-1', { x: 3, y: 2 }, 1),
    { ...structureUnit('door', 'door-2', { x: 3, y: 3 }, 2), hp: 0 },
    structureUnit('cart', 'cart', { x: 4, y: 2 }),
    makeEnemy('e1', 7, 0, ['brute']),
  ])

  it('lists the cart and the doors still standing, apart from the people', () => {
    expect(ids(livingCarts(battle))).toEqual(['cart'])
    expect(ids(livingDoors(battle))).toEqual(['door-1'])
    expect(ids(livingPlayers(battle))).toEqual(['t1'])
  })

  it('puts the cart first, then the adventurers, and leaves the doors out', () => {
    expect(ids(livingCartsAndPlayers(battle))).toEqual(['cart', 't1'])
  })

  it('is just the adventurers when there is no cart', () => {
    expect(ids(livingCartsAndPlayers(makeTestBattle([makePlayer('a1', 0, 0)])))).toEqual(['a1'])
  })
})
