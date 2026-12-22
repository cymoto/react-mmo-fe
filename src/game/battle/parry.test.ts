import { describe, expect, it } from 'vitest'
import { SeededDice } from '../random'
import { findUnit } from './battleState'
import { runEnemyPhase } from './enemyPhase'
import { PARRY_ARROW_COUNT, PARRY_ARROWS } from './parry'
import { answerParry, endTurn, moveUnit, waitUnit } from './playerTurn'
import { makeTestBattle } from './testBattle'
import { makeTestUnit } from './testUnit'

const guard = makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 0, y: 0 }, hp: 20, defense: 1, canParry: true })
const bram = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 0, y: 5 }, hp: 20, defense: 1 })
// 10 Wisdom (resistance): hits aren't rolled up or down, so the damage below is exact.
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', tile: { x: 1, y: 0 }, attack: 3, resistance: 10 })
const second = makeTestUnit({ id: 'e2', side: 'enemy', name: 'Hound', tile: { x: 1, y: 5 }, attack: 3, resistance: 10 })
const dice = () => new SeededDice(9)

/** A battle paused on Mira's parry. */
function pausedBattle() {
  return runEnemyPhase(makeTestBattle([guard, bram, skeleton, second]), dice())
}

describe('a hit on someone with a sword and shield', () => {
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

  it('answering with no arrow game up changes nothing', () => {
    const battle = makeTestBattle([guard, bram, skeleton])
    expect(answerParry(battle, [], dice())).toBe(battle)
  })
})
