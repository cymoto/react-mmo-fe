/**
 * The chaos siren: a horned demon riding a black pegasus. She flies about fast (a rider, so
 * MOUNTED_EXTRA_MOVE on top of her foot move), slips past anyone in her way (passesThroughUnits),
 * hunts the easiest hero to kill, runs when badly hurt, and heals when she stays still (restHeals).
 */
import { describe, expect, it } from 'vitest'
import { ENEMIES, FOOT_MOVE, MINIONS_BY_TAG, MOUNTED_EXTRA_MOVE } from '../../../config/enemies'
import { SeededDice } from '../../../core/random'
import { startingBrain, type AiMode } from '../../ai/brain'
import { findUnit, type Battle } from '../../battleState'
import { runEnemyPhase } from '../../turns/enemyPhase'
import { enemyUnit } from '../enemyUnits'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const siren = ENEMIES.chaos_siren

describe('the chaos siren', () => {
  it('is a real enemy kind', () => {
    expect(siren).toBeDefined()
    expect(siren.name).toBe('Chaos siren')
  })

  it('rides a pegasus: MOUNTED_EXTRA_MOVE more than on foot, for a very big move', () => {
    expect(siren.move).toBe(FOOT_MOVE.chaos_siren + MOUNTED_EXTRA_MOVE)
    expect(siren.move).toBeGreaterThanOrEqual(8)
  })

  it('hunts the easiest kill and runs when badly hurt', () => {
    expect(siren.tags).toEqual(['hunter', 'coward'])
  })

  it('passes through other units and heals when she stays still', () => {
    expect(siren.passesThroughUnits).toBe(true)
    expect(siren.restHeals).toBe(true)
  })

  it('brings both flags into battle', () => {
    const unit = enemyUnit('chaos_siren', 'e1', { x: 6, y: 0 })
    expect(unit.passesThroughUnits).toBe(true)
    expect(unit.restHeals).toBe(true)
    expect(unit.moveRange).toBe(siren.move)
  })

  it('other enemies have neither flag', () => {
    const skeleton = enemyUnit('skeleton', 'e1', { x: 6, y: 0 })
    expect(skeleton.passesThroughUnits).toBeFalsy()
    expect(skeleton.restHeals).toBeFalsy()
  })

  it('rides with Mother Ossuary’s fast hunters', () => {
    expect(MINIONS_BY_TAG.graves).toContain('chaos_siren')
  })
})

describe('the chaos siren on the enemy turn', () => {
  const wideMap = { cols: 20, rows: 6, walls: [], lakes: [], forests: [] }
  const hero = (x: number, y: number) => makeTestUnit({ id: 'a1', name: 'Mira', tile: { x, y }, hp: 20, maxHp: 20, defense: 0 })
  const sirenAt = (x: number, y: number, hp: number, mode: AiMode = 'attacking') => ({
    ...enemyUnit('chaos_siren', 'e1', { x, y }),
    hp,
    maxHp: 20,
    ai: { ...startingBrain(['hunter', 'coward']), mode },
  })
  const play = (battle: Battle) => runEnemyPhase(battle, new SeededDice(1))

  it('far from everyone and badly hurt, she stays put and rests for 25%, without catching her breath too', () => {
    const after = play(makeTestBattle([hero(0, 0), sirenAt(19, 5, 4, 'fleeing')], { map: wideMap }))
    const siren = findUnit(after, 'e1')!
    expect(siren.tile).toEqual({ x: 19, y: 5 })
    expect(siren.hp).toBe(4 + 5)
    expect(after.log).toContain('Chaos siren rests (+5 HP).')
    expect(after.log.some((line) => line.includes('catches its breath'))).toBe(false)
  })

  it('does not rest on a turn she flies in and attacks', () => {
    const after = play(makeTestBattle([hero(10, 2), sirenAt(17, 2, 18)], { map: wideMap }))
    expect(after.log.some((line) => line.includes('rests'))).toBe(false)
    expect(findUnit(after, 'e1')!.tile).not.toEqual({ x: 17, y: 2 })
  })

  it('flies through a line of heroes to reach the easiest kill behind them', () => {
    const wall = [0, 1, 3, 4, 5].map((y) => makeTestUnit({ id: `h${y}`, name: `h${y}`, tile: { x: 3, y }, hp: 30, maxHp: 30, defense: 5 }))
    const blocker = makeTestUnit({ id: 'h2', name: 'h2', tile: { x: 3, y: 2 }, hp: 30, maxHp: 30, defense: 5 })
    const frail = makeTestUnit({ id: 'frail', name: 'Frail', tile: { x: 0, y: 2 }, hp: 3, maxHp: 20, defense: 0 })
    const after = play(makeTestBattle([...wall, blocker, frail, sirenAt(7, 2, 20)]))
    const siren = findUnit(after, 'e1')!
    expect(siren.tile.x).toBeLessThan(3)
    expect(after.log.some((line) => line.includes('Frail'))).toBe(true)
  })
})
