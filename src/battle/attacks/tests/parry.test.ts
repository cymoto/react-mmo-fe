import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { findUnit } from '../../battleState'
import { runEnemyPhase } from '../../turns/enemyPhase'
import { PARRY_ARROW_COUNT } from '../../../config/combat'
import { isMeleeHit, PARRY_ARROWS, triggersParry } from '../parry'
import { answerParry, endTurn, moveUnit, waitUnit } from '../../turns/playerTurn'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const guard = makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 0, y: 0 }, hp: 20, defense: 1, canParry: true })
const bram = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 0, y: 5 }, hp: 20, defense: 1 })
// 10 Wisdom (resistance): hits aren't rolled up or down, so the damage below is exact.
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', tile: { x: 1, y: 0 }, attack: 3, resistance: 10 })
const second = makeTestUnit({ id: 'e2', side: 'enemy', name: 'Hound', tile: { x: 1, y: 5 }, attack: 3, resistance: 10 })
const dice = () => new SeededDice(9)

/** A battle paused on Mira's parry. */
const pausedBattle = () => {
  return runEnemyPhase(makeTestBattle([guard, bram, skeleton, second]), dice())
}

describe('a hit on someone with a lance and shield', () => {
  it('pauses the enemy turn on the arrow game before the hit lands', () => {
    const paused = pausedBattle()
    expect(paused.parry).toMatchObject({ attackerId: 'e1', targetId: 'a1', enemiesLeft: ['e2'] })
    expect(paused.parry!.arrows).toHaveLength(PARRY_ARROW_COUNT)
    for (const arrow of paused.parry!.arrows) expect(PARRY_ARROWS).toContain(arrow)
    expect(findUnit(paused, 'a1')!.hp).toBe(20)
    // The second enemy hasn't gone yet.
    expect(findUnit(paused, 'a2')!.hp).toBe(20)
  })

  it('the right arrows block the hit, then the other enemies go and it’s your turn', () => {
    const paused = pausedBattle()
    const after = answerParry(paused, paused.parry!.arrows, dice())
    expect(findUnit(after, 'a1')!.hp).toBe(20)
    expect(after.log).toContain('Mira parries Skeleton!')
    expect(findUnit(after, 'a2')!.hp).toBe(15)
    expect(after.parry).toBeNull()
    expect(after.turn).toBe(2)
  })

  it('a wrong or unfinished answer lets the hit land', () => {
    const paused = pausedBattle()
    const after = answerParry(paused, paused.parry!.arrows.slice(0, 2), dice())
    expect(findUnit(after, 'a1')!.hp).toBe(15)
  })

  it('a second enemy attacking the same turn brings up its own arrow game, and the turn then goes on', () => {
    const nextToMira = { ...second, tile: { x: 0, y: 1 } }
    const paused = runEnemyPhase(makeTestBattle([guard, bram, skeleton, nextToMira]), dice())
    expect(paused.parry).toMatchObject({ attackerId: 'e1', enemiesLeft: ['e2'] })

    // Mira parries the skeleton; then the hound attacks her and gets its own prompt.
    const first = answerParry(paused, paused.parry!.arrows, dice())
    expect(first.log).toContain('Mira parries Skeleton!')
    expect(first.parry).toMatchObject({ attackerId: 'e2', targetId: 'a1', enemiesLeft: [] })

    // She misses this one: the hound's hit lands, the prompt closes and it's your turn.
    const second_ = answerParry(first, [], dice())
    expect(second_.parry).toBeNull()
    expect(findUnit(second_, 'a1')!.hp).toBe(15)
    expect(second_.log).toContain('Hound hits Mira for 5.')
    expect(second_.turn).toBe(2)
  })

  it('an arrow game whose attacker has fallen just closes, and the turn goes on', () => {
    const paused = pausedBattle()
    const fallen = { ...paused, units: paused.units.map((unit) => (unit.id === 'e1' ? { ...unit, hp: 0 } : unit)) }
    const after = answerParry(fallen, [], dice())
    expect(after.parry).toBeNull()
    expect(findUnit(after, 'a1')!.hp).toBe(20)
    expect(after.turn).toBe(2)
  })

  it('nothing else can happen while the arrow game is up', () => {
    const paused = pausedBattle()
    expect(moveUnit(paused, 'a2', { x: 1, y: 4 })).toBe(paused)
    expect(waitUnit(paused, 'a2', dice())).toBe(paused)
    expect(endTurn(paused, dice())).toBe(paused)
  })

  it('magic can’t be parried', () => {
    const wizard = { ...skeleton, attackKind: 'magic' as const, spellPower: 3 }
    const after = runEnemyPhase(makeTestBattle([guard, bram, wizard]), dice())
    expect(after.parry).toBeNull()
    expect(findUnit(after, 'a1')!.hp).toBeLessThan(20)
  })

  it('only melee hits can be parried: a shot from further away just lands', () => {
    const archer = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Archer', tile: { x: 3, y: 0 }, attack: 3, resistance: 10, attackRange: 4 })
    const after = runEnemyPhase(makeTestBattle([guard, archer]), dice())
    expect(after.parry).toBeNull()
    expect(findUnit(after, 'a1')!.hp).toBeLessThan(20)
  })

  it('answering with no arrow game up changes nothing', () => {
    const battle = makeTestBattle([guard, bram, skeleton])
    expect(answerParry(battle, [], dice())).toBe(battle)
  })
})

describe('which hits are melee', () => {
  it('a hit from the next tile is melee, one from further away is not', () => {
    expect(isMeleeHit(skeleton, guard)).toBe(true)
    expect(isMeleeHit({ ...skeleton, tile: { x: 2, y: 0 } }, guard)).toBe(false)
    expect(triggersParry({ ...skeleton, tile: { x: 2, y: 0 } }, guard)).toBe(false)
  })
})
