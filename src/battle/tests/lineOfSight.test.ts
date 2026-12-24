import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../core/random'
import { findUnit, moveTargets } from '../battleState'
import { aimTiles } from '../magic/aimedSpells'
import { hasLineOfSight, isBlocked, tileKey, type BattleMap } from '../grid'
import { attackUnit, canAttack } from '../turns/playerTurn'
import { canCast } from '../magic/spells'
import { makeTestBattle } from './testBattle'
import { makeTestUnit } from './testUnit'

/** A mountain at 2,0 and a lake at 2,2. */
const map: BattleMap = { cols: 8, rows: 6, walls: [{ x: 2, y: 0 }], lakes: [{ x: 2, y: 2 }], forests: [] }
const archer = (y: number) => makeTestUnit({ id: 'a1', tile: { x: 0, y }, attackRange: 4, mp: 10, maxMp: 10, spells: ['firebolt', 'fireball', 'lightning-bolt'] })
const skeleton = (y: number) => makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 3, y }, hp: 30, maxHp: 30 })

describe('terrain', () => {
  it('mountains and lakes both block walking', () => {
    expect(isBlocked(map, { x: 2, y: 0 })).toBe(true)
    expect(isBlocked(map, { x: 2, y: 2 })).toBe(true)
    expect(isBlocked(map, { x: 2, y: 1 })).toBe(false)
    const walker = makeTestUnit({ id: 'a1', tile: { x: 1, y: 2 }, moveRange: 1 })
    const reach = moveTargets(makeTestBattle([walker], { map }), walker)
    expect(reach.has('2,2')).toBe(false)
  })
})

describe('hasLineOfSight', () => {
  it('is blocked by a mountain in between, but not by a lake', () => {
    expect(hasLineOfSight(map, { x: 0, y: 0 }, { x: 3, y: 0 })).toBe(false)
    expect(hasLineOfSight(map, { x: 0, y: 2 }, { x: 3, y: 2 })).toBe(true)
  })

  it('always sees next door, and a mountain only blocks what is behind it', () => {
    expect(hasLineOfSight(map, { x: 1, y: 0 }, { x: 2, y: 1 })).toBe(true)
    expect(hasLineOfSight(map, { x: 0, y: 1 }, { x: 3, y: 1 })).toBe(true)
  })
})

describe('shots and spells over terrain', () => {
  it('a ranged attack can go over a lake but not through a mountain', () => {
    expect(canAttack(archer(2), skeleton(2), map)).toBe(true)
    expect(canAttack(archer(0), skeleton(0), map)).toBe(false)
    const battle = makeTestBattle([archer(0), skeleton(0)], { map })
    expect(attackUnit(battle, 'a1', 'e1', new SeededDice(1))).toBe(battle)
  })

  it('Firebolt is blocked by a mountain too', () => {
    expect(canCast(archer(2), 'firebolt', { ...skeleton(2), tile: { x: 3, y: 2 } }, map)).toBe(true)
    expect(canCast(archer(0), 'firebolt', skeleton(0), map)).toBe(false)
  })

  it('Lightning Bolt crosses a lake but stops at a mountain', () => {
    const lake = new Set(aimTiles(makeTestBattle([archer(2)], { map }), archer(2), 'lightning-bolt').map(tileKey))
    expect(lake.has('3,2')).toBe(true)
    const mountain = new Set(aimTiles(makeTestBattle([archer(0)], { map }), archer(0), 'lightning-bolt').map(tileKey))
    expect(mountain.has('3,0')).toBe(false)
  })

  it('Fireball can’t be aimed at a tile behind a mountain', () => {
    const tiles = new Set(aimTiles(makeTestBattle([archer(0)], { map }), archer(0), 'fireball').map(tileKey))
    expect(tiles.has('3,0')).toBe(false)
    expect(tiles.has('3,2')).toBe(false)
    expect(tiles.has('1,2')).toBe(true)
  })

  it('an enemy archer behind a mountain can’t shoot either', () => {
    const shooter = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 3, y: 0 }, attackRange: 4 })
    const hero = makeTestUnit({ id: 'a1', tile: { x: 0, y: 0 } })
    expect(canAttack(shooter, hero, map)).toBe(false)
    expect(findUnit(makeTestBattle([hero, shooter], { map }), 'a1')).toBeDefined()
  })
})
