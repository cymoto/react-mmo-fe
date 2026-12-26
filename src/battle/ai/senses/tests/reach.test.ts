import { describe, expect, it } from 'vitest'
import { structureUnit } from '../../../board/structures'
import { makeTestBattle } from '../../../tests/testBattle'
import { canHitFrom, canShootSomeoneFrom, isFreeFor, isWithinAttackRange } from '../reach'
import { makeEnemy, makePlayer, testMap } from '../../tests/testAi'

const hero = makePlayer('a1', 0, 0)

describe('isWithinAttackRange', () => {
  const mortar = makeEnemy('e1', 7, 0, ['brute'], { attackRange: 6, minAttackRange: 4 })

  it('is true from the minimum range up to the attack range, both ends included', () => {
    expect([3, 4, 5, 6, 7].map((steps) => isWithinAttackRange(mortar, steps))).toEqual([false, true, true, true, false])
  })
})

describe('canHitFrom', () => {
  const archer = makeEnemy('e1', 7, 0, ['brute'], { attackRange: 3 })

  it('is true when the target is in range with a clear line', () => {
    expect(canHitFrom(testMap(), { x: 3, y: 0 }, archer, hero)).toBe(true)
    expect(canHitFrom(testMap(), { x: 4, y: 0 }, archer, hero)).toBe(false)
  })

  it('is false when a mountain stands in the way, but a lake does not block', () => {
    expect(canHitFrom(testMap([{ x: 1, y: 0 }]), { x: 3, y: 0 }, archer, hero)).toBe(false)
    expect(canHitFrom(testMap([], [{ x: 1, y: 0 }]), { x: 3, y: 0 }, archer, hero)).toBe(true)
  })

  it('lets an arcing shot fly over the mountain', () => {
    const lobber = { ...archer, arcs: true }
    expect(canHitFrom(testMap([{ x: 1, y: 0 }]), { x: 3, y: 0 }, lobber, hero)).toBe(true)
  })
})

describe('canShootSomeoneFrom', () => {
  const archer = makeEnemy('e1', 7, 0, ['brute'], { attackRange: 3 })

  it('is true when any living adventurer is in reach from the tile', () => {
    const battle = makeTestBattle([hero, makePlayer('a2', 6, 5), archer])
    expect(canShootSomeoneFrom(battle, archer, { x: 6, y: 3 })).toBe(true)
    expect(canShootSomeoneFrom(battle, archer, { x: 4, y: 1 })).toBe(false)
  })

  it("counts a convoy's cart as someone to shoot, but not a gate door", () => {
    const cart = makeTestBattle([structureUnit('cart', 'cart', { x: 4, y: 0 }), archer])
    const door = makeTestBattle([structureUnit('door', 'door-1', { x: 4, y: 0 }, 1), archer])
    expect(canShootSomeoneFrom(cart, archer, { x: 7, y: 0 })).toBe(true)
    expect(canShootSomeoneFrom(door, archer, { x: 7, y: 0 })).toBe(false)
  })

  it('ignores fallen adventurers', () => {
    const battle = makeTestBattle([{ ...hero, hp: 0 }, archer])
    expect(canShootSomeoneFrom(battle, archer, { x: 1, y: 0 })).toBe(false)
  })
})

describe('isFreeFor', () => {
  const skeleton = makeEnemy('e1', 4, 4, ['brute'])
  const battle = makeTestBattle([hero, skeleton, makeEnemy('e2', 5, 5, ['brute']), makePlayer('fallen', 6, 4, { hp: 0 })])

  it('is true for an empty tile and for the tile the unit itself stands on', () => {
    expect(isFreeFor(battle, { x: 2, y: 2 }, skeleton)).toBe(true)
    expect(isFreeFor(battle, { x: 4, y: 4 }, skeleton)).toBe(true)
  })

  it('is false where anyone else stands, friend or foe', () => {
    expect(isFreeFor(battle, { x: 5, y: 5 }, skeleton)).toBe(false)
    expect(isFreeFor(battle, { x: 0, y: 0 }, skeleton)).toBe(false)
  })

  it('does not count a fallen unit as standing there', () => {
    expect(isFreeFor(battle, { x: 6, y: 4 }, skeleton)).toBe(true)
  })
})
