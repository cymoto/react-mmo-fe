/**
 * Flying (the drakes): a unit with `flies` flies over mountains and lakes,
 * and can land on them too. A village's wall (rampart) still stops it.
 */
import { describe, expect, it } from 'vitest'
import { ENEMIES } from '../../../config/enemies'
import { stepsToHitFromHere } from '../../ai/senses/pathfinding'
import { makeEnemy, makePlayer, testMap } from '../../ai/tests/testAi'
import { SeededDice } from '../../../core/random'
import { findUnit, moveTargets } from '../../battleState'
import { runEnemyPhase } from '../../turns/enemyPhase'
import { canFly } from '../flying'
import { findReachable } from '../paths'
import { enemyUnit } from '../../enemies/enemyUnits'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

// A mountain at (1,0) and a lake at (1,1): a wall across the top two rows of column 1.
const mountainAndLake = { cols: 8, rows: 6, walls: [{ x: 1, y: 0 }], lakes: [{ x: 1, y: 1 }], forests: [] }

describe('canFly', () => {
  it('is false when the field is missing (older saved battles) and true for a flyer', () => {
    expect(canFly(makeTestUnit())).toBe(false)
    expect(canFly(makeTestUnit({ flies: true }))).toBe(true)
  })
})

describe('a flyer on a ship’s deck (Vairess in a boarding battle)', () => {
  it('can’t fly over or land on a mast: on a deck the walls are masts, not mountains (guess)', () => {
    const deck = { cols: 5, rows: 5, walls: [{ x: 1, y: 0 }], lakes: [], forests: [], deck: true }
    const reach = findReachable(deck, { x: 0, y: 0 }, 2, () => false, true)
    expect(reach.has('1,0')).toBe(false)
    expect(reach.get('2,0')).toBeUndefined()
  })
})

describe('findReachable for a flyer', () => {
  it('walkers go around the mountain and the lake', () => {
    const reach = findReachable(mountainAndLake, { x: 0, y: 0 }, 2, () => false)
    expect(reach.has('1,0')).toBe(false)
    expect(reach.has('2,0')).toBe(false)
  })

  it('flyers fly straight over them, and can land on them', () => {
    const reach = findReachable(mountainAndLake, { x: 0, y: 0 }, 2, () => false, true)
    expect(reach.get('2,0')).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }])
    expect(reach.has('1,0')).toBe(true)
    expect(reach.has('1,1')).toBe(true)
  })

  it("can't fly over a village's wall", () => {
    const village = { ...mountainAndLake, walls: [], lakes: [], ramparts: [{ x: 1, y: 0 }] }
    expect(findReachable(village, { x: 0, y: 0 }, 2, () => false, true).has('1,0')).toBe(false)
  })

  it('still stops at what the caller says blocks it (like a hero in the way)', () => {
    const reach = findReachable(mountainAndLake, { x: 0, y: 0 }, 3, (tile) => tile.x === 1, true)
    expect([...reach.keys()].every((key) => key.startsWith('0,'))).toBe(true)
  })
})

describe('moveTargets for a flyer', () => {
  it('lets a unit with flies cross a mountain the others must go around', () => {
    const drake = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 0, y: 0 }, moveRange: 2, flies: true })
    const walker = { ...drake, flies: false }
    const map = mountainAndLake
    expect(moveTargets(makeTestBattle([drake], { map }), drake).has('2,0')).toBe(true)
    expect(moveTargets(makeTestBattle([walker], { map }), walker).has('2,0')).toBe(false)
  })
})

describe('the enemy AI with a flyer', () => {
  it('plans a path straight over mountains and lakes', () => {
    // Mountains down column 2 and lakes down column 3: no way across on foot.
    const walls = [0, 1, 2, 3, 4, 5].map((y) => ({ x: 2, y }))
    const lakes = [0, 1, 2, 3, 4, 5].map((y) => ({ x: 3, y }))
    const target = makePlayer('a1', 0, 0)
    const walker = makeEnemy('e1', 5, 0, ['hunter'])
    const drake = makeEnemy('e2', 5, 0, ['hunter'], { flies: true })
    const map = testMap(walls, lakes)
    expect(stepsToHitFromHere(makeTestBattle([target, walker], { map }), walker, target)).toBe(Infinity)
    expect(stepsToHitFromHere(makeTestBattle([target, drake], { map }), drake, target)).toBe(4)
  })

  it('may stop on a mountain to hit from there', () => {
    // The only tile next to the hero is a mountain.
    const walls = [{ x: 1, y: 0 }]
    const lakes = [{ x: 0, y: 1 }]
    const target = makePlayer('a1', 0, 0)
    const drake = makeEnemy('e2', 3, 0, ['hunter'], { flies: true })
    expect(stepsToHitFromHere(makeTestBattle([target, drake], { map: testMap(walls, lakes) }), drake, target)).toBe(2)
  })
})

describe('the drakes', () => {
  it('all fly, and an enemy unit made from them flies too', () => {
    for (const kind of ['fire_drake', 'ice_drake', 'poison_drake']) {
      expect(ENEMIES[kind].flies).toBe(true)
      expect(canFly(enemyUnit(kind, 'e1', { x: 0, y: 0 }))).toBe(true)
    }
    expect(canFly(enemyUnit('skeleton', 'e1', { x: 0, y: 0 }))).toBe(false)
  })
})

describe('a drake on its turn', () => {
  it('flies over a lake moat to bite a hero a walker could never reach', () => {
    // The hero's corner, (0,0) and the two tiles next to it, is an island: lakes all round it.
    const lakes = [{ x: 2, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 2 }, { x: 2, y: 1 }, { x: 1, y: 2 }, { x: 0, y: 3 }]
    const hero = makePlayer('a1', 0, 0, { hp: 30, maxHp: 30 })
    const drake = { ...enemyUnit('poison_drake', 'e1', { x: 4, y: 0 }) }
    const battle = makeTestBattle([hero, drake], { map: testMap([], lakes) })
    const after = runEnemyPhase(battle, new SeededDice(1))
    const moved = findUnit(after, 'e1')!
    expect(Math.abs(moved.tile.x) + Math.abs(moved.tile.y)).toBe(1)
  })
})

describe('flying edge cases', () => {
  it('a flyer can end its move on a mountain, but not on a mountain another unit stands on', () => {
    const drake = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 0, y: 0 }, moveRange: 2, flies: true })
    const perched = makeTestUnit({ id: 'e2', side: 'enemy', tile: { x: 1, y: 0 }, flies: true })
    const map = mountainAndLake
    expect(moveTargets(makeTestBattle([drake], { map }), drake).has('1,0')).toBe(true)
    expect(moveTargets(makeTestBattle([drake, perched], { map }), drake).has('1,0')).toBe(false)
  })

  it("can't fly off the edge of the map", () => {
    const reach = findReachable(mountainAndLake, { x: 0, y: 0 }, 2, () => false, true)
    expect([...reach.values()].every((path) => path.every((tile) => tile.x >= 0 && tile.y >= 0))).toBe(true)
  })

  it('a hero of the other side still blocks its way, mountain or not', () => {
    // The hero stands below the drake; the mountain to its right is no trouble for a flyer.
    const drake = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 0, y: 0 }, moveRange: 1, flies: true })
    const hero = makeTestUnit({ id: 'a1', tile: { x: 0, y: 1 } })
    const targets = moveTargets(makeTestBattle([drake, hero], { map: mountainAndLake }), drake)
    expect(targets.has('0,1')).toBe(false)
    expect(targets.has('1,0')).toBe(true)
  })
})
