import { describe, expect, it } from 'vitest'
import { REVIVE_HP_SHARE } from '../../../config/miracles'
import { SeededDice } from '../../../core/random'
import { findUnit } from '../../battleState'
import { castSpell } from '../../turns/playerTurn'
import { canRevive, revivedHp } from '../revive'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const priest = makeTestUnit({ id: 'a1', name: 'Ada', divinity: 10, maxDivinity: 10, spells: ['revive'] })
const fallen = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 1, y: 0 }, hp: 0, maxHp: 20 })
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 7, y: 5 } })

describe('Revive', () => {
  it('works on a fallen ally next to the priest', () => {
    const battle = makeTestBattle([priest, fallen, skeleton])
    expect(canRevive(battle, priest, 'revive', fallen)).toBe(true)
  })

  it("doesn't work on someone still standing, a fallen enemy, or someone too far away", () => {
    const battle = makeTestBattle([priest, fallen, skeleton])
    expect(canRevive(battle, priest, 'revive', { ...fallen, hp: 5 })).toBe(false)
    expect(canRevive(battle, priest, 'revive', { ...skeleton, hp: 0, tile: { x: 1, y: 0 } })).toBe(false)
    expect(canRevive(battle, priest, 'revive', { ...fallen, tile: { x: 3, y: 0 } })).toBe(false)
  })

  it("doesn't work when someone else now stands where they fell", () => {
    const blocker = makeTestUnit({ id: 'a3', tile: { x: 1, y: 0 } })
    const battle = makeTestBattle([priest, fallen, blocker, skeleton])
    expect(canRevive(battle, priest, 'revive', fallen)).toBe(false)
  })

  it('brings them back with part of their HP, costs Divinity, and they wait until next turn', () => {
    // A third adventurer who hasn't acted yet keeps the turn going, so it can be seen that Bram waits.
    const archer = makeTestUnit({ id: 'a3', tile: { x: 0, y: 5 } })
    const battle = castSpell(makeTestBattle([priest, fallen, archer, skeleton]), 'a1', 'revive', 'a2', new SeededDice(1))
    const bram = findUnit(battle, 'a2')!
    expect(bram.hp).toBe(revivedHp(fallen))
    expect(revivedHp(fallen)).toBe(Math.max(1, Math.floor(20 * REVIVE_HP_SHARE)))
    expect(bram.acted).toBe(true)
    expect(findUnit(battle, 'a1')!.divinity).toBeLessThan(10)
    expect(battle.log).toContain(`Ada casts Revive on Bram, who gets back up with ${revivedHp(fallen)} HP.`)
  })

  it('shows in the fight scene as a heal', () => {
    const battle = castSpell(makeTestBattle([priest, fallen, skeleton]), 'a1', 'revive', 'a2', new SeededDice(1))
    expect(battle.scenes.at(-1)?.results).toEqual([{ unitId: 'a2', change: 'heal', amount: revivedHp(fallen) }])
  })
})
