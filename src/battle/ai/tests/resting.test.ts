/**
 * The 'resting' mode (the chaos siren): a coward that heals by resting (restHeals) runs while a hero
 * is near, but once no hero is within REST_SAFE_STEPS steps it stops running and stays still to heal.
 * Healed above the flee line, it hunts again.
 */
import { describe, expect, it } from 'vitest'
import { FLEE_AT_HP_SHARE } from '../../../config/ai'
import { REST_SAFE_STEPS } from '../../../config/restHeal'
import { makeTestBattle } from '../../tests/testBattle'
import { decideTurn } from '../decideTurn'
import { nextMode } from '../modes/stateMachine'
import { makeEnemy, makePlayer } from './testAi'

/** A 20 by 6 open map, so a hero can be further than REST_SAFE_STEPS away. */
const wideMap = { cols: 20, rows: 6, walls: [], lakes: [], forests: [] }
const hurtSiren = (x: number, y: number, more = {}) =>
  makeEnemy('e1', x, y, ['hunter', 'coward'], { hp: 2, maxHp: 20, moveRange: 8, restHeals: true, passesThroughUnits: true, ...more })

describe('a resting siren', () => {
  it('rests (stays put, hits nobody) when hurt and no hero is within REST_SAFE_STEPS steps', () => {
    const siren = hurtSiren(19, 0)
    const battle = makeTestBattle([makePlayer('a1', 19 - REST_SAFE_STEPS - 1, 0), siren], { map: wideMap })
    expect(nextMode(battle, siren)).toBe('resting')
    const plan = decideTurn(battle, 'e1')
    expect(plan.moveTo).toEqual(siren.tile)
    expect(plan.targetId).toBeNull()
  })

  it('keeps running while a hero is within REST_SAFE_STEPS steps', () => {
    const siren = hurtSiren(19, 0)
    const battle = makeTestBattle([makePlayer('a1', 19 - REST_SAFE_STEPS, 0), siren], { map: wideMap })
    expect(nextMode(battle, siren)).toBe('fleeing')
  })

  it('hunts again once healed above the flee line', () => {
    const siren = hurtSiren(19, 0, { hp: Math.floor(20 * FLEE_AT_HP_SHARE) + 1 })
    const battle = makeTestBattle([makePlayer('a1', 2, 0), siren], { map: wideMap })
    expect(nextMode(battle, siren)).toBe('attacking')
  })

  it('a plain coward (no restHeals) far from everyone keeps fleeing, as before', () => {
    const hound = makeEnemy('e1', 19, 0, ['coward'], { hp: 2, maxHp: 20 })
    const battle = makeTestBattle([makePlayer('a1', 2, 0), hound], { map: wideMap })
    expect(nextMode(battle, hound)).toBe('fleeing')
  })
})
