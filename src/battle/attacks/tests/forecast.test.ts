import { describe, expect, it } from 'vitest'
import { hitForecast } from '../forecast'
import { makeTestUnit } from '../../tests/testUnit'

describe('hitForecast', () => {
  const enemy = makeTestUnit({ id: 'e1', side: 'enemy', defense: 2, resistance: 1, agility: 5 })

  it('gives the dodge chance as a whole percent for a normal physical attack', () => {
    const attacker = makeTestUnit({ attack: 6 })
    // The enemy has 5 Agility and the attacker 0: 5 points x 5% = 25%.
    expect(hitForecast(attacker, 'attack', enemy).dodgePercent).toBe(25)
  })

  it('gives the lowest and highest damage the attack can roll', () => {
    const attacker = makeTestUnit({ attack: 6, resistance: 0 })
    // 3 + 6 attack - 2 defense = 7. With no Wisdom it spreads 30%: 4.9 to 9.1, rounded 5 to 9.
    expect(hitForecast(attacker, 'attack', enemy)).toMatchObject({ minDamage: 5, maxDamage: 9 })
  })

  it('gives one number when the attacker has 10 Wisdom (no randomness left)', () => {
    const sage = makeTestUnit({ attack: 6, resistance: 10 })
    expect(hitForecast(sage, 'attack', enemy)).toMatchObject({ minDamage: 7, maxDamage: 7 })
  })

  it('says magic attacks and spells cannot be dodged', () => {
    const mage = makeTestUnit({ attackKind: 'magic', spellPower: 4, spells: ['firebolt'], mp: 9, maxMp: 9 })
    expect(hitForecast(mage, 'attack', enemy).dodgePercent).toBe(0)
    expect(hitForecast(mage, 'firebolt', enemy).dodgePercent).toBe(0)
  })

  it('uses spell damage for a spell', () => {
    const mage = makeTestUnit({ spellPower: 4, resistance: 10, spells: ['firebolt'], mp: 9, maxMp: 9 })
    // 3 + 4 power - 1 resistance = 6, with no spread at 10 Wisdom.
    expect(hitForecast(mage, 'firebolt', enemy)).toMatchObject({ minDamage: 6, maxDamage: 6 })
  })

  it('gives 0% dodge against a target that cannot dodge (holding a mortar)', () => {
    const attacker = makeTestUnit({ attack: 6 })
    expect(hitForecast(attacker, 'attack', { ...enemy, noDodge: true }).dodgePercent).toBe(0)
  })
})
