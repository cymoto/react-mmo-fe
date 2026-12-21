import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../battle/testBattle'
import { distance } from '../battle/grid'
import { decideTurn } from './decideTurn'
import { makeEnemy, makePlayer } from './testAi'

describe('decideTurn', () => {
  it('a brute walks next to the nearest adventurer and hits them', () => {
    const hero = makePlayer('a1', 0, 0)
    const skeleton = makeEnemy('e1', 4, 0, ['brute'])
    const plan = decideTurn(makeTestBattle([hero, skeleton]), 'e1')
    expect(plan).toEqual({ mode: 'attacking', moveTo: { x: 1, y: 0 }, targetId: 'a1' })
  })

  it('a guardian steps between the vulnerable ally and the adventurer closing in', () => {
    const hero = makePlayer('a1', 2, 2)
    const wizard = makeEnemy('e1', 6, 2, ['vulnerable'])
    const guard = makeEnemy('e2', 6, 4, ['guardian'])
    const plan = decideTurn(makeTestBattle([hero, wizard, guard]), 'e2')
    expect(plan.mode).toBe('guarding')
    expect(plan.moveTo).toEqual({ x: 5, y: 2 })
  })

  it('a guardian hits the adventurer threatening its ally when it can reach them', () => {
    const hero = makePlayer('a1', 4, 2)
    const wizard = makeEnemy('e1', 6, 2, ['vulnerable'])
    const guard = makeEnemy('e2', 6, 4, ['guardian'])
    const plan = decideTurn(makeTestBattle([hero, wizard, guard]), 'e2')
    expect(plan.moveTo).toEqual({ x: 5, y: 2 })
    expect(plan.targetId).toBe('a1')
  })

  it('a skirmisher backs off to the edge of its range and still shoots', () => {
    const hero = makePlayer('a1', 2, 0)
    const archer = makeEnemy('e1', 3, 0, ['skirmisher'], { attackRange: 3 })
    const plan = decideTurn(makeTestBattle([hero, archer]), 'e1')
    expect(plan.mode).toBe('kiting')
    expect(distance(plan.moveTo, hero.tile)).toBe(3)
    expect(plan.targetId).toBe('a1')
  })

  it('a fleeing coward runs as far from the adventurers as it can and does not attack', () => {
    const hero = makePlayer('a1', 2, 0)
    const coward = makeEnemy('e1', 3, 0, ['coward'], { hp: 2, maxHp: 12 })
    const plan = decideTurn(makeTestBattle([hero, coward]), 'e1')
    expect(plan.mode).toBe('fleeing')
    expect(distance(plan.moveTo, hero.tile)).toBe(4)
    expect(plan.targetId).toBeNull()
  })

  it('a waiting sentry stays put and does nothing', () => {
    const hero = makePlayer('a1', 0, 0)
    const worm = makeEnemy('e1', 7, 5, ['sentry'])
    expect(decideTurn(makeTestBattle([hero, worm]), 'e1')).toEqual({ mode: 'waiting', moveTo: { x: 7, y: 5 }, targetId: null })
  })

  it('walks 1 tile less when given a smaller move range (for slow starts)', () => {
    const hero = makePlayer('a1', 0, 0)
    const skeleton = makeEnemy('e1', 4, 0, ['brute'])
    expect(decideTurn(makeTestBattle([hero, skeleton]), 'e1', 2).moveTo).toEqual({ x: 2, y: 0 })
  })
})
