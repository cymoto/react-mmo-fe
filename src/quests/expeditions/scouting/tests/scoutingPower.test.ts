/**
 * A scouting party's power (n): each hero's level x 2 plus their gear points, added up, against
 * the power the card needs (8 x its challenge rating x its stops).
 */
import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import { newUniqueAdventurer } from '../../../../uniqueHeroes/uniqueHeroes'
import { uniqueGearAttack, uniqueGearDefense } from '../../../../uniqueHeroes/uniqueGear'
import { gearPoints, heroPower, partyPower, powerNeeded } from '../scoutingPower'
import { archer, caster, scoutingGame, swordsman } from './testScouting'

describe('gear points', () => {
  it('is 0 with nothing on', () => {
    expect(gearPoints(caster)).toBe(0)
  })

  it('adds the weapon’s and the armor’s attack, armor, spell power and miracle power bonuses', () => {
    // A short sword (attack 3) and a padded vest (armor 1).
    expect(gearPoints(swordsman)).toBe(4)
    // An oak staff (spell power 3) and a mage robe (armor 1, spell power 2).
    expect(gearPoints(makeTestAdventurer({ gear: { weapon: 'oak-staff', armor: 'mage-robe' } }))).toBe(6)
    // A holy mace: attack 2 and miracle power 2.
    expect(gearPoints(makeTestAdventurer({ gear: { weapon: 'holy-mace', armor: null } }))).toBe(4)
  })

  it('counts a better tier’s bigger bonuses', () => {
    expect(gearPoints(makeTestAdventurer({ gear: { weapon: 'short-sword@gold', armor: null } }))).toBeGreaterThan(3)
  })

  it('adds the amulet’s stat points', () => {
    const wearing = makeTestAdventurer({ gear: { weapon: null, armor: null, amulet: { tier: 'silver', points: { strength: 2, faith: 1 } } } })
    expect(gearPoints(wearing)).toBe(3)
  })

  it('counts a unique hero’s own weapon and outfit, with their upgrades', () => {
    const penelope = { ...newUniqueAdventurer('penelope'), uniqueGearLevel: 3 }
    expect(gearPoints(penelope)).toBe(uniqueGearAttack(penelope) + uniqueGearDefense(penelope))
    expect(gearPoints(penelope)).toBeGreaterThan(gearPoints(newUniqueAdventurer('penelope')))
  })
})

describe('hero and party power', () => {
  it('is level x 2 plus the gear points', () => {
    expect(heroPower(archer)).toBe(3 * 2 + 3)
    expect(heroPower(swordsman)).toBe(2 * 2 + 4)
    expect(heroPower(caster)).toBe(2)
  })

  it('adds up the party, skipping anyone not on the roster', () => {
    expect(partyPower(scoutingGame(), [archer.id, swordsman.id, 'nobody'])).toBe(17)
  })
})

describe('power needed', () => {
  it('is 8 x the risk’s challenge rating x the stops', () => {
    expect(powerNeeded('low', 4)).toBe(32)
    expect(powerNeeded('medium', 3)).toBe(48)
    expect(powerNeeded('high', 5)).toBe(120)
  })
})
