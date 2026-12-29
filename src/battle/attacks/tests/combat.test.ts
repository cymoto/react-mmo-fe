import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { damageRange, damageSpread, dodgeChance, magicDamage, physicalDamage, poweredAmount, resolveAttack, rollDamage } from '../combat'
import { FOREST_DODGE } from '../../../config/terrain'
import { hitForecast } from '../forecast'
import { isBlocked } from '../../grid'
import { strike } from '../strike'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

describe('damage', () => {
  // Physical: 3 + attack - defense. Magic: 3 + spell power - resistance. Never under 1.
  it.each([
    { name: 'physical: 3 plus attack, minus defense', hit: physicalDamage, attacker: { attack: 5 }, target: { defense: 2 }, damage: 6 },
    { name: 'magic: 3 plus spell power, minus resistance', hit: magicDamage, attacker: { spellPower: 4 }, target: { resistance: 3 }, damage: 4 },
    { name: 'always at least 1', hit: physicalDamage, attacker: { attack: 0 }, target: { defense: 20 }, damage: 1 },
  ])('$name', ({ hit, attacker, target, damage }) => {
    expect(hit(makeTestUnit(attacker), makeTestUnit(target))).toBe(damage)
  })
})

describe('dodgeChance', () => {
  // 5% for each point of Agility the target has over an attacker with 3, capped at 50%.
  it.each([
    { targetAgility: 7, chance: 0.2 },
    { targetAgility: 3, chance: 0 },
    { targetAgility: 1, chance: 0 },
    { targetAgility: 30, chance: 0.5 },
  ])('is $chance against a target with $targetAgility Agility', ({ targetAgility, chance }) => {
    expect(dodgeChance(makeTestUnit({ agility: 3 }), makeTestUnit({ agility: targetAgility }))).toBeCloseTo(chance)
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
const diceRolling = (value: number): SeededDice => {
  const dice = new SeededDice(1)
  dice.next = () => value
  return dice
}

describe('damage randomness', () => {
  // 30% either way with no Wisdom, 3% narrower per point, none from 10 up.
  it.each([
    { wisdom: 0, spread: 0.3 },
    { wisdom: 4, spread: 0.18 },
    { wisdom: 10, spread: 0 },
    { wisdom: 15, spread: 0 },
  ])('spreads damage by $spread with $wisdom Wisdom', ({ wisdom, spread }) => {
    expect(damageSpread(makeTestUnit({ resistance: wisdom }))).toBeCloseTo(spread)
  })

  it('gives the lowest and highest damage a hit can roll', () => {
    // 10 damage, 30% spread: 7 to 13.
    expect(damageRange(10, makeTestUnit({ resistance: 0 }))).toEqual({ min: 7, max: 13 })
    // At 10 Wisdom it's always the same.
    expect(damageRange(10, makeTestUnit({ resistance: 10 }))).toEqual({ min: 10, max: 10 })
    // The low end never drops under 1.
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

describe('forests', () => {
  const map = { cols: 8, rows: 6, walls: [], lakes: [], forests: [{ x: 3, y: 0 }] }

  it(`give whoever stands in one ${FOREST_DODGE * 100}% more chance to dodge`, () => {
    const attacker = makeTestUnit({ agility: 3 })
    const inTrees = makeTestUnit({ agility: 7, tile: { x: 3, y: 0 } })
    const inField = makeTestUnit({ agility: 7, tile: { x: 4, y: 0 } })
    expect(dodgeChance(attacker, inTrees, map)).toBeCloseTo(dodgeChance(attacker, inField, map) + FOREST_DODGE)
    // Even someone slower than the attacker can hide in the trees.
    expect(dodgeChance(makeTestUnit({ agility: 9 }), { ...inTrees, agility: 0 }, map)).toBeCloseTo(FOREST_DODGE)
  })

  it('help a hero dodge an enemy shot from range too (an archer, a musket, a boulder), not only a melee hit (n asked)', () => {
    const archer = makeTestUnit({ id: 'e1', side: 'enemy', agility: 2, attackRange: 5, tile: { x: 3, y: 5 } })
    const heroInTrees = makeTestUnit({ id: 'a1', agility: 2, tile: { x: 3, y: 0 } })
    const heroInField = { ...heroInTrees, tile: { x: 4, y: 0 } }
    expect(dodgeChance(archer, heroInTrees, map)).toBeCloseTo(dodgeChance(archer, heroInField, map) + FOREST_DODGE)
    let dodges = 0
    const dice = new SeededDice(5)
    for (let i = 0; i < 1000; i++) if (resolveAttack(archer, heroInTrees, dice, false, map).dodged) dodges++
    expect(dodges / 1000).toBeGreaterThan(FOREST_DODGE - 0.05)
  })

  it("don't help someone holding a mortar (they can't dodge at all)", () => {
    expect(dodgeChance(makeTestUnit(), makeTestUnit({ noDodge: true, tile: { x: 3, y: 0 } }), map)).toBe(0)
  })

  it('show in the forecast', () => {
    const target = makeTestUnit({ side: 'enemy', agility: 0, tile: { x: 3, y: 0 } })
    expect(hitForecast(makeTestUnit({ agility: 5 }), 'attack', target, map).dodgePercent).toBe(FOREST_DODGE * 100)
  })

  it('make real attacks miss more', () => {
    const attacker = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 2, y: 0 } })
    const hero = makeTestUnit({ id: 'a1', tile: { x: 3, y: 0 }, hp: 999, maxHp: 999 })
    let dodges = 0
    for (let seed = 1; seed <= 200; seed++) {
      const battle = strike(makeTestBattle([attacker, hero], { map }), 'e1', 'a1', new SeededDice(seed))
      if (battle.scenes.at(-1)?.results[0].change === 'dodge') dodges++
    }
    expect(dodges).toBeGreaterThan(20)
  })

  it('can be walked through', () => {
    expect(isBlocked(map, { x: 3, y: 0 })).toBe(false)
  })
})

describe('poweredAmount', () => {
  // A spell's damage times the cast's power (see castAttempt.ts), rounded, never below 1.
  it.each([
    [5, 1.25, 6],
    [5, 0.75, 4],
    [1, 0.75, 1],
    [8, 1, 8],
  ])('%i damage at %f power is %i', (amount, power, result) => {
    expect(poweredAmount(amount, power)).toBe(result)
  })
})
