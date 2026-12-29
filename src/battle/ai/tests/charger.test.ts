/**
 * The 'charger' tag (Dr Warmachine, the steam-train boss): it always rolls
 * straight at the nearest adventurer, right up next to them, even though its
 * gun could shoot from far away. A plain ranged enemy would stop at the edge
 * of its range instead (the 'shooting' mode).
 */
import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../tests/testBattle'
import { distance } from '../../grid'
import { decideTurn } from '../decideTurn'
import { nextMode } from '../modes/stateMachine'
import { makeEnemy, makePlayer } from './testAi'

/** A charger with a long gun (range 6) that walks 3 tiles a turn. */
const chargerAt = (x: number, y: number) => makeEnemy('boss', x, y, ['charger'], { attackRange: 6, moveRange: 3 })

describe('a charger', () => {
  it('is in the charging mode, not the shooting mode, though its gun reaches far', () => {
    const battle = makeTestBattle([makePlayer('a1', 0, 2), chargerAt(6, 2)])
    expect(nextMode(battle, chargerAt(6, 2))).toBe('charging')
  })

  it('walks its whole move toward the nearest adventurer instead of shooting from where it stands', () => {
    const battle = makeTestBattle([makePlayer('a1', 0, 2), chargerAt(7, 2)])
    const plan = decideTurn(battle, 'boss')
    expect(plan.mode).toBe('charging')
    expect(plan.moveTo).toEqual({ x: 4, y: 2 })
    // Still in its gun's reach, so it shoots after the charge.
    expect(plan.targetId).toBe('a1')
  })

  it('stops right next to the adventurer once it can get there', () => {
    const battle = makeTestBattle([makePlayer('a1', 2, 2), chargerAt(5, 2)])
    const plan = decideTurn(battle, 'boss')
    expect(distance(plan.moveTo, { x: 2, y: 2 })).toBe(1)
  })

  it('goes for the nearest adventurer, not the weakest one', () => {
    const near = makePlayer('near', 4, 0, { hp: 20 })
    const weak = makePlayer('weak', 0, 5, { hp: 2 })
    const battle = makeTestBattle([near, weak, chargerAt(7, 0)])
    const plan = decideTurn(battle, 'boss')
    expect(distance(plan.moveTo, near.tile)).toBe(1)
    expect(plan.targetId).toBe('near')
  })

  it('stays put when it is already next to someone', () => {
    const battle = makeTestBattle([makePlayer('a1', 3, 2), chargerAt(4, 2)])
    expect(decideTurn(battle, 'boss').moveTo).toEqual({ x: 4, y: 2 })
  })
})
