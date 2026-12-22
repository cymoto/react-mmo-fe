import { describe, expect, it } from 'vitest'
import { hitForecast } from './forecast'
import { makeTestUnit } from './testUnit'

describe('hitForecast', () => {
  const enemy = makeTestUnit({ id: 'e1', side: 'enemy', defense: 2, resistance: 1, agility: 5 })

  it('gives the dodge chance as a whole percent for a normal physical attack', () => {
    const attacker = makeTestUnit({ attack: 6 })
    // 5 Agility x 3% = 15%.
    expect(hitForecast(attacker, 'attack', enemy).dodgePercent).toBe(15)
  })

  it('gives the damage the attack would do, as the low and high end', () => {
    const attacker = makeTestUnit({ attack: 6 })
    // 3 + 6 attack - 2 defense = 7. Damage has no random spread, so both ends match.
    expect(hitForecast(attacker, 'attack', enemy)).toMatchObject({ minDamage: 7, maxDamage: 7 })
  })

  it('says magic attacks and spells cannot be dodged', () => {
    const mage = makeTestUnit({ attackKind: 'magic', spellPower: 4, spells: ['firebolt'], mp: 9, maxMp: 9 })
    expect(hitForecast(mage, 'attack', enemy).dodgePercent).toBe(0)
    expect(hitForecast(mage, 'firebolt', enemy).dodgePercent).toBe(0)
  })

  it('uses spell damage for a spell', () => {
    const mage = makeTestUnit({ spellPower: 4, spells: ['firebolt'], mp: 9, maxMp: 9 })
    // 3 + 4 power - 1 resistance = 6.
    expect(hitForecast(mage, 'firebolt', enemy)).toMatchObject({ minDamage: 6, maxDamage: 6 })
  })

  it('gives 0% dodge against a target that cannot dodge (holding a mortar)', () => {
    const attacker = makeTestUnit({ attack: 6 })
    expect(hitForecast(attacker, 'attack', { ...enemy, noDodge: true }).dodgePercent).toBe(0)
  })
})
