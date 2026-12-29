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
  // 10% of the most HP, rounded, and always at least 1.
  it.each([
    [20, 2],
    [25, 3],
    [4, 1],
  ])('is %i max HP -> %i', (maxHp, heal) => {
    expect(restHealAmount(maxHp)).toBe(heal)
  })
})

describe('catchBreath (a fleeing coward resting)', () => {
  const farHero = hero('a1', 0, 0)

  // Rows: who is about, and the HP the runner (at (7,5)) heals to and gains.
  it.each([
    { name: 'gets back 10% of its most HP when no hero is close by', units: [runner(7, 5), farHero], hp: 4, gained: 2 },
    { name: 'never goes above its most HP', units: [runner(7, 5, { hp: 19 }), farHero], hp: 20, gained: 1 },
    { name: 'a cart close by does not count', units: [runner(7, 5), hero('c1', 6, 5, { structure: 'cart' }), farHero], hp: 4, gained: 2 },
    { name: 'a fallen hero close by does not count', units: [runner(7, 5), hero('a1', 6, 5, { hp: 0 }), hero('a2', 0, 0)], hp: 4, gained: 2 },
    { name: `rests with a hero ${COWARD_REST_SAFE_STEPS + 1} steps away`, units: [runner(7, 5), hero('a1', 7 - COWARD_REST_SAFE_STEPS - 1, 5)], hp: 4, gained: 2 },
  ])('$name', ({ units, hp, gained }) => {
    const after = catchBreath(makeTestBattle(units), 'e1')
    expect(findUnit(after, 'e1')!.hp).toBe(hp)
    expect(after.log).toContain(`Bone hound catches its breath (+${gained} HP).`)
  })

  // Rows: why it doesn't rest. catchBreath hands back the same battle.
  it.each([
    { name: 'a hero within 3 steps', units: [runner(7, 5), hero('a1', 5, 4)] },
    { name: `a hero exactly ${COWARD_REST_SAFE_STEPS} steps away (still close by)`, units: [runner(7, 5), hero('a1', 7 - COWARD_REST_SAFE_STEPS, 5)] },
    { name: 'a troop close by (troops count too)', units: [runner(7, 5), hero('t1', 6, 5, { kind: 'troop' })] },
    { name: 'it is not fleeing', units: [runner(7, 5, { ai: { ...startingBrain(['coward']), mode: 'attacking' } }), farHero] },
    { name: 'it has no AI (never fleeing)', units: [runner(7, 5, { ai: null }), farHero] },
    { name: 'it is at full HP', units: [runner(7, 5, { hp: 20 }), farHero] },
    { name: 'it has fallen', units: [runner(7, 5, { hp: 0 }), farHero] },
  ])('does not rest when $name', ({ units }) => {
    const battle = makeTestBattle(units)
    expect(catchBreath(battle, 'e1')).toBe(battle)
  })

  it('does nothing for a unit that is not in the battle', () => {
    const battle = makeTestBattle([runner(7, 5), farHero])
    expect(catchBreath(battle, 'nobody')).toBe(battle)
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
