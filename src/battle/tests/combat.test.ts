import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../core/random'
import { damageRange, damageSpread, dodgeChance, magicDamage, physicalDamage, resolveAttack, rollDamage } from '../combat'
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
  const attacker = makeTestUnit({ agility: 3 })

  it('is 5% for each point of Agility the target has over the attacker', () => {
    expect(dodgeChance(attacker, makeTestUnit({ agility: 7 }))).toBeCloseTo(0.2)
  })

  it('is 0 when the attacker is as quick or quicker', () => {
    expect(dodgeChance(attacker, makeTestUnit({ agility: 3 }))).toBe(0)
    expect(dodgeChance(attacker, makeTestUnit({ agility: 1 }))).toBe(0)
  })

  it('never goes above 50%', () => {
    expect(dodgeChance(attacker, makeTestUnit({ agility: 30 }))).toBeCloseTo(0.5)
  })
})

describe('resolveAttack', () => {
  it('never dodges when the target is no quicker than the attacker', () => {
    const result = resolveAttack(makeTestUnit({ attack: 4, resistance: 10 }), makeTestUnit({ defense: 1 }), new SeededDice(1), false)
    expect(result).toEqual({ dodged: false, damage: 6 })
  })

  it('halves damage (rounding up) while the party is shielded', () => {
    const result = resolveAttack(makeTestUnit({ attack: 4, resistance: 10 }), makeTestUnit({ defense: 2 }), new SeededDice(1), true)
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

/** Dice that always roll the same number, so a test knows exactly where in the spread a hit lands. */
function diceRolling(value: number): SeededDice {
  const dice = new SeededDice(1)
  dice.next = () => value
  return dice
}

describe('damage randomness', () => {
  it('spreads damage up to 30% either way with no Wisdom', () => {
    expect(damageSpread(makeTestUnit({ resistance: 0 }))).toBeCloseTo(0.3)
  })

  it('narrows the spread by 3% per point of Wisdom, down to none at 10', () => {
    expect(damageSpread(makeTestUnit({ resistance: 4 }))).toBeCloseTo(0.18)
    expect(damageSpread(makeTestUnit({ resistance: 10 }))).toBe(0)
    expect(damageSpread(makeTestUnit({ resistance: 15 }))).toBe(0)
  })

  it('gives the lowest and highest damage a hit can roll', () => {
    // 10 damage, 30% spread: 7 to 13.
    expect(damageRange(10, makeTestUnit({ resistance: 0 }))).toEqual({ min: 7, max: 13 })
    // At 10 Wisdom it's always the same.
    expect(damageRange(10, makeTestUnit({ resistance: 10 }))).toEqual({ min: 10, max: 10 })
  })

  it('never lets the low end drop under 1', () => {
    expect(damageRange(1, makeTestUnit({ resistance: 0 })).min).toBe(1)
  })

  it('rolls from the bottom to the top of the range', () => {
    const attacker = makeTestUnit({ resistance: 0 })
    expect(rollDamage(10, attacker, diceRolling(0))).toBe(7)
    expect(rollDamage(10, attacker, diceRolling(0.5))).toBe(10)
    expect(rollDamage(10, attacker, diceRolling(0.9999))).toBe(13)
  })

  it('makes a normal attack land somewhere in its range', () => {
    const attacker = makeTestUnit({ attack: 7, resistance: 0 })
    const target = makeTestUnit({ defense: 0 })
    // 3 + 7 - 0 = 10, so 7 to 13.
    for (let seed = 0; seed < 30; seed++) {
      const { damage } = resolveAttack(attacker, target, new SeededDice(seed), false)
      expect(damage).toBeGreaterThanOrEqual(7)
      expect(damage).toBeLessThanOrEqual(13)
    }
  })
})
