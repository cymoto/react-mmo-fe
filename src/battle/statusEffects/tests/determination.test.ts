import { describe, expect, it } from 'vitest'
import { DETERMINATION_TURNS } from '../../../config/miracles'
import { SeededDice } from '../../../core/random'
import { findUnit } from '../../battleState'
import { determinationTurnsOf, hasDetermination, steady, wearDownDetermination } from '../determination'
import { castSpell, endTurn } from '../../turns/playerTurn'
import { canCast } from '../../magic/spells'
import { castOn, spellAmount } from '../../magic/spellEffects'
import { describeReach } from '../../descriptions/spellText'
import { unitInfo } from '../../descriptions/unitInfo'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const cleric = makeTestUnit({ id: 'a1', name: 'Ada', divinity: 10, maxDivinity: 10, spells: ['determination'] })
const knight = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 1, y: 0 } })
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 7, y: 5 } })
const OPEN = makeTestBattle([]).map

describe('Determination', () => {
  it('goes on an ally (or yourself), not an enemy', () => {
    expect(canCast(cleric, 'determination', knight, OPEN)).toBe(true)
    expect(canCast(cleric, 'determination', cleric, OPEN)).toBe(true)
    expect(canCast(cleric, 'determination', { ...skeleton, tile: { x: 1, y: 0 } }, OPEN)).toBe(false)
  })

  it('costs Divinity, heals and hurts nobody, and steadies the target', () => {
    expect(spellAmount(cleric, 'determination', knight)).toBe(0)
    const result = castOn(cleric, 'determination', knight, new SeededDice(1))
    expect(result.caster.divinity).toBeLessThan(10)
    expect(result.target.hp).toBe(knight.hp)
    expect(hasDetermination(result.target)).toBe(true)
    expect(result.line).toBe('Ada casts Determination on Bram, whose aim and swing are steadier.')
  })

  it('counts a unit with no Determination field (an older saved battle) as without it', () => {
    expect(hasDetermination(knight)).toBe(false)
    expect(determinationTurnsOf(knight)).toBe(0)
  })

  it('casting it again starts it over (it doesn’t stack)', () => {
    const once = castOn(cleric, 'determination', knight, new SeededDice(1)).target
    const twice = castOn(cleric, 'determination', once, new SeededDice(1)).target
    expect(determinationTurnsOf(twice)).toBe(determinationTurnsOf(once))
  })

  it(`lasts the rest of this turn and the next ${DETERMINATION_TURNS} of your turns, then wears off`, () => {
    let battle = makeTestBattle([cleric, { ...knight, acted: true }, skeleton])
    battle = castSpell(battle, 'a1', 'determination', 'a2', new SeededDice(1))
    expect(hasDetermination(findUnit(battle, 'a2')!)).toBe(true)
    for (let turn = 1; turn <= DETERMINATION_TURNS; turn++) {
      expect(battle.turn).toBe(turn + 1)
      expect(hasDetermination(findUnit(battle, 'a2')!)).toBe(true)
      battle = endTurn(battle, new SeededDice(1))
    }
    expect(hasDetermination(findUnit(battle, 'a2')!)).toBe(false)
  })

  it('says what it does in the shops and the Info tab, and on the unit’s info', () => {
    expect(describeReach('determination')).toBe(`Steadies someone up to 3 away for ${DETERMINATION_TURNS} turns: their melee strike and their aim are easier`)
    const steadied = unitInfo(makeTestAdventurer(), makeTestUnit({ determinationTurns: 2 }))
    expect(steadied.battle).toContainEqual({ label: 'Determination', value: 'steadier strike and aim, 2 turns left' })
    expect(unitInfo(makeTestAdventurer(), knight).battle.map((line) => line.label)).not.toContain('Determination')
  })
})

describe('Determination edge cases', () => {
  it('a fresh cast always sets it to one more than DETERMINATION_TURNS, whatever was left', () => {
    expect(determinationTurnsOf(steady(knight))).toBe(DETERMINATION_TURNS + 1)
    expect(determinationTurnsOf(steady({ ...knight, determinationTurns: 1 }))).toBe(DETERMINATION_TURNS + 1)
  })

  it('wears down by one a turn and stops at 0, leaving units without it alone', () => {
    const [worn] = wearDownDetermination([{ ...knight, determinationTurns: 1 }])
    expect(determinationTurnsOf(worn)).toBe(0)
    expect(hasDetermination(worn)).toBe(false)
    expect(wearDownDetermination([knight])[0]).toBe(knight)
  })
})
