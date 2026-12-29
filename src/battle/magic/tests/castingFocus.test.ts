import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { UNFOCUSED_POWER_SHARE } from '../../../config/castingFocus'
import { unitFromAdventurer } from '../../party/adventurerUnit'
import { enemyUnit } from '../../enemies/enemyUnits'
import { troopUnit } from '../../garrison/troops'
import { makeTestUnit } from '../../tests/testUnit'
import { castOn, spellAmount } from '../spellEffects'
import { focusShare, focusedAmount } from '../castingFocus'

// 10 Wisdom so hits aren't rolled up or down: the numbers below are exact.
const stats = { strength: 2, intelligence: 4, agility: 4, wisdom: 10, faith: 3, toughness: 2 }
const at = { x: 0, y: 0 }
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', resistance: 1, hp: 30, maxHp: 30, tile: { x: 2, y: 0 } })
const hurt = makeTestUnit({ id: 'a2', hp: 1, maxHp: 30, tile: { x: 1, y: 0 } })

/** A hero holding this weapon who knows Firebolt and Heal. */
const heroWith = (weapon: 'oak-staff' | 'holy-mace' | 'short-sword' | null) => {
  const adventurer = makeTestAdventurer({ stats, gear: { weapon, armor: null }, spells: ['firebolt', 'heal'] })
  return unitFromAdventurer(adventurer, 20, {}, at)
}

describe('casting focus: the oak staff powers spells, the holy mace powers miracles', () => {
  it('the share is a fraction between 0 and 1', () => {
    expect(UNFOCUSED_POWER_SHARE).toBeGreaterThan(0)
    expect(UNFOCUSED_POWER_SHARE).toBeLessThan(1)
  })

  it('with the oak staff, spells hit as hard as before: 3 + (4 Intelligence + 3 staff) - 1 resistance = 9', () => {
    const mage = heroWith('oak-staff')
    expect(spellAmount(mage, 'firebolt', skeleton)).toBe(9)
    expect(castOn(mage, 'firebolt', skeleton, new SeededDice(1)).target.hp).toBe(30 - 9)
  })

  it('without the staff, spells keep only the share (3 + 4 - 1 = 6, so a quarter rounds to 2)', () => {
    const swordsman = heroWith('short-sword')
    expect(spellAmount(swordsman, 'firebolt', skeleton)).toBe(Math.max(1, Math.round(6 * UNFOCUSED_POWER_SHARE)))
    expect(spellAmount(heroWith(null), 'firebolt', skeleton)).toBe(Math.max(1, Math.round(6 * UNFOCUSED_POWER_SHARE)))
  })

  it('with the holy mace, Heal heals as much as before: 2 + 2 x (3 Faith + 2 mace) = 12', () => {
    const priest = heroWith('holy-mace')
    expect(spellAmount(priest, 'heal', hurt)).toBe(12)
    expect(castOn(priest, 'heal', hurt, new SeededDice(1)).target.hp).toBe(1 + 12)
  })

  it('without the mace, Heal keeps only the share (2 + 2 x 3 = 8, so a quarter is 2)', () => {
    expect(spellAmount(heroWith('oak-staff'), 'heal', hurt)).toBe(Math.max(1, Math.round(8 * UNFOCUSED_POWER_SHARE)))
  })

  it('the staff does nothing for miracles, and the mace does nothing for spells', () => {
    expect(focusShare(heroWith('oak-staff'), 'spell')).toBe(1)
    expect(focusShare(heroWith('oak-staff'), 'miracle')).toBe(UNFOCUSED_POWER_SHARE)
    expect(focusShare(heroWith('holy-mace'), 'miracle')).toBe(1)
    expect(focusShare(heroWith('holy-mace'), 'spell')).toBe(UNFOCUSED_POWER_SHARE)
  })

  it('a weak hit or heal is still at least 1', () => {
    const weak = makeTestUnit({ weakSchools: ['spell'] })
    expect(focusedAmount(weak, 'spell', 1)).toBe(1)
    expect(focusedAmount(weak, 'spell', 0)).toBe(0)
  })

  it('enemies and units without the field cast at full strength', () => {
    expect(focusShare(makeTestUnit(), 'spell')).toBe(1)
    const enemyPriest = enemyUnit('bone_priest', 'e2', at)
    expect(focusShare(enemyPriest, 'miracle')).toBe(1)
    expect(enemyPriest.weakSchools).toBeUndefined()
  })

  it('garrison troops cast at full strength too', () => {
    const priestTroop = troopUnit('priest', 1, 'troop-priest-1', at)
    expect(focusShare(priestTroop, 'miracle')).toBe(1)
    expect(focusShare(priestTroop, 'spell')).toBe(1)
  })
})
