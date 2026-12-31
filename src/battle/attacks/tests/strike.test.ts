import { describe, expect, it } from 'vitest'
import { findUnit } from '../../battleState'
import { strike } from '../strike'
import { makeTestBattle } from '../../tests/testBattle'
import { fixedDice } from '../../tests/testDice'
import { makeTestUnit } from '../../tests/testUnit'

// 10 Wisdom (resistance): Mira's hits aren't rolled up or down. Her hit does 3 + 4 attack - 1 defense = 6.
const mira = makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 0, y: 0 }, attack: 4, resistance: 10 })
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', tile: { x: 1, y: 0 }, hp: 12, maxHp: 12 })
// A roll of 0.99 never dodges; a roll of 0 dodges whenever there's any chance at all.
const noDodge = fixedDice(0.99)

describe('strike', () => {
  it('takes off the damage, logs the hit and shows a fight scene', () => {
    const struck = strike(makeTestBattle([mira, skeleton]), 'a1', 'e1', noDodge)
    expect(findUnit(struck, 'e1')!.hp).toBe(6)
    expect(struck.log).toEqual(['Mira hits Skeleton for 6.'])
    expect(struck.scenes).toEqual([{ id: 1, actorId: 'a1', action: 'attacks', terrain: 'plains', results: [{ unitId: 'e1', change: 'hit', amount: 6 }] }])
    expect(struck.nextSceneId).toBe(2)
  })

  it('logs a dodge, takes nothing off, and shows the dodge', () => {
    const quick = { ...skeleton, agility: 5 }
    const struck = strike(makeTestBattle([mira, quick]), 'a1', 'e1', fixedDice(0))
    expect(findUnit(struck, 'e1')!.hp).toBe(12)
    expect(struck.log).toEqual(['Skeleton dodges Mira.'])
    expect(struck.scenes[0].results).toEqual([{ unitId: 'e1', change: 'dodge', amount: 0 }])
  })

  it('halves the damage (rounding up) while the target is shielded', () => {
    const struck = strike(makeTestBattle([mira, skeleton]), 'a1', 'e1', noDodge, { halved: true })
    expect(findUnit(struck, 'e1')!.hp).toBe(9)
  })

  it('says when the target falls and ends the battle when the last enemy does', () => {
    const struck = strike(makeTestBattle([mira, { ...skeleton, hp: 4 }]), 'a1', 'e1', noDodge)
    expect(findUnit(struck, 'e1')!.hp).toBe(0)
    expect(struck.log).toEqual(['Mira hits Skeleton for 6.', 'Skeleton falls.'])
    expect(struck.result).toBe('won')
  })

  it('adds no fight scene when told not to (the parry card already showed the attack)', () => {
    const struck = strike(makeTestBattle([mira, skeleton]), 'a1', 'e1', noDodge, { showScene: false })
    expect(struck.scenes).toEqual([])
    expect(struck.nextSceneId).toBe(1)
  })

  it('multiplies the damage by the shot’s power (a bullseye in the aiming game), rounded', () => {
    // 6 x 1.2 = 7.2, rounded to 7.
    const struck = strike(makeTestBattle([mira, skeleton]), 'a1', 'e1', noDodge, { power: 1.2 })
    expect(findUnit(struck, 'e1')!.hp).toBe(12 - 7)
    expect(struck.log).toEqual(['Mira hits Skeleton for 7.'])
  })
})
