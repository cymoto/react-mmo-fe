import { describe, expect, it } from 'vitest'
import { HASTE_MOVE, HASTE_TURNS } from '../../../config/spells'
import { SeededDice } from '../../../core/random'
import { findUnit, moveTargets } from '../../battleState'
import { currentMoveRange } from '../haste'
import { castSpell, endTurn } from '../../turns/playerTurn'
import { canCast } from '../../magic/spells'
import { castOn } from '../../magic/spellEffects'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const mage = makeTestUnit({ id: 'a1', name: 'Ada', mp: 10, maxMp: 10, spells: ['haste'] })
const knight = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 1, y: 0 }, moveRange: 3 })
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 7, y: 5 } })
const OPEN = makeTestBattle([]).map

describe('Haste', () => {
  it('goes on an ally (or yourself), not an enemy', () => {
    expect(canCast(mage, 'haste', knight, OPEN)).toBe(true)
    expect(canCast(mage, 'haste', mage, OPEN)).toBe(true)
    expect(canCast(mage, 'haste', { ...skeleton, tile: { x: 1, y: 0 } }, OPEN)).toBe(false)
  })

  it('costs MP and lets the target walk farther', () => {
    const result = castOn(mage, 'haste', knight, new SeededDice(1))
    expect(result.caster.mp).toBeLessThan(10)
    expect(currentMoveRange(result.target)).toBe(3 + HASTE_MOVE)
    expect(result.line).toBe(`Ada casts Haste on Bram, who can walk ${HASTE_MOVE} tiles farther.`)
  })

  it('makes more tiles reachable', () => {
    const hasted = castOn(mage, 'haste', knight, new SeededDice(1)).target
    const battle = makeTestBattle([mage, knight, skeleton])
    expect(moveTargets(battle, hasted).size).toBeGreaterThan(moveTargets(battle, knight).size)
  })

  it(`lasts the next ${HASTE_TURNS} of your turns, then wears off`, () => {
    let battle = makeTestBattle([mage, { ...knight, acted: true }, skeleton])
    battle = castSpell(battle, 'a1', 'haste', 'a2', new SeededDice(1))
    for (let turn = 1; turn <= HASTE_TURNS; turn++) {
      expect(battle.turn).toBe(turn + 1)
      expect(currentMoveRange(findUnit(battle, 'a2')!)).toBe(3 + HASTE_MOVE)
      battle = endTurn(battle, new SeededDice(turn))
    }
    expect(currentMoveRange(findUnit(battle, 'a2')!)).toBe(3)
  })

  it('shows in the fight scene', () => {
    const battle = castSpell(makeTestBattle([mage, knight, skeleton]), 'a1', 'haste', 'a2', new SeededDice(1))
    expect(battle.scenes.at(-1)?.results).toEqual([{ unitId: 'a2', change: 'haste', amount: 0 }])
  })
})
