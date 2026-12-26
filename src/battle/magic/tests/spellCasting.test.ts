import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { findUnit } from '../../battleState'
import { castOnTarget } from '../spellCasting'
import { spellAmount } from '../spellEffects'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const priest = makeTestUnit({ id: 'a1', name: 'Mira', divinity: 10, maxDivinity: 10, miraclePower: 2, spells: ['heal'] })
const hurtAlly = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 1, y: 0 }, hp: 5, maxHp: 20 })

describe('castOnTarget', () => {
  it('puts the paid caster and the changed target back in the battle, logs it and shows it', () => {
    const healed = spellAmount(priest, 'heal', hurtAlly)
    const cast = castOnTarget(makeTestBattle([priest, hurtAlly]), priest, 'heal', hurtAlly, new SeededDice(1))
    expect(findUnit(cast, 'a1')!.divinity).toBe(7)
    expect(findUnit(cast, 'a2')!.hp).toBe(5 + healed)
    expect(cast.log).toEqual([`Mira casts Heal on Bram and heals ${healed}.`])
    expect(cast.scenes).toEqual([{ id: 1, actorId: 'a1', action: 'casts Heal', terrain: 'plains', results: [{ unitId: 'a2', change: 'heal', amount: healed }] }])
  })

  it('makes the caster the scene’s target when they cast on themselves, and keeps both the payment and the heal', () => {
    const hurtPriest = { ...priest, hp: 5 }
    const cast = castOnTarget(makeTestBattle([hurtPriest]), hurtPriest, 'heal', hurtPriest, new SeededDice(1))
    const after = findUnit(cast, 'a1')!
    expect(after.divinity).toBe(7)
    expect(after.hp).toBeGreaterThan(5)
    expect(cast.scenes[0].results[0]).toMatchObject({ unitId: 'a1', change: 'heal' })
  })
})
