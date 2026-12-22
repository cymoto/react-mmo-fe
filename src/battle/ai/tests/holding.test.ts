import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../tests/testBattle'
import { distance, type Tile } from '../../grid'
import { findUnit, type Battle } from '../../battleState'
import { raiseIce } from '../../iceWall'
import { stepsToEverywhere } from '../../paths'
import { decideTurn } from '../decideTurn'
import { makeEnemy, makePlayer, playEnemyTurn } from './testAi'

/** Mountains down column 3, open only on the rows in `gaps`. */
function mapWithGaps(gaps: number[]) {
  const walls = [0, 1, 2, 3, 4, 5].filter((y) => !gaps.includes(y)).map((y): Tile => ({ x: 3, y }))
  return { cols: 8, rows: 6, walls, lakes: [], forests: [] }
}

const gap = { x: 3, y: 2 }
const archer = makeEnemy('e1', 7, 2, ['vulnerable'], { attackRange: 3 })
const battleWith = (units: Parameters<typeof makeTestBattle>[0], gaps = [2]): Battle => makeTestBattle(units, { map: mapWithGaps(gaps) })

describe('a guardian holding a chokepoint', () => {
  it('walks into the gap instead of charging the adventurer', () => {
    const plan = decideTurn(battleWith([makePlayer('a1', 0, 2), archer, makeEnemy('e2', 5, 3, ['guardian'])]), 'e2')
    expect(plan).toEqual({ mode: 'holding', moveTo: gap, targetId: null })
  })

  it('stays in the gap turn after turn while the adventurer keeps away', () => {
    let battle = battleWith([makePlayer('a1', 0, 2), archer, makeEnemy('e2', 5, 3, ['guardian'])])
    for (let turn = 0; turn < 3; turn++) battle = playEnemyTurn(battle, 'e2')
    expect(findUnit(battle, 'e2')!.tile).toEqual(gap)
  })

  it('hits an adventurer who comes into reach, without stepping out of the gap', () => {
    const plan = decideTurn(battleWith([makePlayer('a1', 2, 2), archer, makeEnemy('e2', 3, 2, ['guardian'])]), 'e2')
    expect(plan).toEqual({ mode: 'holding', moveTo: gap, targetId: 'a1' })
  })

  it('does not leave the gap to chase an adventurer two steps away', () => {
    const plan = decideTurn(battleWith([makePlayer('a1', 1, 2), archer, makeEnemy('e2', 3, 2, ['guardian'])]), 'e2')
    expect(plan.moveTo).toEqual(gap)
    expect(plan.targetId).toBeNull()
  })

  it('walks as far toward the gap as it can when the gap is too far for one turn', () => {
    const map = mapWithGaps([2])
    const plan = decideTurn(battleWith([makePlayer('a1', 0, 2), archer, makeEnemy('e2', 7, 5, ['guardian'])]), 'e2')
    const stepsToGap = stepsToEverywhere(map, gap)
    expect(plan.mode).toBe('holding')
    expect(stepsToGap.get(`${plan.moveTo.x},${plan.moveTo.y}`)).toBe(7 - 3)
  })

  it('with two gaps, two guardians each hold one', () => {
    const heroes = [makePlayer('a1', 0, 1), makePlayer('a2', 0, 4)]
    const allies = [makeEnemy('e1', 6, 1, ['vulnerable']), makeEnemy('e3', 6, 4, ['vulnerable'])]
    const guards = [makeEnemy('g1', 5, 2, ['guardian']), makeEnemy('g2', 5, 3, ['guardian'])]
    let battle = battleWith([...heroes, ...allies, ...guards], [1, 4])
    battle = playEnemyTurn(playEnemyTurn(battle, 'g1'), 'g2')
    const held = [findUnit(battle, 'g1')!.tile, findUnit(battle, 'g2')!.tile]
    expect(held).toContainEqual({ x: 3, y: 1 })
    expect(held).toContainEqual({ x: 3, y: 4 })
  })
})

describe('a guardian with no chokepoint to hold', () => {
  it('falls back to standing between the adventurer and its ally', () => {
    const hero = makePlayer('a1', 0, 2)
    const plan = decideTurn(makeTestBattle([hero, archer, makeEnemy('e2', 5, 3, ['guardian'])]), 'e2')
    expect(plan.mode).toBe('guarding')
    // "Between" means on a shortest walk from the adventurer to the archer.
    expect(distance(hero.tile, plan.moveTo) + distance(plan.moveTo, archer.tile)).toBe(distance(hero.tile, archer.tile))
  })

  it('falls back to guarding once Ice Wall has closed the only gap', () => {
    const open = battleWith([makePlayer('a1', 0, 2), archer, makeEnemy('e2', 5, 3, ['guardian'])])
    const plan = decideTurn(raiseIce(open, [gap]), 'e2')
    expect(plan.mode).toBe('guarding')
  })
})
