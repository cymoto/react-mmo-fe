/**
 * Penelope's gear (n): her Spiked club and Maid outfit. Her smashes hit with Strength plus the
 * club's bonus (+14) and the gear level's attack; her defense is Toughness plus the level's defense.
 */
import { describe, expect, it } from 'vitest'
import { UNIQUE_HEROES } from '../../config/uniqueHeroes'
import { attackPower, attackStatOf, heroMaxHp, physicalDefense, weaponRules } from '../../gear/gear'
import { maxHp } from '../../heroes/stats'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { uniqueGearAttack, uniqueGearDefense, uniqueGearLines, uniqueWeaponAttack, uniqueWeaponName, uniqueWeaponRules } from '../uniqueGear'
import { PENELOPE_CLUB } from './heroKits'

const penelope = UNIQUE_HEROES.penelope

/** Penelope as an adventurer at a gear level (left out: level 1). */
const penelopeAt = (uniqueGearLevel?: number) => {
  return makeTestAdventurer({ uniqueHeroId: 'penelope', stats: { ...penelope.stats }, ...(uniqueGearLevel === undefined ? {} : { uniqueGearLevel }) })
}

describe('her Spiked club', () => {
  it('adds its own bonus (n: +14, the Great Hammer is +12) and the level’s attack', () => {
    expect(uniqueWeaponAttack(penelope)).toBe(PENELOPE_CLUB.attackBonus)
    expect(uniqueGearAttack(penelopeAt(1))).toBe(14)
    expect(uniqueGearAttack(penelopeAt(5))).toBe(14 + penelope.gearLevels[4].attack)
  })

  it('hits with Strength (n)', () => {
    const hero = penelopeAt(2)
    expect(attackStatOf(hero)).toBe('strength')
    expect(attackPower(hero)).toBe(hero.stats.strength + uniqueGearAttack(hero))
  })

  it('reaches the next tile only, with no ammo, and can’t parry', () => {
    expect(uniqueWeaponRules(penelopeAt())).toEqual({ range: 1, minRange: 1, ammo: null })
    expect(weaponRules(penelopeAt())).toMatchObject({ range: 1, parries: false, counters: false })
  })

  it('is named Spiked club on the screens', () => {
    expect(uniqueWeaponName(penelope)).toBe(PENELOPE_CLUB.name)
  })
})

describe('her Maid outfit', () => {
  it('starts at 0 defense, so her defense is just her Toughness', () => {
    expect(uniqueGearDefense(penelopeAt(1))).toBe(0)
    expect(physicalDefense(penelopeAt(1))).toBe(penelope.stats.toughness)
  })

  it('gives +2 defense a level (n)', () => {
    expect(uniqueGearDefense(penelopeAt(3))).toBe(4)
  })
})

describe('her HP', () => {
  it('is the usual formula: 44 at the start (10 + 3 x Toughness 7 + Strength 8 + 5 for level 1)', () => {
    const hero = penelopeAt()
    expect(heroMaxHp(hero)).toBe(maxHp(hero.stats, hero.level))
    expect(heroMaxHp(hero)).toBe(44)
  })
})

describe('her gear lines', () => {
  it('name the club and outfit with their level and what they do', () => {
    const hero = penelopeAt(2)
    expect(uniqueGearLines(hero)).toEqual({
      weapon: { name: `${PENELOPE_CLUB.name} (level 2)`, detail: `Attack +${uniqueGearAttack(hero)} (with Strength), heals her 10% of the damage it deals, can’t parry` },
      armor: { name: `${penelope.outfitName} (level 2)`, detail: `Defense +${uniqueGearDefense(hero)}` },
    })
  })
})
