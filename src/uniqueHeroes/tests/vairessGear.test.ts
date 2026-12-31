/**
 * Vairess's gear (n): her Fae gauntlets and Gossamer wings. Her punches hit with Agility plus the
 * gauntlets' bonus (+6) and the gear level's attack; her defense is Toughness plus the level's defense.
 */
import { describe, expect, it } from 'vitest'
import { UNIQUE_HEROES } from '../../config/uniqueHeroes'
import { attackPower, attackStatOf, heroMaxHp, physicalDefense, weaponRules } from '../../gear/gear'
import { maxHp } from '../../heroes/stats'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { uniqueGearAttack, uniqueGearDefense, uniqueGearLines, uniqueWeaponAttack, uniqueWeaponRules } from '../uniqueGear'
import { VAIRESS_FISTS } from './heroKits'

const vairess = UNIQUE_HEROES.vairess

/** Vairess as an adventurer at a gear level (left out: level 1). */
const vairessAt = (uniqueGearLevel?: number) => {
  return makeTestAdventurer({ uniqueHeroId: 'vairess', stats: { ...vairess.stats }, ...(uniqueGearLevel === undefined ? {} : { uniqueGearLevel }) })
}

describe('her Fae gauntlets', () => {
  it('add their own bonus (n: +6) and the level’s attack', () => {
    expect(uniqueWeaponAttack(vairess)).toBe(VAIRESS_FISTS.attackBonus)
    expect(uniqueGearAttack(vairessAt(1))).toBe(VAIRESS_FISTS.attackBonus)
    expect(uniqueGearAttack(vairessAt(5))).toBe(VAIRESS_FISTS.attackBonus + vairess.gearLevels[4].attack)
  })

  it('hit with Agility, not Strength (n)', () => {
    const hero = vairessAt(2)
    expect(attackStatOf(hero)).toBe('agility')
    expect(attackPower(hero)).toBe(hero.stats.agility + uniqueGearAttack(hero))
  })

  it('reach the next tile only, with no ammo', () => {
    expect(uniqueWeaponRules(vairessAt())).toEqual({ range: 1, minRange: 1, ammo: null })
    expect(weaponRules(vairessAt()).range).toBe(1)
  })
})

describe('her Gossamer wings', () => {
  it('start at 0 defense, so her defense is just her Toughness (n)', () => {
    expect(uniqueGearDefense(vairessAt(1))).toBe(0)
    expect(physicalDefense(vairessAt(1))).toBe(vairess.stats.toughness)
  })

  it('give +1 defense a level (n)', () => {
    expect(uniqueGearDefense(vairessAt(3))).toBe(2)
  })
})

describe('her HP', () => {
  it('is the usual formula times hpTimes, rounded', () => {
    const hero = vairessAt()
    expect(heroMaxHp(hero)).toBe(Math.round(maxHp(hero.stats, hero.level) * (vairess.hpTimes ?? 1)))
  })

  it('is 16 at the start (n), where the usual formula alone gives 21', () => {
    const hero = vairessAt()
    expect(maxHp(hero.stats, hero.level)).toBe(21)
    expect(heroMaxHp(hero)).toBe(16)
  })
})

describe('her gear lines', () => {
  it('name the gauntlets and wings with their level and what they do', () => {
    const hero = vairessAt(2)
    expect(uniqueGearLines(hero)).toEqual({
      weapon: { name: `${VAIRESS_FISTS.name} (level 2)`, detail: `Attack +${uniqueGearAttack(hero)} (with Agility), lunges up to ${VAIRESS_FISTS.lungeTiles} tiles, then punches` },
      armor: { name: `${vairess.outfitName} (level 2)`, detail: `Defense +${uniqueGearDefense(hero)}` },
    })
  })
})
