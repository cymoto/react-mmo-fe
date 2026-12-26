import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { castOn, spellAmount } from '../spellEffects'
import { SPELLS } from '../spells'
import { makeTestUnit } from '../../tests/testUnit'

// 10 Wisdom (resistance): the mage's damage isn't rolled up or down, so it's exact.
const mage = makeTestUnit({ id: 'a1', mp: 6, maxMp: 6, spellPower: 4, resistance: 10, spells: ['firebolt'], tile: { x: 0, y: 0 } })
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', resistance: 1, hp: 12, maxHp: 12, tile: { x: 3, y: 0 } })

describe('castOn', () => {
  it('Firebolt does magic damage and costs MP', () => {
    const result = castOn(mage, 'firebolt', skeleton, new SeededDice(1))
    expect(result.caster.mp).toBe(6 - SPELLS.firebolt.cost)
    expect(result.target.hp).toBe(12 - (3 + 4 - 1))
    expect(result.line).toBe('Test casts Firebolt on Test for 6.')
  })

  it('Heal heals 2 plus 2 per miracle power, but not past max HP', () => {
    const priest = makeTestUnit({ name: 'Ada', divinity: 6, maxDivinity: 6, miraclePower: 3, spells: ['heal'] })
    const hurt = makeTestUnit({ id: 'a3', name: 'Bram', hp: 5, maxHp: 20 })
    expect(castOn(priest, 'heal', hurt, new SeededDice(1)).target.hp).toBe(13)
    expect(castOn(priest, 'heal', { ...hurt, hp: 18 }, new SeededDice(1)).target.hp).toBe(20)
    expect(castOn(priest, 'heal', hurt, new SeededDice(1)).line).toBe('Ada casts Heal on Bram and heals 8.')
  })

  it('a caster healing themselves gets the heal and pays the cost on the same unit', () => {
    const priest = makeTestUnit({ hp: 5, divinity: 6, maxDivinity: 6, miraclePower: 3, spells: ['heal'] })
    const result = castOn(priest, 'heal', priest, new SeededDice(1))
    expect(result.target.hp).toBe(13)
    expect(result.target.divinity).toBe(3)
  })
})

describe('spellAmount', () => {
  it('is the damage before the roll for a damage spell', () => {
    // 3 + 4 spell power - 1 resistance.
    expect(spellAmount(mage, 'firebolt', skeleton)).toBe(6)
  })

  it('never heals past the target’s most HP', () => {
    const priest = makeTestUnit({ miraclePower: 10 })
    expect(spellAmount(priest, 'heal', makeTestUnit({ hp: 18, maxHp: 20 }))).toBe(2)
  })

  it('is 0 for spells that neither hurt nor heal', () => {
    expect(spellAmount(mage, 'barrier', skeleton)).toBe(0)
    expect(spellAmount(mage, 'haste', skeleton)).toBe(0)
    expect(spellAmount(mage, 'ice-wall', skeleton)).toBe(0)
  })
})
