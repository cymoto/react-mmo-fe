import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { findUnit } from '../../battleState'
import { castOnTarget } from '../spellCasting'
import { castOn, spellAmount } from '../spellEffects'
import { SPELLS } from '../spells'
import { GREATER_HEAL_BASE, GREATER_HEAL_PER_POWER, HEAL_BASE, HEAL_PER_POWER } from '../../../config/miracles'
import { makeTestBattle } from '../../tests/testBattle'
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

  it('Greater Heal heals more: its own base plus its own amount per miracle power', () => {
    const priest = makeTestUnit({ name: 'Ada', divinity: 10, maxDivinity: 10, miraclePower: 3, spells: ['greater-heal'] })
    const hurt = makeTestUnit({ id: 'a3', name: 'Bram', hp: 1, maxHp: 40 })
    const healed = GREATER_HEAL_BASE + GREATER_HEAL_PER_POWER * 3
    expect(healed).toBeGreaterThan(HEAL_BASE + HEAL_PER_POWER * 3)
    const result = castOn(priest, 'greater-heal', hurt, new SeededDice(1))
    expect(result.target.hp).toBe(1 + healed)
    expect(result.caster.divinity).toBe(10 - SPELLS['greater-heal'].cost)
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

// castOnTarget is castOn inside a battle: it puts both units back, logs the line and adds a fight scene.
const healer = makeTestUnit({ id: 'a1', name: 'Mira', divinity: 10, maxDivinity: 10, miraclePower: 2, spells: ['heal'] })
const hurtAlly = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 1, y: 0 }, hp: 5, maxHp: 20 })

describe('castOnTarget', () => {
  it('puts the paid caster and the changed target back in the battle, logs it and shows it', () => {
    const healed = spellAmount(healer, 'heal', hurtAlly)
    const cast = castOnTarget(makeTestBattle([healer, hurtAlly]), healer, 'heal', hurtAlly, new SeededDice(1))
    expect(findUnit(cast, 'a1')!.divinity).toBe(7)
    expect(findUnit(cast, 'a2')!.hp).toBe(5 + healed)
    expect(cast.log).toEqual([`Mira casts Heal on Bram and heals ${healed}.`])
    expect(cast.scenes).toEqual([{ id: 1, actorId: 'a1', action: 'casts Heal', terrain: 'plains', results: [{ unitId: 'a2', change: 'heal', amount: healed }] }])
  })

  it('makes the caster the scene’s target when they cast on themselves, and keeps both the payment and the heal', () => {
    const hurtPriest = { ...healer, hp: 5 }
    const cast = castOnTarget(makeTestBattle([hurtPriest]), hurtPriest, 'heal', hurtPriest, new SeededDice(1))
    const after = findUnit(cast, 'a1')!
    expect(after.divinity).toBe(7)
    expect(after.hp).toBeGreaterThan(5)
    expect(cast.scenes[0].results[0]).toMatchObject({ unitId: 'a1', change: 'heal' })
  })
})
