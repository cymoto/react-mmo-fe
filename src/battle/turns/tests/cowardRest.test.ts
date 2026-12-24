import { describe, expect, it } from 'vitest'
import { COWARD_REST_SAFE_STEPS } from '../../../config/ai'
import { SeededDice } from '../../../core/random'
import { startingBrain } from '../../ai/brain'
import { findUnit } from '../../battleState'
import { catchBreath, restHealAmount } from '../cowardRest'
import { runEnemyPhase } from '../enemyPhase'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const hero = (id: string, x: number, y: number, more = {}) => makeTestUnit({ id, name: id, tile: { x, y }, ...more })
// A coward that is already running (its mode is "fleeing"), at 2 of 20 HP.
const runner = (x: number, y: number, more = {}) =>
  makeTestUnit({ id: 'e1', side: 'enemy', name: 'Bone hound', tile: { x, y }, hp: 2, maxHp: 20, ai: { ...startingBrain(['coward']), mode: 'fleeing' }, ...more })

describe('restHealAmount', () => {
  it('is 10% of the most HP, rounded', () => {
    expect(restHealAmount(20)).toBe(2)
    expect(restHealAmount(25)).toBe(3)
  })

  it('is always at least 1', () => {
    expect(restHealAmount(4)).toBe(1)
  })
})

describe('catchBreath (a fleeing coward resting)', () => {
  it('gets back 10% of its most HP when no hero is within 3 steps', () => {
    const after = catchBreath(makeTestBattle([runner(7, 5), hero('a1', 0, 0)]), 'e1')
    expect(findUnit(after, 'e1')!.hp).toBe(4)
    expect(after.log).toContain('Bone hound catches its breath (+2 HP).')
  })

  it('does not rest with a hero within 3 steps', () => {
    const battle = makeTestBattle([runner(7, 5), hero('a1', 5, 4)])
    expect(catchBreath(battle, 'e1')).toBe(battle)
  })

  it('a troop close by counts too, but a cart does not', () => {
    const troop = hero('t1', 6, 5, { kind: 'troop' })
    expect(findUnit(catchBreath(makeTestBattle([runner(7, 5), troop]), 'e1'), 'e1')!.hp).toBe(2)
    const cart = hero('c1', 6, 5, { structure: 'cart' })
    expect(findUnit(catchBreath(makeTestBattle([runner(7, 5), cart, hero('a1', 0, 0)]), 'e1'), 'e1')!.hp).toBe(4)
  })

  it('a fallen hero close by does not count', () => {
    const after = catchBreath(makeTestBattle([runner(7, 5), hero('a1', 6, 5, { hp: 0 }), hero('a2', 0, 0)]), 'e1')
    expect(findUnit(after, 'e1')!.hp).toBe(4)
  })

  it('only rests while fleeing', () => {
    const attacking = runner(7, 5, { ai: { ...startingBrain(['coward']), mode: 'attacking' } })
    const battle = makeTestBattle([attacking, hero('a1', 0, 0)])
    expect(catchBreath(battle, 'e1')).toBe(battle)
  })

  it('never goes above its most HP', () => {
    const after = catchBreath(makeTestBattle([runner(7, 5, { hp: 19 }), hero('a1', 0, 0)]), 'e1')
    expect(findUnit(after, 'e1')!.hp).toBe(20)
    expect(after.log).toContain('Bone hound catches its breath (+1 HP).')
  })

  it('does nothing at full HP or once fallen', () => {
    const full = makeTestBattle([runner(7, 5, { hp: 20 }), hero('a1', 0, 0)])
    expect(catchBreath(full, 'e1')).toBe(full)
    const fallen = makeTestBattle([runner(7, 5, { hp: 0 }), hero('a1', 0, 0)])
    expect(catchBreath(fallen, 'e1')).toBe(fallen)
  })
})

describe('on the enemy turn', () => {
  it('a coward that runs clear of the heroes catches its breath at the end of its turn, with a +HP scene', () => {
    const coward = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Bone hound', tile: { x: 4, y: 0 }, hp: 2, maxHp: 20, ai: startingBrain(['coward']) })
    const after = runEnemyPhase(makeTestBattle([hero('a1', 0, 0), coward]), new SeededDice(9))
    expect(findUnit(after, 'e1')!.hp).toBe(4)
    expect(after.log).toContain('Bone hound catches its breath (+2 HP).')
    const scene = after.scenes.at(-1)!
    expect(scene.actorId).toBe('e1')
    expect(scene.results).toEqual([{ unitId: 'e1', change: 'heal', amount: 2 }])
  })

  it('a coward still close to a hero after running does not', () => {
    // A tiny 3 by 1 corridor: it can't get more than 2 steps away.
    const map = { cols: 3, rows: 1, walls: [], lakes: [], forests: [] }
    const coward = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Bone hound', tile: { x: 1, y: 0 }, hp: 2, maxHp: 20, ai: startingBrain(['coward']) })
    const after = runEnemyPhase(makeTestBattle([hero('a1', 0, 0, { hp: 20 }), coward], { map }), new SeededDice(9))
    expect(after.log.some((line) => line.includes('catches its breath'))).toBe(false)
  })
})

describe('catchBreath edge cases', () => {
  it(`a hero exactly ${COWARD_REST_SAFE_STEPS} steps away is still close by; one more step and it rests`, () => {
    const close = makeTestBattle([runner(7, 5), hero('a1', 7 - COWARD_REST_SAFE_STEPS, 5)])
    expect(catchBreath(close, 'e1')).toBe(close)
    const clear = catchBreath(makeTestBattle([runner(7, 5), hero('a1', 7 - COWARD_REST_SAFE_STEPS - 1, 5)]), 'e1')
    expect(findUnit(clear, 'e1')!.hp).toBe(4)
  })

  it('a unit with no AI (never fleeing) never rests', () => {
    const battle = makeTestBattle([runner(7, 5, { ai: null }), hero('a1', 0, 0)])
    expect(catchBreath(battle, 'e1')).toBe(battle)
  })

  it('does nothing for a unit that is not in the battle', () => {
    const battle = makeTestBattle([runner(7, 5), hero('a1', 0, 0)])
    expect(catchBreath(battle, 'nobody')).toBe(battle)
  })
})
