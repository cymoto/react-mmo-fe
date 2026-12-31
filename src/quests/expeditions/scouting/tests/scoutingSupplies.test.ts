/**
 * What a scouting party can use, and how much is "enough" (n): arrows for bows and crossbows,
 * gunpowder for guns (more for a mortar), crystals for spells, reverence for miracles, and food and
 * medicine for everyone, each for every stop. Kinds nobody can use aren't taken and add nothing.
 */
import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import { newUniqueAdventurer } from '../../../../uniqueHeroes/uniqueHeroes'
import { enoughSupplies, supplyBonus, usableSupplyKinds } from '../scoutingSupplies'
import { archer, caster, scoutingGame, swordsman } from './testScouting'

const gunner = makeTestAdventurer({ id: 'a4', gear: { weapon: 'musket', armor: null } })
const mortarman = makeTestAdventurer({ id: 'a5', gear: { weapon: 'mortar', armor: null } })
const crossbowman = makeTestAdventurer({ id: 'a6', gear: { weapon: 'hand-crossbow', armor: null } })
const priest = makeTestAdventurer({ id: 'a7', spells: ['heal'] })

describe('usable supply kinds', () => {
  it('is only food and medicine for a party with no bow, gun, spell or miracle', () => {
    expect(usableSupplyKinds(scoutingGame(), [swordsman.id])).toEqual(['food', 'medicine'])
  })

  it('adds arrows for a bow, gunpowder for a gun, crystals for a spell and reverence for a miracle', () => {
    const game = scoutingGame([archer, caster, gunner])
    expect(usableSupplyKinds(game, [archer.id])).toEqual(['arrows', 'food', 'medicine'])
    expect(usableSupplyKinds(game, [gunner.id])).toEqual(['gunpowder', 'food', 'medicine'])
    // Ilse knows Firebolt (a spell) and Heal (a miracle).
    expect(usableSupplyKinds(game, [caster.id])).toEqual(['reverence', 'crystals', 'food', 'medicine'])
  })

  it('gives Noelani’s pistols gunpowder, and Vairess’s Fae talents no crystals', () => {
    const noelani = newUniqueAdventurer('noelani')
    const vairess = newUniqueAdventurer('vairess')
    const game = scoutingGame([noelani, vairess])
    expect(usableSupplyKinds(game, [noelani.id])).toContain('gunpowder')
    expect(usableSupplyKinds(game, [vairess.id])).toEqual(['food', 'medicine'])
  })

  it('is nothing for nobody', () => {
    expect(usableSupplyKinds(scoutingGame(), [])).toEqual([])
  })
})

describe('enough supplies', () => {
  it('is each hero’s need for every stop, added up (the arrows card has 3 stops)', () => {
    const game = scoutingGame([archer, crossbowman, caster, gunner, mortarman, priest])
    expect(enoughSupplies(game, 'arrows', [archer.id, crossbowman.id])).toEqual({ arrows: 2 * 5 * 3, food: 2 * 2 * 3, medicine: 2 * 1 * 3 })
    expect(enoughSupplies(game, 'arrows', [gunner.id, mortarman.id])).toMatchObject({ gunpowder: (5 + 25) * 3 })
    expect(enoughSupplies(game, 'arrows', [caster.id, priest.id])).toMatchObject({ crystals: 10 * 3, reverence: 2 * 10 * 3 })
  })

  it('uses the card’s own stops (the copper card has 4)', () => {
    expect(enoughSupplies(scoutingGame(), 'copper', [swordsman.id])).toEqual({ food: 8, medicine: 4 })
  })

  it('is nothing for a resource with no card on the board', () => {
    const game = { ...scoutingGame(), expeditionBoard: { offers: [], rolled: 7 } }
    expect(enoughSupplies(game, 'arrows', [archer.id])).toEqual({})
  })
})

describe('the supply bonus', () => {
  const enough = { arrows: 30, food: 12, medicine: 6 }

  it('is 10% for each kind sent in full, and part of it for part', () => {
    expect(supplyBonus(enough, { arrows: 30, food: 12, medicine: 6 })).toBeCloseTo(0.3)
    expect(supplyBonus(enough, { arrows: 15 })).toBeCloseTo(0.05)
    expect(supplyBonus(enough, {})).toBe(0)
  })

  it('stops at 10% a kind, however much more is sent', () => {
    expect(supplyBonus(enough, { arrows: 300 })).toBeCloseTo(0.1)
  })

  it('gives nothing for a kind nobody can use (n: arrows with no archer)', () => {
    expect(supplyBonus({ food: 12, medicine: 6 }, { arrows: 100 })).toBe(0)
  })
})
