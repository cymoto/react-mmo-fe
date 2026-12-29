import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { findUnit } from '../../battleState'
import { attackUnit, castSpell } from '../../turns/playerTurn'
import { canAfford, supplyCost } from '../supplies'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const archer = makeTestUnit({ id: 'a1', ammo: { kind: 'arrows', perAttack: 1 }, attackRange: 2, resistance: 10 })
const mortarHolder = makeTestUnit({ id: 'a2', ammo: { kind: 'gunpowder', perAttack: 5 } })
const mage = makeTestUnit({ id: 'a3', spells: ['firebolt', 'heal'], mp: 9, maxMp: 9, divinity: 9, maxDivinity: 9, spellPower: 3, resistance: 10 })
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 1, y: 0 }, hp: 20, maxHp: 20, ammo: { kind: 'arrows', perAttack: 1 } })
const supplies = (s: Partial<Record<'gunpowder' | 'arrows' | 'reverence' | 'crystals', number>>) => ({ gunpowder: 0, arrows: 0, reverence: 0, crystals: 0, ...s, food: 0, medicine: 0 })

describe('supplyCost', () => {
  // A bow uses 1 arrow, a mortar 5 gunpowder; a spell its MP cost in crystals, a miracle its
  // Divinity cost in reverence. No ammo, or an enemy, uses nothing.
  it.each([
    { name: 'a bow attack', unit: archer, action: 'attack', cost: { kind: 'arrows', amount: 1 } },
    { name: 'a mortar attack', unit: mortarHolder, action: 'attack', cost: { kind: 'gunpowder', amount: 5 } },
    { name: 'a weapon with no ammo', unit: makeTestUnit(), action: 'attack', cost: null },
    { name: 'a spell (Firebolt)', unit: mage, action: 'firebolt', cost: { kind: 'crystals', amount: 3 } },
    { name: 'a miracle (Heal)', unit: mage, action: 'heal', cost: { kind: 'reverence', amount: 3 } },
    { name: 'an enemy', unit: skeleton, action: 'attack', cost: null },
  ] as const)('the supply cost of $name', ({ unit, action, cost }) => {
    expect(supplyCost(unit, action)).toEqual(cost)
  })
})

describe('canAfford', () => {
  it('needs enough of the supply in the battle', () => {
    expect(canAfford(makeTestBattle([archer], { supplies: supplies({ arrows: 1 }) }), archer, 'attack')).toBe(true)
    expect(canAfford(makeTestBattle([archer], { supplies: supplies({}) }), archer, 'attack')).toBe(false)
    expect(canAfford(makeTestBattle([mortarHolder], { supplies: supplies({ gunpowder: 4 }) }), mortarHolder, 'attack')).toBe(false)
  })
})

describe('using supplies in battle', () => {
  it('an attack with a bow uses up an arrow', () => {
    const battle = makeTestBattle([archer, skeleton], { supplies: supplies({ arrows: 3 }) })
    const after = attackUnit(battle, 'a1', 'e1', new SeededDice(1))
    expect(after.supplies.arrows).toBe(2)
    expect(findUnit(after, 'e1')!.hp).toBeLessThan(20)
  })

  it('a bow with no arrows left can’t attack', () => {
    const battle = makeTestBattle([archer, skeleton], { supplies: supplies({}) })
    expect(attackUnit(battle, 'a1', 'e1', new SeededDice(1))).toBe(battle)
  })

  it('a spell uses up magic crystals, and can’t be cast without them', () => {
    const battle = makeTestBattle([mage, skeleton], { supplies: supplies({ crystals: 5 }) })
    expect(castSpell(battle, 'a3', 'firebolt', 'e1', new SeededDice(1)).supplies.crystals).toBe(2)
    const none = makeTestBattle([mage, skeleton], { supplies: supplies({}) })
    expect(castSpell(none, 'a3', 'firebolt', 'e1', new SeededDice(1))).toBe(none)
  })

  it('a miracle uses up reverence', () => {
    const hurt = { ...mage, hp: 5 }
    const battle = makeTestBattle([hurt, skeleton], { supplies: supplies({ reverence: 3 }) })
    expect(castSpell(battle, 'a3', 'heal', 'a3', new SeededDice(1)).supplies.reverence).toBe(0)
  })
})

describe('the default captain’s pistol', () => {
  it('uses no supplies, even with a gunpowder weapon’s ammo on the unit', () => {
    const unit = makeTestUnit({ ammo: { kind: 'gunpowder', perAttack: 1 } })
    expect(supplyCost(unit, 'pistol')).toBeNull()
  })
})
