import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../../core/random'
import { FLAME_BREATH_SIZE } from '../../../../config/dragon'
import { findUnit } from '../../../battleState'
import { runEnemyPhase } from '../../../turns/enemyPhase'
import { breathTargets } from '../../../abilities/flameBreath'
import { distance } from '../../../grid'
import { makeTestBattle } from '../../../tests/testBattle'
import { breathPlan } from '../breathPlan'
import { biggestGroupTarget } from '../../targeting/biggestGroup'
import { decideTurn } from '../../decideTurn'
import { makeEnemy, makePlayer } from '../../tests/testAi'

/** Naeruhn: a brute with claws (melee) and the flame breath. */
const dragonAt = (x: number, y: number, more = {}) =>
  makeEnemy('boss', x, y, ['brute'], { name: 'Naeruhn', kind: 'dragon', spellPower: 4, hp: 60, maxHp: 60, ability: { kind: 'flameBreath', size: FLAME_BREATH_SIZE }, ...more })

describe('the dragon goes after the biggest group', () => {
  it('breathes fire when the square next to it would catch two heroes or more, without walking if it needn’t', () => {
    const battle = makeTestBattle([dragonAt(2, 2), makePlayer('a1', 3, 2), makePlayer('a2', 4, 3)])
    const plan = decideTurn(battle, 'boss')
    expect(plan).toEqual({ mode: 'attacking', moveTo: { x: 2, y: 2 }, targetId: null, breath: 'right' })
  })

  it('walks to where its breath catches the most heroes', () => {
    // A pair to the left, and a group of three further right: it goes for the three.
    const battle = makeTestBattle([
      dragonAt(5, 0),
      makePlayer('a1', 0, 4),
      makePlayer('a2', 1, 4),
      makePlayer('a3', 6, 3),
      makePlayer('a4', 7, 4),
      makePlayer('a5', 6, 5),
    ])
    const plan = decideTurn(battle, 'boss')
    expect(plan.breath).toBeDefined()
    const walked = { ...findUnit(battle, 'boss')!, tile: plan.moveTo }
    const caught = breathTargets(battle, walked, plan.moveTo, plan.breath!).map((hero) => hero.id)
    expect(caught.sort()).toEqual(['a3', 'a4', 'a5'])
  })

  it('uses its claws when its breath could only catch one hero', () => {
    const battle = makeTestBattle([dragonAt(2, 2), makePlayer('a1', 5, 2)])
    const plan = decideTurn(battle, 'boss')
    expect(plan.breath).toBeUndefined()
    expect(plan.targetId).toBe('a1')
    expect(distance(plan.moveTo, { x: 5, y: 2 })).toBe(1)
  })

  it('heads for the biggest group when nobody is in reach yet', () => {
    // A lone hero is a bit closer, but the dragon heads for the group of three in the far corner.
    const battle = makeTestBattle([dragonAt(5, 0, { moveRange: 1 }), makePlayer('a1', 7, 1), makePlayer('a2', 1, 0), makePlayer('a3', 0, 1), makePlayer('a4', 0, 0)])
    expect(biggestGroupTarget(battle, findUnit(battle, 'boss')!)!.id).toBe('a2')
    const plan = decideTurn(battle, 'boss')
    expect(plan.breath).toBeUndefined()
    expect(plan.moveTo).toEqual({ x: 4, y: 0 })
  })

  it('is only for a unit with the flame breath', () => {
    const battle = makeTestBattle([makeEnemy('e1', 2, 2, ['brute']), makePlayer('a1', 3, 2), makePlayer('a2', 4, 3)])
    expect(breathPlan(battle, findUnit(battle, 'e1')!, 'attacking', 3)).toBeNull()
  })
})

describe('the dragon on the enemy turn', () => {
  it('breathes fire on the group, with one fight scene listing every hero it burned', () => {
    const battle = makeTestBattle([dragonAt(2, 2), makePlayer('a1', 3, 2), makePlayer('a2', 4, 3), makePlayer('a3', 0, 5)])
    const after = runEnemyPhase(battle, new SeededDice(3))
    const scene = after.scenes[after.scenes.length - 1]
    expect(scene.action).toBe('breathes fire')
    expect(scene.actorId).toBe('boss')
    expect(scene.results.map((result) => result.unitId).sort()).toEqual(['a1', 'a2'])
    expect(scene.results.every((result) => result.change === 'hit')).toBe(true)
    expect(findUnit(after, 'a3')!.hp).toBe(20)
  })

  it('claws a lone hero with a normal attack', () => {
    const battle = makeTestBattle([dragonAt(2, 2), makePlayer('a1', 3, 2)])
    const after = runEnemyPhase(battle, new SeededDice(3))
    expect(after.scenes[after.scenes.length - 1].action).toBe('attacks')
  })
})
