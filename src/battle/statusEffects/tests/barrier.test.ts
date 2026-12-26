import { describe, expect, it } from 'vitest'
import { BARRIER_BLOCK, BARRIER_TURNS } from '../../../config/miracles'
import { SeededDice } from '../../../core/random'
import { findUnit } from '../../battleState'
import { strike } from '../../attacks/strike'
import { blockDamage, wearDownBarriers } from '../barrier'
import { attackDamage } from '../../attacks/combat'
import { hitForecast } from '../../attacks/forecast'
import { endTurn } from '../../turns/playerTurn'
import { canCast } from '../../magic/spells'
import { castOn } from '../../magic/spellEffects'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const priest = makeTestUnit({ id: 'a1', name: 'Ada', divinity: 6, maxDivinity: 6, spells: ['barrier'] })
const knight = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 1, y: 0 } })
const OPEN = makeTestBattle([]).map

describe('Barrier', () => {
  it('goes on an ally (or yourself), not an enemy', () => {
    const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 1, y: 0 } })
    expect(canCast(priest, 'barrier', knight, OPEN)).toBe(true)
    expect(canCast(priest, 'barrier', priest, OPEN)).toBe(true)
    expect(canCast(priest, 'barrier', skeleton, OPEN)).toBe(false)
  })

  it('costs Divinity and shields the target for a few turns', () => {
    const result = castOn(priest, 'barrier', knight, new SeededDice(1))
    expect(result.caster.divinity).toBeLessThan(6)
    expect(result.target.barrierTurns).toBe(BARRIER_TURNS)
    expect(result.target.hp).toBe(knight.hp)
    expect(result.line).toBe(`Ada casts Barrier on Bram, who takes ${BARRIER_BLOCK} less damage from each hit.`)
  })

  it('cuts every hit by 1, never below 0', () => {
    const shielded = { ...knight, barrierTurns: 2 }
    expect(blockDamage(shielded, 5)).toBe(5 - BARRIER_BLOCK)
    expect(blockDamage(shielded, 0)).toBe(0)
    expect(blockDamage(knight, 5)).toBe(5)
  })

  it('cuts a normal attack', () => {
    // 10 Wisdom: the hit isn't rolled up or down, so it's exact.
    const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', attack: 4, resistance: 10, tile: { x: 2, y: 0 } })
    const target = { ...knight, defense: 1, barrierTurns: 3 }
    const after = strike(makeTestBattle([skeleton, target]), 'e1', 'a2', new SeededDice(1))
    expect(findUnit(after, 'a2')!.hp).toBe(20 - (attackDamage(skeleton, target) - BARRIER_BLOCK))
  })

  it('shows up in the forecast', () => {
    const mage = makeTestUnit({ id: 'e1', side: 'enemy', attack: 4, resistance: 10 })
    const target = { ...knight, defense: 1, barrierTurns: 3 }
    expect(hitForecast(mage, 'attack', target).maxDamage).toBe(attackDamage(mage, target) - BARRIER_BLOCK)
  })

  it('wears off a turn at a time, at the start of each of your turns', () => {
    const units = wearDownBarriers([{ ...knight, barrierTurns: 2 }, priest])
    expect(units.map((unit) => unit.barrierTurns)).toEqual([1, 0])
    const battle = makeTestBattle([{ ...knight, barrierTurns: BARRIER_TURNS, acted: true }, makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 7, y: 5 } })])
    const next = endTurn(battle, new SeededDice(1))
    expect(findUnit(next, 'a2')!.barrierTurns).toBe(BARRIER_TURNS - 1)
  })
})
