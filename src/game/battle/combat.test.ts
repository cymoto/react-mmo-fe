import { describe, expect, it } from 'vitest'
import { SeededDice } from '../random'
import { dodgeChance, magicDamage, physicalDamage, resolveAttack } from './combat'
import { makeTestUnit } from './testUnit'

describe('damage', () => {
  it('physical damage is 3 plus attack, minus the target’s defense', () => {
    expect(physicalDamage(makeTestUnit({ attack: 5 }), makeTestUnit({ defense: 2 }))).toBe(6)
  })

  it('magic damage is 3 plus spell power, minus the target’s resistance', () => {
    expect(magicDamage(makeTestUnit({ spellPower: 4 }), makeTestUnit({ resistance: 3 }))).toBe(4)
  })

  it('always does at least 1', () => {
    expect(physicalDamage(makeTestUnit({ attack: 0 }), makeTestUnit({ defense: 20 }))).toBe(1)
  })
})

describe('dodgeChance', () => {
  it('is 3% per Agility, up to 30%', () => {
    expect(dodgeChance(makeTestUnit({ agility: 4 }))).toBeCloseTo(0.12)
    expect(dodgeChance(makeTestUnit({ agility: 20 }))).toBeCloseTo(0.3)
  })
})

describe('resolveAttack', () => {
  it('never dodges with 0 Agility', () => {
    const result = resolveAttack(makeTestUnit({ attack: 4 }), makeTestUnit({ defense: 1 }), new SeededDice(1), false)
    expect(result).toEqual({ dodged: false, damage: 6 })
  })

  it('halves damage (rounding up) while the party is shielded', () => {
    const result = resolveAttack(makeTestUnit({ attack: 4 }), makeTestUnit({ defense: 2 }), new SeededDice(1), true)
    expect(result.damage).toBe(3)
  })

  it('magic attacks can’t be dodged', () => {
    const wizard = makeTestUnit({ attackKind: 'magic', spellPower: 2 })
    const dancer = makeTestUnit({ agility: 100 })
    for (let seed = 0; seed < 20; seed++) {
      expect(resolveAttack(wizard, dancer, new SeededDice(seed), false).dodged).toBe(false)
    }
  })

  it('a quick target dodges some physical attacks, and the same seed always gives the same roll', () => {
    const results = Array.from({ length: 40 }, (_, seed) =>
      resolveAttack(makeTestUnit(), makeTestUnit({ agility: 10 }), new SeededDice(seed), false),
    )
    const dodges = results.filter((result) => result.dodged)
    expect(dodges.length).toBeGreaterThan(0)
    expect(dodges.length).toBeLessThan(40)
    expect(dodges.every((result) => result.damage === 0)).toBe(true)
    expect(resolveAttack(makeTestUnit(), makeTestUnit({ agility: 10 }), new SeededDice(7), false)).toEqual(results[7])
  })
})
