import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../tests/testBattle'
import { canCast, isAimed, knowsAndCanPay, paidFor, SPELLS, usableSpells } from '../spells'
import { makeTestUnit } from '../../tests/testUnit'

// 10 Wisdom (resistance): the mage's damage isn't rolled up or down, so it's exact.
const mage = makeTestUnit({ id: 'a1', mp: 6, maxMp: 6, spellPower: 4, resistance: 10, spells: ['firebolt'], tile: { x: 0, y: 0 } })
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', resistance: 1, hp: 12, maxHp: 12, tile: { x: 3, y: 0 } })

/** An open map with no mountains or lakes. */
const OPEN = makeTestBattle([]).map

describe('canCast', () => {
  it('needs the spell, enough MP, a target of the right side, and the target in range', () => {
    expect(canCast(mage, 'firebolt', skeleton, OPEN)).toBe(true)
    expect(canCast({ ...mage, mp: 2 }, 'firebolt', skeleton, OPEN)).toBe(false)
    expect(canCast({ ...mage, spells: [] }, 'firebolt', skeleton, OPEN)).toBe(false)
    expect(canCast(mage, 'firebolt', { ...skeleton, tile: { x: 4, y: 0 } }, OPEN)).toBe(false)
    expect(canCast(mage, 'firebolt', makeTestUnit({ id: 'a2', tile: { x: 1, y: 0 } }), OPEN)).toBe(false)
  })

  it('miracles cost Divinity, and healing spells go on allies', () => {
    const priest = makeTestUnit({ id: 'a2', divinity: 4, maxDivinity: 4, spells: ['heal'] })
    const hurt = makeTestUnit({ id: 'a3', hp: 5, tile: { x: 1, y: 1 } })
    expect(canCast(priest, 'heal', hurt, OPEN)).toBe(true)
    expect(canCast(priest, 'heal', { ...skeleton, tile: { x: 1, y: 0 } }, OPEN)).toBe(false)
    expect(canCast({ ...priest, divinity: 2 }, 'heal', hurt, OPEN)).toBe(false)
  })

  // The spells and miracles that help go on an ally next to the caster, or on the caster, never on an enemy.
  it.each(['haste', 'barrier', 'determination'] as const)('%s goes on an ally (or yourself), not an enemy', (spell) => {
    const helper = makeTestUnit({ id: 'a1', mp: 10, maxMp: 10, divinity: 10, maxDivinity: 10, spells: [spell], tile: { x: 0, y: 0 } })
    expect(canCast(helper, spell, makeTestUnit({ id: 'a2', tile: { x: 1, y: 0 } }), OPEN)).toBe(true)
    expect(canCast(helper, spell, helper, OPEN)).toBe(true)
    expect(canCast(helper, spell, { ...skeleton, tile: { x: 1, y: 0 } }, OPEN)).toBe(false)
  })
})

describe('usableSpells', () => {
  it('a spell needs enough Agility to cast, so heavy armor can stop a caster', () => {
    const needed = SPELLS.firebolt.castAgility
    expect(needed).toBeGreaterThan(0)
    expect(usableSpells(['firebolt'], needed)).toEqual(['firebolt'])
    expect(usableSpells(['firebolt'], needed - 1)).toEqual([])
  })

  it('miracles need no Agility', () => {
    expect(usableSpells(['heal'], 0)).toEqual(['heal'])
  })
})

describe('knowsAndCanPay and paidFor', () => {
  it('needs the spell learned (and castable) and enough MP or Divinity', () => {
    expect(knowsAndCanPay(mage, 'firebolt')).toBe(true)
    expect(knowsAndCanPay({ ...mage, mp: 2 }, 'firebolt')).toBe(false)
    expect(knowsAndCanPay(mage, 'fireball')).toBe(false)
  })

  it('takes the cost from what the spell is paid with', () => {
    expect(paidFor(mage, 'firebolt').mp).toBe(6 - SPELLS.firebolt.cost)
    const priest = makeTestUnit({ divinity: 5, spells: ['heal'] })
    expect(paidFor(priest, 'heal')).toMatchObject({ divinity: 5 - SPELLS.heal.cost, mp: priest.mp })
  })
})

describe('isAimed', () => {
  it('is true for spells cast at a tile, false for spells cast on one unit', () => {
    expect(['fireball', 'lightning-bolt', 'ice-wall'].every((spell) => isAimed(spell as never))).toBe(true)
    expect(['firebolt', 'heal', 'barrier', 'haste', 'revive'].some((spell) => isAimed(spell as never))).toBe(false)
  })
})
