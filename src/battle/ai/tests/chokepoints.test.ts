import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../tests/testBattle'
import type { BattleMap, Tile } from '../../grid'
import { raiseIce } from '../../iceWall'
import { chokepointToHold, findChokepoints, openSides } from '../chokepoints'
import { makeEnemy, makePlayer } from './testAi'

/**
 * The test maps are 8 by 6 with a line of mountains down column 3, so the
 * adventurers (on the left) have to come through a gap to reach the enemies'
 * frail allies (on the right). `gaps` lists the rows left open.
 */
function mountainLine(gaps: number[]): Tile[] {
  return [0, 1, 2, 3, 4, 5].filter((y) => !gaps.includes(y)).map((y) => ({ x: 3, y }))
}

function mapWith(walls: Tile[], lakes: Tile[] = []): BattleMap {
  return { cols: 8, rows: 6, walls, lakes, forests: [] }
}

const tilesOf = (map: BattleMap, heroes: Tile[], allies: Tile[]) => findChokepoints(map, heroes, allies).map((point) => point.tile)

describe('openSides', () => {
  it('counts the sides of a tile that can be walked onto', () => {
    const map = mapWith(mountainLine([2]))
    expect(openSides(map, { x: 5, y: 2 })).toBe(4) // out in the open
    expect(openSides(map, { x: 7, y: 2 })).toBe(3) // the map edge counts as closed
    expect(openSides(map, { x: 7, y: 0 })).toBe(2) // a corner
    expect(openSides(map, { x: 3, y: 2 })).toBe(2) // the gap: mountains above and below
  })

  it('counts lakes as closed too', () => {
    const map = mapWith([], [{ x: 3, y: 1 }, { x: 3, y: 3 }])
    expect(openSides(map, { x: 3, y: 2 })).toBe(2)
  })
})

describe('findChokepoints', () => {
  const hero = { x: 0, y: 2 }
  const ally = { x: 6, y: 2 }

  it('finds the single gap in a line of mountains', () => {
    expect(tilesOf(mapWith(mountainLine([2])), [hero], [ally])).toEqual([{ x: 3, y: 2 }])
  })

  it('finds a gap made by lakes the same way', () => {
    const lakes = mountainLine([4])
    expect(tilesOf(mapWith([], lakes), [hero], [ally])).toEqual([{ x: 3, y: 4 }])
  })

  it('finds nothing on an open map: there is always another way around', () => {
    expect(tilesOf(mapWith([]), [hero], [ally])).toEqual([])
  })

  it('finds nothing when the mountains have no gap at all (nobody can get through)', () => {
    expect(tilesOf(mapWith(mountainLine([])), [hero], [ally])).toEqual([])
  })

  it('does not count a gap two tiles wide (a first guess: only one-tile gaps are held)', () => {
    expect(tilesOf(mapWith(mountainLine([2, 3])), [hero], [ally])).toEqual([])
  })

  it('does not count a gap the adventurer is already past', () => {
    const pastTheGap = { x: 5, y: 4 }
    expect(tilesOf(mapWith(mountainLine([2])), [pastTheGap], [ally])).toEqual([])
  })

  it('does not count the tile an adventurer or the ally stands on', () => {
    const inTheGap = { x: 3, y: 2 }
    expect(tilesOf(mapWith(mountainLine([2])), [inTheGap], [ally])).toEqual([])
  })

  describe('with two gaps (rows 1 and 4)', () => {
    const map = mapWith(mountainLine([1, 4]))

    it('counts only the gap on the adventurer’s shortest way to the ally', () => {
      expect(tilesOf(map, [{ x: 0, y: 1 }], [{ x: 6, y: 1 }])).toEqual([{ x: 3, y: 1 }])
    })

    it('counts both gaps when each one is on some adventurer’s way', () => {
      const heroes = [{ x: 0, y: 1 }, { x: 0, y: 4 }]
      const allies = [{ x: 6, y: 1 }, { x: 6, y: 4 }]
      expect(tilesOf(map, heroes, allies)).toEqual([{ x: 3, y: 1 }, { x: 3, y: 4 }])
    })

    it('counts neither when the ally is just as close through either gap', () => {
      expect(tilesOf(map, [{ x: 0, y: 2 }], [{ x: 6, y: 3 }])).toEqual([])
    })
  })

  it('says how many adventurer-to-ally walks each gap cuts', () => {
    const points = findChokepoints(mapWith(mountainLine([2])), [hero, { x: 1, y: 5 }], [ally])
    expect(points).toEqual([{ tile: { x: 3, y: 2 }, walksCut: 2 }])
  })
})

describe('chokepointToHold', () => {
  const hero = makePlayer('a1', 0, 2)
  const archer = makeEnemy('e1', 6, 2, ['vulnerable'], { attackRange: 3 })
  const guard = makeEnemy('e2', 5, 3, ['guardian'])
  const battleOn = (walls: Tile[], units = [hero, archer, guard]) => makeTestBattle(units, { map: mapWith(walls) })

  it('is the gap between the adventurers and the ally the guardian protects', () => {
    const battle = battleOn(mountainLine([2]))
    expect(chokepointToHold(battle, guard)).toEqual({ x: 3, y: 2 })
  })

  it('is null on an open map', () => {
    expect(chokepointToHold(battleOn([]), guard)).toBeNull()
  })

  it('is null when there is nobody to protect', () => {
    const battle = battleOn(mountainLine([2]), [hero, guard])
    expect(chokepointToHold(battle, guard)).toBeNull()
  })

  it('protects ranged allies even without the vulnerable tag', () => {
    const troll = makeEnemy('e1', 6, 2, ['skirmisher'], { attackRange: 3 })
    expect(chokepointToHold(battleOn(mountainLine([2]), [hero, troll, guard]), guard)).toEqual({ x: 3, y: 2 })
  })

  it('does not protect a plain melee ally', () => {
    const brute = makeEnemy('e1', 6, 2, ['brute'])
    expect(chokepointToHold(battleOn(mountainLine([2]), [hero, brute, guard]), guard)).toBeNull()
  })

  it('is null when Ice Wall has closed the only gap (nobody can come through)', () => {
    const iced = raiseIce(battleOn(mountainLine([2])), [{ x: 3, y: 2 }])
    expect(chokepointToHold(iced, guard)).toBeNull()
  })

  it('moves to the other gap when Ice Wall closes one of two', () => {
    const iced = raiseIce(battleOn(mountainLine([1, 4])), [{ x: 3, y: 1 }])
    expect(chokepointToHold(iced, guard)).toEqual({ x: 3, y: 4 })
  })

  it('leaves a gap another guardian already stands in, and takes the next one', () => {
    const heroes = [makePlayer('a1', 0, 1), makePlayer('a2', 0, 4)]
    const allies = [makeEnemy('e1', 6, 1, ['vulnerable']), makeEnemy('e3', 6, 4, ['vulnerable'])]
    const holder = makeEnemy('e4', 3, 1, ['guardian'])
    const battle = battleOn(mountainLine([1, 4]), [...heroes, ...allies, holder, guard])
    expect(chokepointToHold(battle, holder)).toEqual({ x: 3, y: 1 })
    expect(chokepointToHold(battle, guard)).toEqual({ x: 3, y: 4 })
  })

  it('of two equally useful gaps, takes the one it can walk to soonest', () => {
    const heroes = [makePlayer('a1', 0, 1), makePlayer('a2', 0, 4)]
    const allies = [makeEnemy('e1', 6, 1, ['vulnerable']), makeEnemy('e3', 6, 4, ['vulnerable'])]
    const nearTop = makeEnemy('e2', 4, 0, ['guardian'])
    const nearBottom = makeEnemy('e2', 4, 5, ['guardian'])
    expect(chokepointToHold(battleOn(mountainLine([1, 4]), [...heroes, ...allies, nearTop]), nearTop)).toEqual({ x: 3, y: 1 })
    expect(chokepointToHold(battleOn(mountainLine([1, 4]), [...heroes, ...allies, nearBottom]), nearBottom)).toEqual({ x: 3, y: 4 })
  })

  it('prefers the gap that cuts off more adventurers', () => {
    const heroes = [makePlayer('a1', 0, 1), makePlayer('a2', 1, 1), makePlayer('a3', 0, 4)]
    const allies = [makeEnemy('e1', 6, 1, ['vulnerable']), makeEnemy('e3', 6, 4, ['vulnerable'])]
    const nearBottom = makeEnemy('e2', 4, 5, ['guardian'])
    const battle = battleOn(mountainLine([1, 4]), [...heroes, ...allies, nearBottom])
    expect(chokepointToHold(battle, nearBottom)).toEqual({ x: 3, y: 1 })
  })
})
